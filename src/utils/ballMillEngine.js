/**
 * Motor de Simulación y Calibración de Molino de Bolas
 * Combina:
 * - Función de Selección específica de energía S_i^E y Fractura B_ij (Austin / Moly-Cop)
 * - Modelo Poblacional de N-Mezcladores Perfectos en Serie (Reid / Whiten)
 * - Modelo de Potencia de Hogg & Fuerstenau (Balls, Slurry, Net & Gross kW)
 * - Work Index Operativo (Wio) y Calibración multiparámetro por mínimos cuadrados (Solver)
 */

export const TYLER_20_MESHES = [
  { mesh: '1.05"', size: 25400 },
  { mesh: '0.742"', size: 19050 },
  { mesh: '0.525"', size: 12700 },
  { mesh: '0.371"', size: 9500 },
  { mesh: '3', size: 6700 },
  { mesh: '4', size: 4750 },
  { mesh: '6', size: 3350 },
  { mesh: '8', size: 2360 },
  { mesh: '10', size: 1700 },
  { mesh: '14', size: 1180 },
  { mesh: '20', size: 850 },
  { mesh: '28', size: 600 },
  { mesh: '35', size: 425 },
  { mesh: '48', size: 300 },
  { mesh: '65', size: 212 },
  { mesh: '100', size: 150 },
  { mesh: '150', size: 106 },
  { mesh: '200', size: 75 },
  { mesh: '270', size: 53 },
  { mesh: '400', size: 38 }
];

export const TYLER_SIEVES_MICRONS = TYLER_20_MESHES.map(m => m.size);

// Caso base de ejemplo (18.5 ft x 22 ft, 1622.8 t/h)
export const BASE_CASE_FEED_PASSING = [
  100, 100, 97.65, 91.00, 85.02, 80.19, 75.76, 71.36, 66.87, 61.49,
  55.67, 48.60, 40.41, 31.68, 23.97, 18.22, 14.31, 11.73, 9.95, 8.74
];

export const BASE_CASE_DISCH_PASSING = [
  100, 100, 98.88, 96.32, 93.81, 91.53, 89.16, 86.44, 83.28, 79.16,
  74.30, 68.10, 60.53, 51.77, 42.92, 35.18, 29.08, 24.57, 21.24, 18.84
];

export function computeMidSizes(sizes) {
  return sizes.map((s, i) => (i === 0 ? s : Math.sqrt(sizes[i - 1] * s)));
}

export class ParticleDistribution {
  constructor(sizes, cumulativePassing) {
    this.sizes = sizes;
    this.cumulativePassing = cumulativePassing;
  }

  static fromRosinRammler(sizes, d63_2, m) {
    const passing = sizes.map(x => 100 * (1 - Math.exp(-Math.pow(x / d63_2, m))));
    return new ParticleDistribution(sizes, passing);
  }

  static fromP80(sizes, targetP80, m = 1.0) {
    const d63_2 = targetP80 / Math.pow(-Math.log(0.2), 1 / Math.max(0.15, m));
    return ParticleDistribution.fromRosinRammler(sizes, d63_2, m);
  }

  getPercentile(targetPercent = 80) {
    const sizes = this.sizes;
    const passing = this.cumulativePassing;
    if (!sizes.length) return 0;
    if (passing[0] <= targetPercent) return sizes[0];
    if (passing[passing.length - 1] >= targetPercent) return sizes[sizes.length - 1];

    for (let i = 0; i < sizes.length - 1; i++) {
      const p1 = passing[i];
      const p2 = passing[i + 1];
      const s1 = sizes[i];
      const s2 = sizes[i + 1];
      if ((p1 >= targetPercent && p2 <= targetPercent) || (p1 <= targetPercent && p2 >= targetPercent)) {
        if (Math.abs(p1 - p2) < 1e-9) return s1;
        const logS1 = Math.log10(s1);
        const logS2 = Math.log10(s2);
        const fraction = (targetPercent - p2) / (p1 - p2);
        return Math.pow(10, logS2 + fraction * (logS1 - logS2));
      }
    }
    return sizes[Math.floor(sizes.length / 2)];
  }

  /**
   * Vector de fracciones retenidas individuales (n clases: 0..n-2 intervalos superiores, n-1 fondo -400#)
   */
  getFractionalRetained() {
    const p = this.cumulativePassing;
    const n = p.length;
    const fractions = [];

    // Clase 0: retenido sobre malla 0 (en 25400 µm suele ser 0)
    fractions.push(Math.max(0, (100 - p[0]) / 100));
    for (let i = 1; i < n; i++) {
      fractions.push(Math.max(0, (p[i - 1] - p[i]) / 100));
    }
    // Fondo (-400# / < 38 µm)
    fractions.push(Math.max(0, p[n - 1] / 100));

    const sum = fractions.reduce((a, b) => a + b, 0);
    return sum > 0 ? fractions.map(v => v / sum) : fractions;
  }

  static fromFractionalRetained(sizes, fractions) {
    // fractions tiene n+1 elementos (clases 0..n-1 sobre cada malla y n para el fondo)
    const cumulative = [];
    let cumPass = 100.0;
    for (let i = 0; i < sizes.length; i++) {
      cumPass -= (fractions[i] || 0) * 100;
      cumulative.push(Math.max(0, Math.min(100, cumPass)));
    }
    return new ParticleDistribution(sizes, cumulative);
  }
}

export class BallMillModel {
  constructor(params = {}) {
    this.D = Math.max(0.3, Number(params.diameter_m) || 5.6388);
    this.L = Math.max(0.3, Number(params.length_m) || 6.7056);

    const rawNc = Number(params.criticalSpeedPercent) || 72.0;
    this.Nc = rawNc <= 1.0 ? rawNc * 100 : rawNc;
    const rawJ = Number(params.ballFillingPercent) || 38.0;
    this.J = rawJ <= 1.0 ? rawJ * 100 : rawJ;

    this.chargeFillingPercent = Number(params.chargeFillingPercent) || this.J;
    this.interstitialFillingPercent = Number(params.interstitialFillingPercent) || 100;
    this.liftAngleDeg = Number(params.liftAngleDeg) || 35;
    this.lossesPercent = Number(params.lossesPercent) ?? 10;

    this.sg = Math.max(1.2, Number(params.oreSpecificGravity) || 2.8);
    this.ballsDensity = Math.max(4.0, Number(params.ballsDensity) || 7.75);
    this.ballTopSizeMm = Math.max(10.0, Number(params.ballTopSizeMm) || 75.0);

    // Parámetros de Selección Austin (forma Moly-Cop específica de energía)
    this.alpha0 = Number(params.alpha0) || 0.01485;
    this.alpha1 = Number(params.alpha1) || 0.5697;
    this.alpha2 = Number(params.alpha2) || 2.5;
    this.Dcrit = Math.max(100, Number(params.Dcrit) || 6459.5);

    // Parámetros de Fractura Austin
    this.beta0 = params.beta0 != null ? Number(params.beta0) : 0.20;
    this.beta1 = params.beta1 != null ? Number(params.beta1) : 0.25;
    this.beta2 = params.beta2 != null ? Number(params.beta2) : 4.0;

    // Escalamiento dimensional opcional respecto a molino de referencia
    this.origD = Math.max(0.3, Number(params.origDiameter_m) || this.D);
    const rawOrigNc = Number(params.origCriticalSpeedPercent) || this.Nc;
    this.origNc = rawOrigNc <= 1.0 ? rawOrigNc * 100 : rawOrigNc;
    const rawOrigJ = Number(params.origBallFillingPercent) || this.J;
    this.origJ = rawOrigJ <= 1.0 ? rawOrigJ * 100 : rawOrigJ;
    this.origBallTopSizeMm = Math.max(10, Number(params.origBallTopSizeMm) || this.ballTopSizeMm);

    this.ballScale = Math.pow(this.ballTopSizeMm / Math.max(10, this.origBallTopSizeMm), 0.2);
    this.speedScale = (this.Nc / 100) / Math.max(0.1, this.origNc / 100);
    this.diamScale = Math.pow(this.D / Math.max(0.5, this.origD), 0.15);
    this.totalScaleFactor = this.ballScale * this.speedScale * this.diamScale;
  }

  getVolume() {
    const r = this.D / 2;
    return Math.PI * r * r * this.L;
  }

  getCriticalSpeedRpm() {
    return 42.29 / Math.sqrt(this.D);
  }

  getOperatingSpeedRpm() {
    return this.getCriticalSpeedRpm() * (this.Nc / 100);
  }

  /**
   * Cálculo de Potencia Hogg & Fuerstenau + Propiedades de Carga y Pulpa
   */
  calculatePowerDraw(solidsPercent = 72) {
    const V = this.getVolume();
    const Jv = Math.max(0.05, Math.min(0.55, this.J / 100));
    const Jc = Math.max(Jv, Math.min(0.60, this.chargeFillingPercent / 100));
    const Cs = this.Nc / 100;
    const omega = (2 * Math.PI * this.getOperatingSpeedRpm()) / 60;
    const sinLift = Math.sin((this.liftAngleDeg * Math.PI) / 180);

    const cp = Math.max(10, Math.min(90, Number(solidsPercent) || 72));
    const slurryDensity = 100 / ((cp / this.sg) + (100 - cp));
    const solidsVolumePct = ((cp / this.sg) / ((cp / this.sg) + (100 - cp))) * 100;

    // Volumen de carga (porosidad 40% en bolas)
    const chargeVolumeM3 = V * Jc;
    const ballChargeMassTons = V * Jv * 0.60 * this.ballsDensity;
    const interstitialSlurryMassTons = V * Jv * 0.40 * (this.interstitialFillingPercent / 100) * slurryDensity;
    const apparentDensity = (ballChargeMassTons + interstitialSlurryMassTons) / Math.max(0.01, chargeVolumeM3);

    // Distancia al centroide del segmento circular (Hogg & Fuerstenau)
    // Aproximación analítica precisa para segmento circular de llenado J
    const theta = 2 * Math.acos(Math.max(-0.99, Math.min(0.99, 1 - 2 * Jv)));
    const rBar = (2 * this.D * Math.pow(Math.sin(theta / 2), 3)) / (3 * (theta - Math.sin(theta)));

    const g = 9.81;
    // Factor de corrección empírico Hogg & Fuerstenau para ángulo dinámico de lecho
    const ballsPowerKw = ballChargeMassTons * g * omega * rBar * sinLift * 0.725;
    const slurryPowerKw = interstitialSlurryMassTons * g * omega * rBar * sinLift * 0.725;
    const netPowerKw = ballsPowerKw + slurryPowerKw;
    const lossFactor = 1 - Math.min(0.3, Math.max(0, this.lossesPercent / 100));
    const grossPowerKw = netPowerKw / Math.max(0.5, lossFactor);

    return {
      ballsPowerKw: Number(ballsPowerKw.toFixed(1)),
      slurryPowerKw: Number(slurryPowerKw.toFixed(1)),
      netPowerKw: Number(netPowerKw.toFixed(1)),
      grossPowerKw: Number(grossPowerKw.toFixed(1)),
      operatingSpeedRpm: Number(this.getOperatingSpeedRpm().toFixed(2)),
      criticalSpeedRpm: Number(this.getCriticalSpeedRpm().toFixed(2)),
      millVolumeM3: Number(V.toFixed(2)),
      chargeVolumeM3: Number(chargeVolumeM3.toFixed(2)),
      ballChargeMassTons: Number(ballChargeMassTons.toFixed(1)),
      interstitialSlurryMassTons: Number(interstitialSlurryMassTons.toFixed(1)),
      apparentDensity: Number(apparentDensity.toFixed(3)),
      slurryDensity: Number(slurryDensity.toFixed(4)),
      solidsVolumePct: Number(solidsVolumePct.toFixed(2))
    };
  }

  /**
   * Función de Selección específica de energía S_i^E (ton / kWh) evaluada en Mid-Size
   */
  computeSelectionFunction(sizes) {
    const midSizes = computeMidSizes(sizes);
    return midSizes.map((dMid, idx) => {
      if (idx === 0) return 0; // Malla superior (1.05") pasa directo si tiene 0 retenido
      const term1 = Math.pow(dMid, this.alpha1);
      const term2 = 1.0 / (1.0 + Math.pow(dMid / this.Dcrit, this.alpha2));
      return this.alpha0 * term1 * term2 * this.totalScaleFactor;
    });
  }

  /**
   * Matriz de Fractura Acumulada B_ij y Discreta b_ij (Partial)
   */
  computeBreakageMatrix(sizes) {
    const n = sizes.length;
    const B = Array.from({ length: n }, () => new Array(n).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        if (i > j) {
          const ratio = sizes[i] / sizes[j];
          const val = this.beta0 * Math.pow(ratio, this.beta1) + (1 - this.beta0) * Math.pow(ratio, this.beta2);
          B[i][j] = Math.min(1.0, Math.max(0.0, val));
        }
      }
    }

    const b = Array.from({ length: n + 1 }, () => new Array(n).fill(0));
    for (let j = 0; j < n; j++) {
      for (let i = j + 1; i < n; i++) {
        const prevB = i === j + 1 ? 1.0 : B[i - 1][j];
        b[i][j] = Math.max(0, prevB - B[i][j]);
      }
      b[n][j] = Math.max(0, B[n - 1][j]);
    }
    return b;
  }

  /**
   * Simulación mediante Modelo de N-Mezcladores en Serie (Reid / Whiten)
   * Con energía específica de bolas Ebar = BallsPower / Feedrate (kWh/t)
   */
  simulate(feedPsd, solidsTph, solidsPercent = 72) {
    const sizes = feedPsd.sizes;
    const n = sizes.length;
    const f = feedPsd.getFractionalRetained(); // n + 1 elementos (el último es -400#)

    const safeTph = Math.max(1, Number(solidsTph) || 1000);
    const safeCp = Math.max(10, Math.min(90, Number(solidsPercent) || 72));
    const power = this.calculatePowerDraw(safeCp);

    const waterTph = safeTph * ((100 - safeCp) / safeCp);
    const slurryTph = safeTph + waterTph;
    const slurryM3Hr = slurryTph / power.slurryDensity;
    const slurryM3Min = slurryM3Hr / 60;

    // Energía específica de bolas Ebar (kWh/ton)
    const eBar = power.ballsPowerKw / safeTph;
    const grossSpecificEnergy = power.grossPowerKw / safeTph;
    const netSpecificEnergy = power.netPowerKw / safeTph;

    // Tiempo de residencia medio hidráulico (min)
    const holdUpM3 = power.interstitialSlurryMassTons / power.slurryDensity;
    const residenceTimeMin = holdUpM3 / Math.max(0.01, slurryM3Min);

    // Número de mezcladores en serie N (correlación L/D y flujo de pulpa)
    const ldRatio = this.L / this.D;
    const N = Math.max(1.2, Math.min(8.0, 2.2 + 1.25 * ldRatio));

    const SiE = this.computeSelectionFunction(sizes);
    const b = this.computeBreakageMatrix(sizes);

    // Resolver N etapas en serie (aplicando N entero + interpolación fraccional o potencia directa)
    // En modelo de mezcladores en serie con N real, aplicamos k etapas y fracción restante:
    const nSteps = Math.max(1, Math.round(N));
    const ePerMixer = eBar / nSteps;

    let stream = [...f];
    for (let step = 0; step < nSteps; step++) {
      const next = new Array(n + 1).fill(0);
      for (let i = 0; i < n; i++) {
        let breakageSum = 0;
        for (let j = 0; j < i; j++) {
          breakageSum += b[i][j] * SiE[j] * next[j];
        }
        next[i] = Math.max(0, (stream[i] + ePerMixer * breakageSum) / (1.0 + ePerMixer * SiE[i]));
      }
      let sumTop = 0;
      for (let i = 0; i < n; i++) sumTop += next[i];
      next[n] = Math.max(0, 1.0 - sumTop);
      stream = next;
    }

    const totalP = stream.reduce((a, c) => a + c, 0);
    const normalizedP = totalP > 0 ? stream.map(x => x / totalP) : stream;
    const productPsd = ParticleDistribution.fromFractionalRetained(sizes, normalizedP);

    const f80 = feedPsd.getPercentile(80);
    const p80 = productPsd.getPercentile(80);
    const finesMinus400 = normalizedP[n] * 100;

    // Work Index Operativo Wio (kWh/t) usando Gross Specific Energy
    const wio = (f80 > p80 && p80 > 0)
      ? grossSpecificEnergy / (10 * (1 / Math.sqrt(p80) - 1 / Math.sqrt(f80)))
      : 0;

    return {
      feedPsd,
      productPsd,
      feedRetained: f,
      productRetained: normalizedP,
      selectionFunction: SiE,
      f80: Number(f80.toFixed(1)),
      p80: Number(p80.toFixed(1)),
      reductionRatio: p80 > 0 ? Number((f80 / p80).toFixed(2)) : 0,
      finesMinus400: Number(finesMinus400.toFixed(2)),
      eBar: Number(eBar.toFixed(3)),
      nMixers: Number(N.toFixed(2)),
      residenceTimeMinutes: Number(residenceTimeMin.toFixed(2)),
      specificEnergyGross: Number(grossSpecificEnergy.toFixed(3)),
      specificEnergyNet: Number(netSpecificEnergy.toFixed(3)),
      wio: Number(wio.toFixed(2)),
      waterM3Hr: Number(waterTph.toFixed(1)),
      slurryM3Hr: Number(slurryM3Hr.toFixed(1)),
      power,
      scaling: {
        diamScale: Number(this.diamScale.toFixed(3)),
        speedScale: Number(this.speedScale.toFixed(3)),
        ballScale: Number(this.ballScale.toFixed(3)),
        totalScaleFactor: Number(this.totalScaleFactor.toFixed(3))
      }
    };
  }
}

/**
 * Calibración multiparámetro (estilo Solver de BallParam_Open)
 * Minimiza Función Objetivo = sum((Exp_i - Adj_i)^2) ajustando alpha0, alpha1 y Dcrit
 */
export function calibrateBallMillParams({ feedPsd, measuredProdPsd, millParams, solidsTph, solidsPercent }) {
  const expPassing = measuredProdPsd.cumulativePassing;

  function evalObjective(alpha0, alpha1, dcrit) {
    if (alpha0 <= 1e-5 || alpha0 > 1.0 || alpha1 < 0.1 || alpha1 > 1.5 || dcrit < 300 || dcrit > 30000) {
      return 1e9;
    }
    const mill = new BallMillModel({
      ...millParams,
      alpha0,
      alpha1,
      Dcrit: dcrit
    });
    const res = mill.simulate(feedPsd, solidsTph, solidsPercent);
    const predPassing = res.productPsd.cumulativePassing;

    let sse = 0;
    for (let i = 0; i < expPassing.length; i++) {
      const diff = expPassing[i] - predPassing[i];
      sse += diff * diff;
    }
    return sse;
  }

  // Búsqueda inicial en grilla gruesa + refinamiento por descenso coordinado (Pattern Search)
  let bestA0 = Number(millParams.alpha0) || 0.015;
  let bestA1 = Number(millParams.alpha1) || 0.60;
  let bestDc = Number(millParams.Dcrit) || 6000;
  let bestObj = evalObjective(bestA0, bestA1, bestDc);

  // Grilla inicial rápida para evitar mínimos locales si el usuario parte lejos
  for (const a0 of [0.005, 0.012, 0.025, 0.05]) {
    for (const a1 of [0.45, 0.60, 0.75]) {
      const obj = evalObjective(a0, a1, bestDc);
      if (obj < bestObj) {
        bestObj = obj;
        bestA0 = a0;
        bestA1 = a1;
      }
    }
  }

  let stepA0 = bestA0 * 0.35;
  let stepA1 = 0.08;
  let stepDc = 800;

  for (let iter = 0; iter < 32; iter++) {
    let improved = false;

    for (const dir of [-1, 1]) {
      const cand = evalObjective(bestA0 + dir * stepA0, bestA1, bestDc);
      if (cand < bestObj) {
        bestObj = cand;
        bestA0 += dir * stepA0;
        improved = true;
      }
    }
    for (const dir of [-1, 1]) {
      const cand = evalObjective(bestA0, bestA1 + dir * stepA1, bestDc);
      if (cand < bestObj) {
        bestObj = cand;
        bestA1 += dir * stepA1;
        improved = true;
      }
    }
    for (const dir of [-1, 1]) {
      const cand = evalObjective(bestA0, bestA1, bestDc + dir * stepDc);
      if (cand < bestObj) {
        bestObj = cand;
        bestDc += dir * stepDc;
        improved = true;
      }
    }

    if (!improved) {
      stepA0 *= 0.6;
      stepA1 *= 0.6;
      stepDc *= 0.6;
    }
  }

  const finalMill = new BallMillModel({
    ...millParams,
    alpha0: bestA0,
    alpha1: bestA1,
    Dcrit: bestDc
  });
  const finalSim = finalMill.simulate(feedPsd, solidsTph, solidsPercent);

  return {
    alpha0: Number(bestA0.toFixed(6)),
    alpha1: Number(bestA1.toFixed(4)),
    Dcrit: Math.round(bestDc),
    objectiveFunction: Number(bestObj.toFixed(4)),
    simulation: finalSim
  };
}

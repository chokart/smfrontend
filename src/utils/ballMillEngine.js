/**
 * Motor de Simulación de Molino de Bolas
 * Basado en:
 * - Función de Selección y Fractura (Austin, Klimpel & Luckie)
 * - Modelo de Mezcla Perfecta Continua (Perfect Mixing)
 * - Potencia y Energía Específica de Bond / Hogg & Fuerstenau
 * - Escalamiento dimensional de molino de referencia
 */

export const GRINDING_SIEVES_MICRONS = [
  3350, 2360, 1700, 1180, 850, 600, 425, 300, 212, 150,
  106, 75, 53, 38, 25, 10
];

export class ParticleDistribution {
  /**
   * @param {number[]} sizes - Aberturas de malla en micrones (descendente)
   * @param {number[]} cumulativePassing - % pasante acumulado (0 a 100)
   */
  constructor(sizes, cumulativePassing) {
    this.sizes = sizes;
    this.cumulativePassing = cumulativePassing;
  }

  /**
   * Distribución Rosin-Rammler (Weibull): P(x) = 100 * (1 - exp(-(x / d63.2)^m))
   */
  static fromRosinRammler(sizes, d63_2, m) {
    const passing = sizes.map(x => 100 * (1 - Math.exp(-Math.pow(x / d63_2, m))));
    return new ParticleDistribution(sizes, passing);
  }

  /**
   * Generar distribución granulométrica a partir de un P80 objetivo y pendiente m
   */
  static fromP80(sizes, targetP80, m = 1.0) {
    const d63_2 = targetP80 / Math.pow(-Math.log(0.2), 1 / Math.max(0.15, m));
    return ParticleDistribution.fromRosinRammler(sizes, d63_2, m);
  }

  /**
   * Calcular percentil exacto (ej. P80, P50) mediante interpolación log-lineal
   */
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
        const logTarget = logS2 + fraction * (logS1 - logS2);
        return Math.pow(10, logTarget);
      }
    }
    return sizes[Math.floor(sizes.length / 2)];
  }

  /**
   * Convertir % pasante acumulado a fracciones individuales retenidas (suman 1.0)
   */
  getFractionalRetained() {
    const fractions = [];
    const p = this.cumulativePassing;
    const n = p.length;

    fractions.push(Math.max(0, (100 - p[0]) / 100));
    for (let i = 0; i < n - 1; i++) {
      const retainedInInterval = (p[i] - p[i + 1]) / 100;
      fractions.push(Math.max(0, retainedInInterval));
    }
    fractions.push(Math.max(0, p[n - 1] / 100));

    const sum = fractions.reduce((acc, v) => acc + v, 0);
    return sum > 0 ? fractions.map(v => v / sum) : fractions;
  }

  /**
   * Reconstruir % pasante acumulado desde fracciones individuales retenidas
   */
  static fromFractionalRetained(sizes, fractions) {
    const cumulative = [];
    let cumPassing = 100.0 - fractions[0] * 100;

    for (let i = 0; i < sizes.length; i++) {
      cumulative.push(Math.max(0, Math.min(100, cumPassing)));
      if (i + 1 < fractions.length) {
        cumPassing -= fractions[i + 1] * 100;
      }
    }
    return new ParticleDistribution(sizes, cumulative);
  }
}

export class BallMillModel {
  constructor(params = {}) {
    this.D = Math.max(0.3, Number(params.diameter_m) || 3.0);
    this.L = Math.max(0.3, Number(params.length_m) || 4.0);
    const rawNc = Number(params.criticalSpeedPercent) || 70.0;
    this.Nc = rawNc <= 1.0 ? rawNc * 100 : rawNc;
    const rawJ = Number(params.ballFillingPercent) || 40.0;
    this.J = rawJ <= 1.0 ? rawJ * 100 : rawJ;
    this.Wi = Math.max(1.0, Number(params.workIndex) || 12.0);
    this.sg = Math.max(1.2, Number(params.oreSpecificGravity) || 2.8);

    // Molino de referencia para escalamiento dimensional
    this.origD = Math.max(0.3, Number(params.origDiameter_m) || this.D);
    const rawOrigNc = Number(params.origCriticalSpeedPercent) || this.Nc;
    this.origNc = rawOrigNc <= 1.0 ? rawOrigNc * 100 : rawOrigNc;
    const rawOrigJ = Number(params.origBallFillingPercent) || this.J;
    this.origJ = rawOrigJ <= 1.0 ? rawOrigJ * 100 : rawOrigJ;
    this.origWi = Number(params.origWorkIndex) || this.Wi;
    this.maxBreakageRateK = Math.max(1.0, Number(params.maxBreakageRateK) || 44.0);
    this.ballTopSizeMm = Math.max(10.0, Number(params.ballTopSizeMm) || 50.0);
    this.origBallTopSizeMm = Math.max(10.0, Number(params.origBallTopSizeMm) || this.ballTopSizeMm);

    // Factores de escalamiento dimensional
    this.diamScale = Math.pow(this.D / Math.max(0.5, this.origD), 0.3);
    this.speedScale = (this.Nc / 100) / Math.max(0.1, this.origNc / 100);
    this.loadScale = (this.J / 100) / Math.max(0.1, this.origJ / 100);
    this.ballScale = Math.pow(this.ballTopSizeMm / Math.max(10, this.origBallTopSizeMm), 0.2);
    this.totalScaleFactor = this.diamScale * this.speedScale * this.loadScale * this.ballScale;

    // Parámetros cinéticos de Austin escalados
    this.a0 = (this.maxBreakageRateK / 40.0) * this.totalScaleFactor;
    this.alpha = Number(params.alpha) || 0.95;
    this.mu = this.ballTopSizeMm * 30.0;
    this.lambda = Number(params.lambda) || 2.5;
    this.phi = Number(params.phi) || 0.55;
    this.gamma = Number(params.gamma) || 0.85;
    this.beta = Number(params.beta) || 4.2;
  }

  getVolume() {
    const radius = this.D / 2;
    return Math.PI * radius * radius * this.L;
  }

  getCriticalSpeedRpm() {
    return 42.29 / Math.sqrt(this.D);
  }

  getOperatingSpeedRpm() {
    return this.getCriticalSpeedRpm() * (this.Nc / 100);
  }

  calculatePowerDraw() {
    const Vp = this.J / 100;
    const Cs = this.Nc / 100;
    const specificPowerFactor = 7.33 * Math.pow(this.D, 0.3) * (3.2 - 3.0 * Vp) * Cs;
    const millLoadMassTons = this.getVolume() * Vp * 4.65 * 0.6;
    const estimatedPowerKw = Math.max(10, specificPowerFactor * millLoadMassTons * this.L * 0.4);

    return {
      powerKw: Math.round(estimatedPowerKw),
      operatingSpeedRpm: Number(this.getOperatingSpeedRpm().toFixed(1)),
      criticalSpeedRpm: Number(this.getCriticalSpeedRpm().toFixed(1)),
      millVolumeM3: Number(this.getVolume().toFixed(2))
    };
  }

  computeSelectionFunction(sizes) {
    const x0 = 1000;
    return sizes.map(x => {
      const term1 = Math.pow(x / x0, this.alpha);
      const term2 = 1.0 / (1.0 + Math.pow(x / this.mu, this.lambda));
      return this.a0 * term1 * term2;
    });
  }

  computeBreakageMatrix(sizes) {
    const n = sizes.length;
    const B = [];
    for (let i = 0; i < n; i++) {
      B[i] = [];
      for (let j = 0; j < n; j++) {
        if (i <= j) {
          B[i][j] = 0;
        } else {
          const ratio = sizes[i] / sizes[j];
          B[i][j] = this.phi * Math.pow(ratio, this.gamma) + (1 - this.phi) * Math.pow(ratio, this.beta);
          B[i][j] = Math.min(1.0, Math.max(0.0, B[i][j]));
        }
      }
    }

    const b = [];
    for (let i = 0; i < n; i++) {
      b[i] = [];
      for (let j = 0; j < n; j++) {
        if (i <= j) {
          b[i][j] = 0;
        } else if (i === n - 1) {
          b[i][j] = B[i - 1][j];
        } else {
          b[i][j] = Math.max(0, B[i - 1][j] - B[i][j]);
        }
      }
    }
    return b;
  }

  simulate(feedPsd, solidsTph, solidsPercent = 70) {
    const sizes = feedPsd.sizes;
    const n = sizes.length;
    const f = feedPsd.getFractionalRetained();

    const safeSolidsTph = Math.max(1, Number(solidsTph) || 100);
    const safeCp = Math.max(10, Math.min(90, Number(solidsPercent) || 70));

    const slurryDensity = 100 / ((safeCp / this.sg) + (100 - safeCp));
    const slurryVolumeM3PerHr = safeSolidsTph / (safeCp / 100) / slurryDensity;
    const millEffectiveHoldUpM3 = this.getVolume() * (this.J / 100) * 0.40;
    const tau = Math.max(0.2, (millEffectiveHoldUpM3 / Math.max(1, slurryVolumeM3PerHr)) * 60);

    const S = this.computeSelectionFunction(sizes);
    const b = this.computeBreakageMatrix(sizes);

    const p = new Array(n + 1).fill(0);
    for (let i = 0; i < n; i++) {
      let breakageSum = 0;
      for (let j = 0; j < i; j++) {
        breakageSum += b[i][j] * S[j] * p[j];
      }
      p[i] = Math.max(0, (f[i] + tau * breakageSum) / (1.0 + tau * S[i]));
    }

    let sumTop = 0;
    for (let i = 0; i < n; i++) sumTop += p[i];
    p[n] = Math.max(0, 1.0 - sumTop);

    const totalP = p.reduce((a, c) => a + c, 0);
    const normalizedP = totalP > 0 ? p.map(x => x / totalP) : p;

    const productPsd = ParticleDistribution.fromFractionalRetained(sizes, normalizedP);
    const power = this.calculatePowerDraw();

    const f80 = feedPsd.getPercentile(80);
    const p80 = productPsd.getPercentile(80);
    const f50 = feedPsd.getPercentile(50);
    const p50 = productPsd.getPercentile(50);
    const bondSpecificEnergyKwhPerTon = (f80 > p80 && p80 > 0)
      ? 10 * this.Wi * (1 / Math.sqrt(p80) - 1 / Math.sqrt(f80))
      : 0;
    const bondPowerKw = bondSpecificEnergyKwhPerTon * safeSolidsTph;

    return {
      feedPsd,
      productPsd,
      feedRetained: f,
      productRetained: normalizedP,
      selectionFunction: S,
      f80: Math.round(f80),
      p80: Math.round(p80),
      f50: Math.round(f50),
      p50: Math.round(p50),
      reductionRatio: p80 > 0 ? Number((f80 / p80).toFixed(2)) : 0,
      residenceTimeMinutes: Number(tau.toFixed(2)),
      bondSpecificEnergyKwhPerTon: Number(bondSpecificEnergyKwhPerTon.toFixed(2)),
      bondPowerKw: Math.round(bondPowerKw),
      power,
      scaling: {
        diamScale: Number(this.diamScale.toFixed(3)),
        speedScale: Number(this.speedScale.toFixed(3)),
        loadScale: Number(this.loadScale.toFixed(3)),
        ballScale: Number(this.ballScale.toFixed(3)),
        totalScaleFactor: Number(this.totalScaleFactor.toFixed(3)),
        a0: Number(this.a0.toFixed(3)),
        mu: Math.round(this.mu)
      }
    };
  }
}

/**
 * Calibrar maxBreakageRateK (y a0) por búsqueda binaria / bisección para igualar un P80 objetivo
 */
export function calibrateBallMillK({ feedPsd, millParams, solidsTph, solidsPercent, targetP80 }) {
  let lowK = 5.0;
  let highK = 220.0;
  let bestK = millParams.maxBreakageRateK || 44.0;
  let bestResult = null;
  let bestError = Infinity;

  for (let iter = 0; iter < 28; iter++) {
    const midK = (lowK + highK) / 2;
    const mill = new BallMillModel({ ...millParams, maxBreakageRateK: midK });
    const res = mill.simulate(feedPsd, solidsTph, solidsPercent);
    const err = Math.abs(res.p80 - targetP80);

    if (err < bestError) {
      bestError = err;
      bestK = midK;
      bestResult = res;
    }

    if (res.p80 > targetP80) {
      lowK = midK;
    } else {
      highK = midK;
    }
  }

  return {
    calibratedK: Number(bestK.toFixed(2)),
    calibratedA0: bestResult?.scaling?.a0 ?? 1.0,
    achievedP80: bestResult?.p80 ?? 0,
    errorMicrons: Math.round(bestError),
    simulation: bestResult
  };
}

<template>
  <div class="ballmill-module-container">
    <!-- CABECERA DEL MÓDULO -->
    <header class="module-header">
      <div class="header-info">
        <span class="module-icon">⚙️</span>
        <div>
          <h2>Módulo de Molino de Bolas (Austin &amp; JKSimMet)</h2>
          <p class="subtitle">
            Modelo de mezcla perfecta continua, función de selección y fractura (Austin, Klimpel &amp; Luckie), potencia Bond y escalamiento JKSimMet
          </p>
        </div>
      </div>

      <nav class="module-tabs">
        <button
          :class="['tab-btn', { active: activeTab === 'simulate' }]"
          @click="activeTab = 'simulate'"
        >
          <span class="tab-badge">1</span> Simulación y Escalamiento
        </button>
        <button
          :class="['tab-btn', { active: activeTab === 'calibrate' }]"
          @click="activeTab = 'calibrate'"
        >
          <span class="tab-badge">2</span> Calibración Cinética (P80)
        </button>
      </nav>
    </header>

    <div v-if="statusMsg" class="alert-banner success">
      ✅ {{ statusMsg }}
      <button class="close-alert" @click="statusMsg = ''">✕</button>
    </div>

    <!-- =================================================================== -->
    <!-- TAB 1: SIMULACIÓN Y ESCALAMIENTO JKSIMMET                           -->
    <!-- =================================================================== -->
    <div v-show="activeTab === 'simulate'" class="pane-grid">
      <!-- PANEL IZQUIERDO: PARÁMETROS -->
      <section class="card input-card">
        <div class="card-header">
          <div>
            <h3>🛠️ Parámetros del Molino</h3>
            <small class="header-note">Los cálculos se actualizan en tiempo real</small>
          </div>
          <div class="preset-group">
            <button type="button" class="btn-preset" @click="applyPreset('primary')">Primario 14'×20'</button>
            <button type="button" class="btn-preset" @click="applyPreset('secondary')">Secundario 10'×16'</button>
            <button type="button" class="btn-preset" @click="applyPreset('pilot')">Piloto 4'×6'</button>
          </div>
        </div>

        <div class="section-label">Geometría y Operación Actual</div>
        <div class="fields-grid">
          <div class="form-group">
            <label>Diámetro Interno D (m)</label>
            <input type="number" v-model.number="millParams.diameter_m" step="0.1" min="0.4" max="12" />
          </div>
          <div class="form-group">
            <label>Longitud Efectiva L (m)</label>
            <input type="number" v-model.number="millParams.length_m" step="0.1" min="0.4" max="15" />
          </div>
          <div class="form-group">
            <label>% Velocidad Crítica (Nc)</label>
            <input type="number" v-model.number="millParams.criticalSpeedPercent" step="1" min="40" max="90" />
          </div>
          <div class="form-group">
            <label>% Llenado de Bolas (J)</label>
            <input type="number" v-model.number="millParams.ballFillingPercent" step="1" min="15" max="50" />
          </div>
          <div class="form-group">
            <label>Bola Máxima (mm)</label>
            <input type="number" v-model.number="millParams.ballTopSizeMm" step="5" min="15" max="125" />
          </div>
          <div class="form-group">
            <label>Tonelaje Sólidos (t/h)</label>
            <input type="number" v-model.number="feedConfig.solidsTph" step="5" min="1" max="5000" />
          </div>
          <div class="form-group">
            <label>% Sólidos en Pulpa</label>
            <input type="number" v-model.number="feedConfig.solidsPercent" step="1" min="20" max="85" />
          </div>
          <div class="form-group">
            <label>G.E. Mineral (t/m³)</label>
            <input type="number" v-model.number="millParams.oreSpecificGravity" step="0.05" min="1.5" max="5.5" />
          </div>
          <div class="form-group">
            <label>Bond Work Index Wi (kWh/t)</label>
            <input type="number" v-model.number="millParams.workIndex" step="0.2" min="4" max="30" />
          </div>
          <div class="form-group">
            <label>Tasa Cinética Base K máx.</label>
            <input type="number" v-model.number="millParams.maxBreakageRateK" step="1" min="5" max="220" />
          </div>
        </div>

        <!-- ESCALAMIENTO JKSIMMET -->
        <div class="scaling-box">
          <div class="scaling-header" @click="showScaling = !showScaling">
            <span>📐 Escalamiento JKSimMet (Molino de Referencia)</span>
            <div class="scaling-badges">
              <span class="badge-factor">Factor: {{ simResult.scaling.totalScaleFactor }}×</span>
              <span class="badge-a0">a₀ = {{ simResult.scaling.a0 }} min⁻¹</span>
              <span class="toggle-caret">{{ showScaling ? '▴' : '▾' }}</span>
            </div>
          </div>
          <div v-show="showScaling" class="scaling-body">
            <div class="fields-grid">
              <div class="form-group">
                <label>D Referencia (m)</label>
                <input type="number" v-model.number="millParams.origDiameter_m" step="0.1" min="0.4" max="12" />
              </div>
              <div class="form-group">
                <label>Nc Referencia (%)</label>
                <input type="number" v-model.number="millParams.origCriticalSpeedPercent" step="1" min="40" max="90" />
              </div>
              <div class="form-group">
                <label>J Referencia (%)</label>
                <input type="number" v-model.number="millParams.origBallFillingPercent" step="1" min="15" max="50" />
              </div>
              <div class="form-group">
                <label>Bola Ref. (mm)</label>
                <input type="number" v-model.number="millParams.origBallTopSizeMm" step="5" min="15" max="125" />
              </div>
            </div>
            <div class="scaling-breakdown">
              <span>Φ<sub>D</sub> = {{ simResult.scaling.diamScale }}</span>
              <span>Φ<sub>Nc</sub> = {{ simResult.scaling.speedScale }}</span>
              <span>Φ<sub>J</sub> = {{ simResult.scaling.loadScale }}</span>
              <span>Φ<sub>bola</sub> = {{ simResult.scaling.ballScale }}</span>
              <span>μ = {{ simResult.scaling.mu }} µm</span>
            </div>
          </div>
        </div>

        <!-- ALIMENTACIÓN GRANULOMÉTRICA -->
        <div class="feed-box">
          <div class="feed-header">
            <span class="section-label" style="margin: 0;">Granulometría de Alimentación</span>
            <div class="mode-switch">
              <button
                type="button"
                :class="['mode-btn', { active: feedMode === 'rosin' }]"
                @click="feedMode = 'rosin'"
              >
                Por F80 (Rosin-Rammler)
              </button>
              <button
                type="button"
                :class="['mode-btn', { active: feedMode === 'manual' }]"
                @click="switchToManualFeed"
              >
                Tabla Manual
              </button>
            </div>
          </div>

          <div v-if="feedMode === 'rosin'" class="fields-grid two-col" style="margin-top: 10px;">
            <div class="form-group">
              <label>F80 Alimentación (µm)</label>
              <input type="number" v-model.number="feedConfig.f80Microns" step="50" min="50" max="15000" />
            </div>
            <div class="form-group">
              <label>Pendiente Rosin-Rammler (m)</label>
              <input type="number" v-model.number="feedConfig.slopeM" step="0.05" min="0.3" max="2.5" />
            </div>
          </div>

          <div v-else class="manual-sieves-wrap">
            <table class="mini-table">
              <thead>
                <tr>
                  <th>Malla (µm)</th>
                  <th>% Pasante Alim.</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(s, idx) in manualFeedRows" :key="s.size">
                  <td>{{ s.size }}</td>
                  <td>
                    <input
                      type="number"
                      v-model.number="manualFeedRows[idx].passing"
                      min="0"
                      max="100"
                      step="0.5"
                      class="cell-input"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <!-- PANEL DERECHO: RESULTADOS, GRÁFICO Y TABLA -->
      <section class="card results-card">
        <h3>📈 Resultados de Molienda</h3>

        <!-- TARJETAS KPI -->
        <div class="kpi-grid">
          <div class="kpi-box">
            <span class="kpi-label">F80 Alimentación</span>
            <span class="kpi-value">{{ simResult.f80 }} <small>µm</small></span>
          </div>
          <div class="kpi-box kpi-highlight">
            <span class="kpi-label">P80 Producto</span>
            <span class="kpi-value">{{ simResult.p80 }} <small>µm</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Razón de Reducción</span>
            <span class="kpi-value">{{ simResult.reductionRatio }}<small>:1</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Tiempo Residencia (τ)</span>
            <span class="kpi-value">{{ simResult.residenceTimeMinutes }} <small>min</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Potencia Estimada</span>
            <span class="kpi-value">{{ simResult.power.powerKw }} <small>kW</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Energía Esp. Bond</span>
            <span class="kpi-value">{{ simResult.bondSpecificEnergyKwhPerTon }} <small>kWh/t</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Velocidad Operativa</span>
            <span class="kpi-value">{{ simResult.power.operatingSpeedRpm }} <small>RPM</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Volumen Interno</span>
            <span class="kpi-value">{{ simResult.power.millVolumeM3 }} <small>m³</small></span>
          </div>
        </div>

        <!-- GRÁFICO LOG-LINEAL GRANULOMÉTRICO -->
        <div class="chart-card">
          <div class="chart-header">
            <span class="chart-title">Curva Granulométrica (Escala Logarítmica)</span>
            <div class="chart-legend">
              <span class="leg-item"><i class="leg-dot feed"></i> Alimentación (F80: {{ simResult.f80 }} µm)</span>
              <span class="leg-item"><i class="leg-dot prod"></i> Producto (P80: {{ simResult.p80 }} µm)</span>
            </div>
          </div>
          <svg viewBox="0 0 640 250" class="psd-svg" preserveAspectRatio="xMidYMid meet">
            <!-- Grilla Horizontal (% Pasante) -->
            <g v-for="pct in [0, 20, 40, 60, 80, 100]" :key="'y-' + pct">
              <line
                :x1="chartPad.left"
                :x2="chartW - chartPad.right"
                :y1="yForPct(pct)"
                :y2="yForPct(pct)"
                :stroke="pct === 80 ? '#f59e0b' : '#e2e8f0'"
                :stroke-dasharray="pct === 80 ? '5,4' : 'none'"
                :stroke-width="pct === 80 ? 1.3 : 1"
              />
              <text :x="chartPad.left - 8" :y="yForPct(pct) + 3.5" text-anchor="end" class="axis-text">{{ pct }}%</text>
            </g>

            <!-- Grilla Vertical (Micrones log) -->
            <g v-for="tick in logTicks" :key="'x-' + tick">
              <line
                :x1="xForSize(tick)"
                :x2="xForSize(tick)"
                :y1="chartPad.top"
                :y2="chartH - chartPad.bottom"
                stroke="#f1f5f9"
                stroke-width="1"
              />
              <text :x="xForSize(tick)" :y="chartH - chartPad.bottom + 15" text-anchor="middle" class="axis-text">{{ tick }}</text>
            </g>

            <!-- Ejes -->
            <line :x1="chartPad.left" :x2="chartPad.left" :y1="chartPad.top" :y2="chartH - chartPad.bottom" stroke="#94a3b8" stroke-width="1.2" />
            <line :x1="chartPad.left" :x2="chartW - chartPad.right" :y1="chartH - chartPad.bottom" :y2="chartH - chartPad.bottom" stroke="#94a3b8" stroke-width="1.2" />

            <!-- Curva Alimentación -->
            <polyline :points="feedPolyline" fill="none" stroke="#64748b" stroke-width="2.4" stroke-linejoin="round" />
            <!-- Curva Producto -->
            <polyline :points="productPolyline" fill="none" stroke="#b45309" stroke-width="2.8" stroke-linejoin="round" />

            <!-- Puntos -->
            <circle
              v-for="(pt, idx) in feedPoints"
              :key="'fp-' + idx"
              :cx="pt.x"
              :cy="pt.y"
              r="3"
              fill="#64748b"
            />
            <circle
              v-for="(pt, idx) in productPoints"
              :key="'pp-' + idx"
              :cx="pt.x"
              :cy="pt.y"
              r="3.4"
              fill="#b45309"
            />

            <text :x="(chartPad.left + chartW - chartPad.right) / 2" :y="chartH - 4" text-anchor="middle" class="axis-title">
              Tamaño de Partícula (µm) — Escala Log₁₀
            </text>
          </svg>
        </div>

        <!-- TABLA GRANULOMÉTRICA -->
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Malla (µm)</th>
                <th>Alim. % Pasante</th>
                <th>Alim. % Retenido</th>
                <th>Prod. % Pasante</th>
                <th>Prod. % Retenido</th>
                <th>Selección Sᵢ (min⁻¹)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(size, idx) in simResult.feedPsd.sizes" :key="size">
                <td class="num-bold">{{ size }}</td>
                <td>{{ simResult.feedPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td>{{ (simResult.feedRetained[idx] * 100).toFixed(2) }}%</td>
                <td class="prod-cell">{{ simResult.productPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td>{{ (simResult.productRetained[idx] * 100).toFixed(2) }}%</td>
                <td class="sel-cell">{{ simResult.selectionFunction[idx].toFixed(3) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>

    <!-- =================================================================== -->
    <!-- TAB 2: CALIBRACIÓN CINÉTICA (P80 OBJETIVO)                          -->
    <!-- =================================================================== -->
    <div v-show="activeTab === 'calibrate'" class="calibrate-pane">
      <section class="card calibrate-card">
        <h3>🎯 Calibración Cinética de Austin (Ajuste a P80 de Planta)</h3>
        <p class="calib-desc">
          Ingresa el <strong>P80 real</strong> medido a la descarga de tu molino de bolas para calcular automáticamente la constante cinética <strong>K máx.</strong> (y <strong>a₀</strong> escalado) que reproduce dicho tamaño de corte con las condiciones actuales de geometría, tonelaje y alimentación.
        </p>

        <div class="calib-controls">
          <div class="form-group">
            <label>P80 Objetivo Medido en Planta (µm)</label>
            <input type="number" v-model.number="targetP80Microns" step="5" min="20" max="3000" />
          </div>
          <button type="button" class="btn-calibrate" @click="runCalibration">
            ⚡ Calibrar K máx.
          </button>
        </div>

        <div v-if="calibrationResult" class="calib-results">
          <div class="kpi-grid">
            <div class="kpi-box kpi-highlight">
              <span class="kpi-label">K máx. Calibrado</span>
              <span class="kpi-value">{{ calibrationResult.calibratedK }}</span>
            </div>
            <div class="kpi-box">
              <span class="kpi-label">a₀ Resultante</span>
              <span class="kpi-value">{{ calibrationResult.calibratedA0 }} <small>min⁻¹</small></span>
            </div>
            <div class="kpi-box">
              <span class="kpi-label">P80 Alcanzado</span>
              <span class="kpi-value">{{ calibrationResult.achievedP80 }} <small>µm</small></span>
            </div>
            <div class="kpi-box">
              <span class="kpi-label">Error Residual</span>
              <span class="kpi-value">{{ calibrationResult.errorMicrons }} <small>µm</small></span>
            </div>
          </div>

          <button type="button" class="btn-apply-calib" @click="applyCalibratedK">
            ✓ Aplicar K = {{ calibrationResult.calibratedK }} al Simulador
          </button>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import {
  GRINDING_SIEVES_MICRONS,
  ParticleDistribution,
  BallMillModel,
  calibrateBallMillK
} from '../utils/ballMillEngine'

const activeTab = ref('simulate')
const showScaling = ref(true)
const feedMode = ref('rosin')
const statusMsg = ref('')

const millParams = reactive({
  diameter_m: 4.27, // 14 ft
  length_m: 6.10,   // 20 ft
  criticalSpeedPercent: 72,
  ballFillingPercent: 38,
  ballTopSizeMm: 65,
  workIndex: 13.5,
  oreSpecificGravity: 2.85,
  maxBreakageRateK: 44,
  origDiameter_m: 4.27,
  origCriticalSpeedPercent: 72,
  origBallFillingPercent: 38,
  origBallTopSizeMm: 65
})

const feedConfig = reactive({
  solidsTph: 220,
  solidsPercent: 72,
  f80Microns: 1850,
  slopeM: 0.95
})

const manualFeedRows = ref(
  GRINDING_SIEVES_MICRONS.map((size) => ({ size, passing: 50 }))
)

const targetP80Microns = ref(150)
const calibrationResult = ref(null)

function buildFeedPsd() {
  if (feedMode.value === 'manual') {
    const sizes = manualFeedRows.value.map(r => r.size)
    const passing = manualFeedRows.value.map(r => Math.max(0, Math.min(100, Number(r.passing) || 0)))
    return new ParticleDistribution(sizes, passing)
  }
  return ParticleDistribution.fromP80(
    GRINDING_SIEVES_MICRONS,
    Math.max(30, Number(feedConfig.f80Microns) || 1500),
    Math.max(0.25, Number(feedConfig.slopeM) || 0.95)
  )
}

function switchToManualFeed() {
  const currentPsd = buildFeedPsd()
  manualFeedRows.value = currentPsd.sizes.map((size, idx) => ({
    size,
    passing: Number(currentPsd.cumulativePassing[idx].toFixed(2))
  }))
  feedMode.value = 'manual'
}

const simResult = computed(() => {
  const feedPsd = buildFeedPsd()
  const mill = new BallMillModel(millParams)
  return mill.simulate(feedPsd, feedConfig.solidsTph, feedConfig.solidsPercent)
})

function applyPreset(preset) {
  if (preset === 'primary') {
    Object.assign(millParams, {
      diameter_m: 4.27,
      length_m: 6.10,
      criticalSpeedPercent: 72,
      ballFillingPercent: 38,
      ballTopSizeMm: 65,
      workIndex: 13.5,
      oreSpecificGravity: 2.85,
      maxBreakageRateK: 44,
      origDiameter_m: 4.27,
      origCriticalSpeedPercent: 72,
      origBallFillingPercent: 38,
      origBallTopSizeMm: 65
    })
    Object.assign(feedConfig, { solidsTph: 220, solidsPercent: 72, f80Microns: 1850, slopeM: 0.95 })
  } else if (preset === 'secondary') {
    Object.assign(millParams, {
      diameter_m: 3.05,
      length_m: 4.88,
      criticalSpeedPercent: 74,
      ballFillingPercent: 36,
      ballTopSizeMm: 40,
      workIndex: 14.2,
      oreSpecificGravity: 2.85,
      maxBreakageRateK: 48,
      origDiameter_m: 3.05,
      origCriticalSpeedPercent: 74,
      origBallFillingPercent: 36,
      origBallTopSizeMm: 40
    })
    Object.assign(feedConfig, { solidsTph: 140, solidsPercent: 70, f80Microns: 650, slopeM: 1.05 })
  } else if (preset === 'pilot') {
    Object.assign(millParams, {
      diameter_m: 1.22,
      length_m: 1.83,
      criticalSpeedPercent: 70,
      ballFillingPercent: 35,
      ballTopSizeMm: 38,
      workIndex: 12.5,
      oreSpecificGravity: 2.75,
      maxBreakageRateK: 40,
      origDiameter_m: 1.22,
      origCriticalSpeedPercent: 70,
      origBallFillingPercent: 35,
      origBallTopSizeMm: 38
    })
    Object.assign(feedConfig, { solidsTph: 12, solidsPercent: 68, f80Microns: 1200, slopeM: 0.9 })
  }
  feedMode.value = 'rosin'
  statusMsg.value = 'Preset aplicado correctamente.'
}

function runCalibration() {
  const feedPsd = buildFeedPsd()
  calibrationResult.value = calibrateBallMillK({
    feedPsd,
    millParams: { ...millParams },
    solidsTph: feedConfig.solidsTph,
    solidsPercent: feedConfig.solidsPercent,
    targetP80: Math.max(20, Number(targetP80Microns.value) || 150)
  })
}

function applyCalibratedK() {
  if (!calibrationResult.value) return
  millParams.maxBreakageRateK = calibrationResult.value.calibratedK
  activeTab.value = 'simulate'
  statusMsg.value = `Constante K máx. actualizada a ${calibrationResult.value.calibratedK}.`
}

// Gráfico SVG Log-Lineal
const chartW = 640
const chartH = 250
const chartPad = { top: 14, right: 20, bottom: 34, left: 44 }
const logTicks = [10, 25, 53, 106, 212, 425, 850, 1700, 3350]
const minLog = Math.log10(10)
const maxLog = Math.log10(3350)

function xForSize(size) {
  const usableW = chartW - chartPad.left - chartPad.right
  const ratio = (Math.log10(Math.max(10, size)) - minLog) / (maxLog - minLog)
  return chartPad.left + ratio * usableW
}

function yForPct(pct) {
  const usableH = chartH - chartPad.top - chartPad.bottom
  return chartPad.top + ((100 - pct) / 100) * usableH
}

const feedPoints = computed(() =>
  simResult.value.feedPsd.sizes.map((s, idx) => ({
    x: xForSize(s),
    y: yForPct(simResult.value.feedPsd.cumulativePassing[idx])
  }))
)

const productPoints = computed(() =>
  simResult.value.productPsd.sizes.map((s, idx) => ({
    x: xForSize(s),
    y: yForPct(simResult.value.productPsd.cumulativePassing[idx])
  }))
)

const feedPolyline = computed(() => feedPoints.value.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '))
const productPolyline = computed(() => productPoints.value.map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '))
</script>

<style scoped>
.ballmill-module-container {
  height: 100%;
  overflow-y: auto;
  padding: 20px 24px 36px;
  background: #f8fafc;
  color: #1e293b;
  box-sizing: border-box;
}

.module-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 14px;
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 16px 20px;
  margin-bottom: 18px;
}

.header-info {
  display: flex;
  align-items: center;
  gap: 14px;
}

.module-icon {
  font-size: 2rem;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 12px;
  width: 50px;
  height: 50px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.header-info h2 {
  margin: 0 0 4px 0;
  font-size: 1.25rem;
  color: #0f172a;
}

.subtitle {
  margin: 0;
  font-size: 0.85rem;
  color: #64748b;
}

.module-tabs {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 9px 14px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  font-size: 0.86rem;
  cursor: pointer;
  transition: all 0.18s ease;
}

.tab-btn.active {
  background: #0f172a;
  color: #ffffff;
  border-color: #0f172a;
}

.tab-badge {
  background: rgba(180, 83, 9, 0.18);
  color: #b45309;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
}

.tab-btn.active .tab-badge {
  background: #b45309;
  color: #ffffff;
}

.alert-banner.success {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #f0fdf4;
  border: 1px solid #86efac;
  color: #166534;
  padding: 10px 14px;
  border-radius: 10px;
  margin-bottom: 14px;
  font-size: 0.88rem;
  font-weight: 600;
}

.close-alert {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: inherit;
}

.pane-grid {
  display: grid;
  grid-template-columns: minmax(340px, 440px) 1fr;
  gap: 18px;
  align-items: start;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 18px;
  box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 14px;
}

.card h3 {
  margin: 0 0 2px 0;
  font-size: 1.05rem;
  color: #0f172a;
}

.header-note {
  font-size: 0.78rem;
  color: #64748b;
}

.preset-group {
  display: flex;
  gap: 5px;
  flex-wrap: wrap;
}

.btn-preset {
  padding: 4px 9px;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  cursor: pointer;
}

.btn-preset:hover {
  border-color: #b45309;
  color: #b45309;
}

.section-label {
  font-size: 0.78rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  color: #b45309;
  margin: 10px 0 8px;
}

.fields-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.form-group label {
  display: block;
  font-size: 0.78rem;
  font-weight: 600;
  color: #475569;
  margin-bottom: 4px;
}

.form-group input {
  width: 100%;
  box-sizing: border-box;
  padding: 7px 10px;
  border: 1px solid #cbd5e1;
  border-radius: 7px;
  font-size: 0.88rem;
  color: #0f172a;
}

.form-group input:focus {
  outline: none;
  border-color: #b45309;
  box-shadow: 0 0 0 2px rgba(180, 83, 9, 0.14);
}

.scaling-box {
  margin-top: 14px;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  background: #f8fafc;
  overflow: hidden;
}

.scaling-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  padding: 10px 12px;
  font-size: 0.82rem;
  font-weight: 700;
  color: #1e293b;
  cursor: pointer;
}

.scaling-badges {
  display: flex;
  align-items: center;
  gap: 6px;
}

.badge-factor,
.badge-a0 {
  font-size: 0.72rem;
  padding: 2px 7px;
  border-radius: 999px;
  font-weight: 700;
}

.badge-factor {
  background: #fff7ed;
  color: #b45309;
  border: 1px solid #fed7aa;
}

.badge-a0 {
  background: #eff6ff;
  color: #1d4ed8;
  border: 1px solid #bfdbfe;
}

.scaling-body {
  padding: 0 12px 12px;
}

.scaling-breakdown {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 8px;
  font-size: 0.75rem;
  color: #475569;
  font-weight: 600;
}

.feed-box {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid #e2e8f0;
}

.feed-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.mode-switch {
  display: flex;
  background: #f1f5f9;
  padding: 3px;
  border-radius: 8px;
  gap: 4px;
}

.mode-btn {
  border: none;
  background: transparent;
  padding: 4px 9px;
  font-size: 0.74rem;
  font-weight: 600;
  color: #475569;
  border-radius: 6px;
  cursor: pointer;
}

.mode-btn.active {
  background: #ffffff;
  color: #0f172a;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.1);
}

.manual-sieves-wrap {
  margin-top: 10px;
  max-height: 220px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.mini-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8rem;
}

.mini-table th,
.mini-table td {
  padding: 5px 8px;
  border-bottom: 1px solid #f1f5f9;
  text-align: center;
}

.mini-table th {
  background: #f8fafc;
  position: sticky;
  top: 0;
  font-weight: 700;
  color: #475569;
}

.cell-input {
  width: 82px;
  padding: 4px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  text-align: right;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
  margin: 12px 0 16px;
}

.kpi-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 10px 12px;
}

.kpi-highlight {
  background: #fff7ed;
  border-color: #fed7aa;
}

.kpi-label {
  display: block;
  font-size: 0.72rem;
  font-weight: 600;
  color: #64748b;
  margin-bottom: 4px;
}

.kpi-value {
  font-size: 1.15rem;
  font-weight: 800;
  color: #0f172a;
}

.kpi-highlight .kpi-value {
  color: #b45309;
}

.kpi-value small {
  font-size: 0.72rem;
  font-weight: 600;
  color: #64748b;
}

.chart-card {
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px;
  margin-bottom: 16px;
  background: #ffffff;
}

.chart-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 8px;
}

.chart-title {
  font-size: 0.84rem;
  font-weight: 700;
  color: #1e293b;
}

.chart-legend {
  display: flex;
  gap: 14px;
  font-size: 0.76rem;
  color: #475569;
  font-weight: 600;
}

.leg-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.leg-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  display: inline-block;
}

.leg-dot.feed { background: #64748b; }
.leg-dot.prod { background: #b45309; }

.psd-svg {
  width: 100%;
  height: auto;
  display: block;
}

.axis-text {
  font-size: 10px;
  fill: #64748b;
}

.axis-title {
  font-size: 10.5px;
  font-weight: 600;
  fill: #475569;
}

.table-wrap {
  max-height: 290px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.82rem;
}

.data-table th,
.data-table td {
  padding: 7px 10px;
  border-bottom: 1px solid #f1f5f9;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.data-table th {
  background: #f8fafc;
  position: sticky;
  top: 0;
  text-align: right;
  font-weight: 700;
  color: #475569;
}

.data-table th:first-child,
.data-table td:first-child {
  text-align: left;
}

.num-bold {
  font-weight: 700;
  color: #0f172a;
}

.prod-cell {
  font-weight: 700;
  color: #b45309;
}

.sel-cell {
  color: #1d4ed8;
  font-weight: 600;
}

.calibrate-pane {
  max-width: 780px;
}

.calib-desc {
  font-size: 0.88rem;
  color: #475569;
  line-height: 1.55;
  margin: 6px 0 16px;
}

.calib-controls {
  display: flex;
  gap: 12px;
  align-items: flex-end;
  flex-wrap: wrap;
}

.calib-controls .form-group {
  min-width: 240px;
}

.btn-calibrate,
.btn-apply-calib {
  padding: 9px 16px;
  border: none;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
}

.btn-calibrate {
  background: #0f172a;
  color: #ffffff;
}

.btn-apply-calib {
  background: #b45309;
  color: #ffffff;
}

.calib-results {
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid #e2e8f0;
}

@media (max-width: 1024px) {
  .pane-grid {
    grid-template-columns: 1fr;
  }
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

<template>
  <div class="ballmill-module-container">
    <!-- CABECERA DEL MÓDULO -->
    <header class="module-header">
      <div class="header-info">
        <span class="module-icon">⚙️</span>
        <div>
          <h2>Módulo de Molino de Bolas (Austin · N-Mezcladores · Hogg &amp; Fuerstenau)</h2>
          <p class="subtitle">
            Flujo en 4 etapas: Datos base (20 mallas Tyler) → Calibración multiparámetro → Verificación → Simulación de escenarios
          </p>
        </div>
      </div>

      <!-- STEPPER DE 4 ETAPAS -->
      <nav class="stepper-tabs" aria-label="Etapas del modelo">
        <button
          :class="['step-btn', { active: activeStep === 1, completed: isCalibrated }]"
          @click="activeStep = 1"
        >
          <span class="step-num">1</span>
          <span>Datos Base</span>
        </button>
        <span class="step-sep">→</span>
        <button
          :class="['step-btn', { active: activeStep === 2, completed: isCalibrated }]"
          @click="activeStep = 2"
        >
          <span class="step-num">2</span>
          <span>Calibración</span>
        </button>
        <span class="step-sep">→</span>
        <button
          :class="['step-btn', { active: activeStep === 3, locked: !isCalibrated, completed: isCalibrated }]"
          @click="goToStep(3)"
        >
          <span class="step-num">3</span>
          <span>Verificación</span>
        </button>
        <span class="step-sep">→</span>
        <button
          :class="['step-btn', { active: activeStep === 4, locked: !isCalibrated }]"
          @click="goToStep(4)"
        >
          <span class="step-num">4</span>
          <span>Simular Escenarios</span>
        </button>
      </nav>
    </header>

    <div v-if="statusMsg" class="alert-banner success">
      <span>✅ {{ statusMsg }}</span>
      <button class="close-alert" @click="statusMsg = ''">✕</button>
    </div>
    <div v-if="warnMsg" class="alert-banner warn">
      <span>⚠️ {{ warnMsg }}</span>
      <button class="close-alert" @click="warnMsg = ''">✕</button>
    </div>

    <!-- =================================================================== -->
    <!-- ETAPA 1: DATOS BASE (GEOMETRÍA, OPERACIÓN Y 20 MALLAS)              -->
    <!-- =================================================================== -->
    <div v-show="activeStep === 1" class="step-panel">
      <div class="card">
        <div class="card-header">
          <div>
            <h3>1. Datos Base del Molino y Muestreo</h3>
            <small class="header-note">Ingresa dimensiones, condiciones de operación y granulometría medida (alimentación y descarga).</small>
          </div>
          <div class="preset-group">
            <button type="button" class="btn-preset btn-preset-accent" @click="applyPreset('base_excel')">Caso Base (18.5'×22')</button>
            <button type="button" class="btn-preset" @click="applyPreset('primary')">Primario 14'×20'</button>
            <button type="button" class="btn-preset" @click="applyPreset('secondary')">Secundario 10'×16'</button>
          </div>
        </div>

        <div class="two-col-layout">
          <!-- COLUMNA IZQUIERDA: GEOMETRÍA Y OPERACIÓN BASE -->
          <div>
            <div class="feed-header">
              <div class="section-label" style="margin: 0;">Geometría y Operación Base</div>
              <div class="mode-switch">
                <button type="button" :class="['mode-btn', { active: dimUnit === 'ft' }]" @click="dimUnit = 'ft'">Pies (ft)</button>
                <button type="button" :class="['mode-btn', { active: dimUnit === 'm' }]" @click="dimUnit = 'm'">Metros (m)</button>
              </div>
            </div>

            <div class="fields-grid" style="margin-top: 10px;">
              <div class="form-group" v-if="dimUnit === 'ft'">
                <label>Diámetro Efectivo D (ft)</label>
                <input type="number" :value="toFt(baseMill.diameter_m)" @input="e => { baseMill.diameter_m = toM(e.target.value); invalidateCalibration() }" step="0.5" min="1" max="40" />
              </div>
              <div class="form-group" v-else>
                <label>Diámetro Efectivo D (m)</label>
                <input type="number" v-model.number="baseMill.diameter_m" step="0.1" min="0.4" max="12" @input="invalidateCalibration" />
              </div>

              <div class="form-group" v-if="dimUnit === 'ft'">
                <label>Longitud Efectiva L (ft)</label>
                <input type="number" :value="toFt(baseMill.length_m)" @input="e => { baseMill.length_m = toM(e.target.value); invalidateCalibration() }" step="0.5" min="1" max="50" />
              </div>
              <div class="form-group" v-else>
                <label>Longitud Efectiva L (m)</label>
                <input type="number" v-model.number="baseMill.length_m" step="0.1" min="0.4" max="15" @input="invalidateCalibration" />
              </div>

              <div class="form-group">
                <label>% Velocidad Crítica (Nc)</label>
                <input type="number" v-model.number="baseMill.criticalSpeedPercent" step="1" min="40" max="90" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>% Llenado de Bolas (J)</label>
                <input type="number" v-model.number="baseMill.ballFillingPercent" step="1" min="15" max="50" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>Bola Make-up (mm)</label>
                <input type="number" v-model.number="baseMill.ballTopSizeMm" step="1" min="15" max="125" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>Tonelaje Seco (t/h)</label>
                <input type="number" v-model.number="baseFeed.solidsTph" step="10" min="1" max="5000" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>% Sólidos en Peso</label>
                <input type="number" v-model.number="baseFeed.solidsPercent" step="1" min="20" max="85" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>G.E. Mineral (t/m³)</label>
                <input type="number" v-model.number="baseMill.oreSpecificGravity" step="0.05" min="1.5" max="5.5" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>Densidad Bolas (t/m³)</label>
                <input type="number" v-model.number="baseMill.ballsDensity" step="0.05" min="6.5" max="8.2" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>Ángulo Elevación (°) / Pérd. (%)</label>
                <div class="split-inputs">
                  <input type="number" v-model.number="baseMill.liftAngleDeg" step="1" min="20" max="45" title="Ángulo de elevación (°)" @input="invalidateCalibration" />
                  <input type="number" v-model.number="baseMill.lossesPercent" step="1" min="0" max="25" title="% Pérdidas mecánicas/eléctricas" @input="invalidateCalibration" />
                </div>
              </div>
            </div>

            <div class="summary-strip" style="margin-top: 14px;">
              <span><strong>RPM Op.:</strong> {{ basePowerPreview.operatingSpeedRpm }}</span>
              <span><strong>ρ Pulpa:</strong> {{ basePowerPreview.slurryDensity }} t/m³</span>
              <span><strong>Pot. Neta:</strong> {{ basePowerPreview.netPowerKw }} kW</span>
              <span><strong>Pot. Bruta:</strong> {{ basePowerPreview.grossPowerKw }} kW</span>
            </div>
          </div>

          <!-- COLUMNA DERECHA: GRANULOMETRÍA 20 MALLAS O F80/P80 -->
          <div>
            <div class="feed-header">
              <div class="section-label" style="margin: 0;">Granulometría Medida (Alim. y Descarga)</div>
              <div class="mode-switch">
                <button
                  type="button"
                  :class="['mode-btn', { active: feedMode === 'manual' }]"
                  @click="feedMode = 'manual'; invalidateCalibration()"
                >
                  20 Mallas Tyler
                </button>
                <button
                  type="button"
                  :class="['mode-btn', { active: feedMode === 'rosin' }]"
                  @click="feedMode = 'rosin'; invalidateCalibration()"
                >
                  Por F80 / P80
                </button>
              </div>
            </div>

            <div v-if="feedMode === 'rosin'" class="fields-grid" style="margin-top: 10px;">
              <div class="form-group">
                <label>F80 Alimentación Medido (µm)</label>
                <input type="number" v-model.number="baseFeed.f80Microns" step="25" min="50" max="20000" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>Pendiente Alim. (m)</label>
                <input type="number" v-model.number="baseFeed.slopeM" step="0.05" min="0.3" max="2.5" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>P80 Descarga Medido (µm)</label>
                <input type="number" v-model.number="measuredProduct.p80Microns" step="10" min="20" max="5000" @input="invalidateCalibration" />
              </div>
              <div class="form-group">
                <label>Pendiente Desc. (m)</label>
                <input type="number" v-model.number="measuredProduct.slopeM" step="0.05" min="0.3" max="2.5" @input="invalidateCalibration" />
              </div>
            </div>

            <div v-else>
              <div class="manual-sieves-wrap">
                <table class="mini-table">
                  <thead>
                    <tr>
                      <th>Malla</th>
                      <th>Abertura (µm)</th>
                      <th>Alim. % Pas.</th>
                      <th>Desc. Exp % Pas.</th>
                      <th>Acción</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-for="(row, idx) in manualRows" :key="idx">
                      <td>
                        <input
                          type="text"
                          v-model="manualRows[idx].mesh"
                          class="cell-input cell-mesh"
                          placeholder="Malla"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          v-model.number="manualRows[idx].size"
                          min="1"
                          step="any"
                          class="cell-input"
                          @input="invalidateCalibration"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          v-model.number="manualRows[idx].feedPassing"
                          min="0"
                          max="100"
                          step="0.1"
                          class="cell-input"
                          @input="invalidateCalibration"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          v-model.number="manualRows[idx].prodPassing"
                          min="0"
                          max="100"
                          step="0.1"
                          class="cell-input"
                          @input="invalidateCalibration"
                        />
                      </td>
                      <td class="action-cell">
                        <button
                          type="button"
                          class="btn-icon-del"
                          title="Eliminar malla"
                          :disabled="manualRows.length <= 3"
                          @click="removeSieveRow(idx)"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="sieve-table-actions">
                <button type="button" class="btn-add-sieve" @click="addSieveRow">
                  ➕ Añadir Malla
                </button>
                <button type="button" class="btn-sort-sieves" @click="sortSieveRows" title="Ordenar de mayor a menor abertura">
                  ⇅ Ordenar (µm)
                </button>
                <span class="sieve-count-badge">{{ manualRows.length }} mallas</span>
              </div>
            </div>

            <div class="summary-strip">
              <span><strong>F80 Base:</strong> {{ Math.round(baseFeedPsd.getPercentile(80)) }} µm</span>
              <span><strong>P80 Medido:</strong> {{ Math.round(measuredProdPsd.getPercentile(80)) }} µm</span>
              <span><strong>-400# Exp:</strong> {{ measuredProdPsd.cumulativePassing[measuredProdPsd.cumulativePassing.length - 1].toFixed(2) }}%</span>
            </div>
          </div>
        </div>

        <div class="step-footer">
          <button type="button" class="btn-primary" @click="activeStep = 2">
            Continuar a Etapa 2: Calibración →
          </button>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- ETAPA 2: CALIBRACIÓN MULTIPARÁMETRO (ESTILO SOLVER)                 -->
    <!-- =================================================================== -->
    <div v-show="activeStep === 2" class="step-panel">
      <div class="card">
        <div class="card-header">
          <div>
            <h3>2. Calibración Cinética (Función de Selección y Fractura)</h3>
            <small class="header-note">
              Ajusta automáticamente <strong>α₀, α₁ y D<sub>crit</sub></strong> minimizando la Función Objetivo <strong>Σ (Exp − Adj)²</strong> en toda la curva granulométrica.
            </small>
          </div>
        </div>

        <div class="calib-summary-box">
          <div><strong>Molino Base:</strong> D = {{ toFt(baseMill.diameter_m) }} ft ({{ baseMill.diameter_m.toFixed(2) }} m), L = {{ toFt(baseMill.length_m) }} ft ({{ baseMill.length_m.toFixed(2) }} m), Nc = {{ baseMill.criticalSpeedPercent }}%, J = {{ baseMill.ballFillingPercent }}%</div>
          <div><strong>Operación:</strong> {{ baseFeed.solidsTph }} t/h, {{ baseFeed.solidsPercent }}% sólidos | <strong>F80:</strong> {{ Math.round(baseFeedPsd.getPercentile(80)) }} µm → <strong>P80 Medido:</strong> {{ Math.round(measuredProdPsd.getPercentile(80)) }} µm</div>
        </div>

        <div class="calib-action-row">
          <button type="button" class="btn-primary" @click="runCalibration">
            ⚡ Ejecutar Calibración Automática (Solver)
          </button>
          <span class="hint-inline">O ajusta manualmente los parámetros de Austin abajo:</span>
        </div>

        <div class="two-col-layout" style="margin-top: 16px;">
          <div class="param-panel">
            <div class="section-label">Función de Selección (Sᵢᴱ)</div>
            <div class="fields-grid">
              <div class="form-group">
                <label>alpha0 (α₀)</label>
                <input type="number" v-model.number="fittedParams.alpha0" step="0.001" min="0.0001" max="1" @input="recomputeBaseWithParams" />
              </div>
              <div class="form-group">
                <label>alpha1 (α₁)</label>
                <input type="number" v-model.number="fittedParams.alpha1" step="0.02" min="0.1" max="1.5" @input="recomputeBaseWithParams" />
              </div>
              <div class="form-group">
                <label>alpha2 (α₂)</label>
                <input type="number" v-model.number="fittedParams.alpha2" step="0.1" min="1.0" max="5.0" @input="recomputeBaseWithParams" />
              </div>
              <div class="form-group">
                <label>Dcrit (µm)</label>
                <input type="number" v-model.number="fittedParams.Dcrit" step="100" min="300" max="25000" @input="recomputeBaseWithParams" />
              </div>
            </div>
          </div>

          <div class="param-panel">
            <div class="section-label">Función de Fractura (Bᵢⱼ)</div>
            <div class="fields-grid">
              <div class="form-group">
                <label>beta0 (β₀)</label>
                <input type="number" v-model.number="fittedParams.beta0" step="0.02" min="0.05" max="0.9" @input="recomputeBaseWithParams" />
              </div>
              <div class="form-group">
                <label>beta1 (β₁)</label>
                <input type="number" v-model.number="fittedParams.beta1" step="0.05" min="0.1" max="1.5" @input="recomputeBaseWithParams" />
              </div>
              <div class="form-group">
                <label>beta2 (β₂)</label>
                <input type="number" v-model.number="fittedParams.beta2" step="0.2" min="1.5" max="8.0" @input="recomputeBaseWithParams" />
              </div>
            </div>
          </div>
        </div>

        <div v-if="isCalibrated && calibratedBaseResult" class="kpi-grid" style="margin-top: 18px;">
          <div class="kpi-box kpi-highlight">
            <span class="kpi-label">Función Objetivo Σ(Error)²</span>
            <span class="kpi-value">{{ verificationStatus.objectiveFunction }}</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">P80 Ajustado</span>
            <span class="kpi-value">{{ calibratedBaseResult.p80 }} <small>µm</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">N Mezcladores</span>
            <span class="kpi-value">{{ calibratedBaseResult.nMixers }}</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Energía Bolas (Ē)</span>
            <span class="kpi-value">{{ calibratedBaseResult.eBar }} <small>kWh/t</small></span>
          </div>
        </div>

        <div class="step-footer between">
          <button type="button" class="btn-secondary" @click="activeStep = 1">
            ← Volver a Datos Base
          </button>
          <button type="button" class="btn-primary" :disabled="!isCalibrated" @click="activeStep = 3">
            Continuar a Etapa 3: Verificar Modelo →
          </button>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- ETAPA 3: VERIFICACIÓN DEL MODELO (MEDIDO VS AJUSTADO)               -->
    <!-- =================================================================== -->
    <div v-show="activeStep === 3" class="step-panel">
      <div class="card" v-if="calibratedBaseResult">
        <div class="card-header">
          <div>
            <h3>3. Verificación del Modelo (Experimental vs. Ajustado)</h3>
            <small class="header-note">Evalúa el ajuste de toda la curva y los indicadores energéticos de Hogg &amp; Fuerstenau antes de simular escenarios.</small>
          </div>
          <span :class="['verify-badge', verificationStatus.ok ? 'ok' : 'warn']">
            {{ verificationStatus.ok ? '✓ Modelo Verificado' : '⚠️ Revisar Ajuste' }}
          </span>
        </div>

        <div class="kpi-grid">
          <div class="kpi-box">
            <span class="kpi-label">P80 Medido / Modelo</span>
            <span class="kpi-value">{{ Math.round(measuredProdPsd.getPercentile(80)) }} / {{ calibratedBaseResult.p80 }} <small>µm</small></span>
          </div>
          <div class="kpi-box kpi-highlight">
            <span class="kpi-label">Error P80 / RMSE Curva</span>
            <span class="kpi-value">{{ verificationStatus.p80ErrorPct }}% <small>(RMSE {{ verificationStatus.rmsePct }}%)</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Potencia Neta / Bruta</span>
            <span class="kpi-value">{{ calibratedBaseResult.power.netPowerKw }} / {{ calibratedBaseResult.power.grossPowerKw }} <small>kW</small></span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Wio Operativo (Bruto)</span>
            <span class="kpi-value">{{ calibratedBaseResult.wio }} <small>kWh/t</small></span>
          </div>
        </div>

        <div class="chart-card">
          <div class="chart-header">
            <span class="chart-title">Verificación Granulométrica (20 Mallas Tyler · Escala Log₁₀)</span>
            <div class="chart-legend">
              <span class="leg-item"><i class="leg-dot feed"></i> Alimentación</span>
              <span class="leg-item"><i class="leg-dot measured"></i> Descarga Exp.</span>
              <span class="leg-item"><i class="leg-dot prod"></i> Descarga Modelo</span>
            </div>
          </div>
          <svg viewBox="0 0 640 245" class="psd-svg" preserveAspectRatio="xMidYMid meet">
            <g v-for="pct in [0, 20, 40, 60, 80, 100]" :key="'vy-' + pct">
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
            <g v-for="tick in logTicks" :key="'vx-' + tick">
              <line :x1="xForSize(tick)" :x2="xForSize(tick)" :y1="chartPad.top" :y2="chartH - chartPad.bottom" stroke="#f1f5f9" stroke-width="1" />
              <text :x="xForSize(tick)" :y="chartH - chartPad.bottom + 15" text-anchor="middle" class="axis-text">{{ tick }}</text>
            </g>
            <line :x1="chartPad.left" :x2="chartPad.left" :y1="chartPad.top" :y2="chartH - chartPad.bottom" stroke="#94a3b8" stroke-width="1.2" />
            <line :x1="chartPad.left" :x2="chartW - chartPad.right" :y1="chartH - chartPad.bottom" :y2="chartH - chartPad.bottom" stroke="#94a3b8" stroke-width="1.2" />

            <polyline :points="toPolyline(baseFeedPsd.sizes, baseFeedPsd.cumulativePassing)" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4,3" />
            <polyline :points="toPolyline(measuredProdPsd.sizes, measuredProdPsd.cumulativePassing)" fill="none" stroke="#0284c7" stroke-width="2.4" />
            <polyline :points="toPolyline(calibratedBaseResult.productPsd.sizes, calibratedBaseResult.productPsd.cumulativePassing)" fill="none" stroke="#b45309" stroke-width="2.6" />

            <text :x="(chartPad.left + chartW - chartPad.right) / 2" :y="chartH - 4" text-anchor="middle" class="axis-title">
              Abertura (µm) — Escala Log₁₀
            </text>
          </svg>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Malla</th>
                <th>Abertura (µm)</th>
                <th>Alim. % Pas.</th>
                <th>Exp. % Pas.</th>
                <th>Modelo % Pas.</th>
                <th>Error (%)</th>
                <th>Sᵢᴱ (t/kWh)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(size, idx) in calibratedBaseResult.feedPsd.sizes" :key="size + '-' + idx">
                <td class="num-bold">{{ getMeshLabel(idx) }}</td>
                <td>{{ size }}</td>
                <td>{{ calibratedBaseResult.feedPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td class="meas-cell">{{ measuredProdPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td class="prod-cell">{{ calibratedBaseResult.productPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td>{{ (calibratedBaseResult.productPsd.cumulativePassing[idx] - measuredProdPsd.cumulativePassing[idx]).toFixed(2) }}%</td>
                <td class="sel-cell">{{ calibratedBaseResult.selectionFunction[idx].toFixed(3) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="step-footer between">
          <button type="button" class="btn-secondary" @click="activeStep = 2">
            ← Ajustar Calibración
          </button>
          <button type="button" class="btn-primary" @click="enterSimulationStep">
            Continuar a Etapa 4: Simular Escenarios →
          </button>
        </div>
      </div>
    </div>

    <!-- =================================================================== -->
    <!-- ETAPA 4: SIMULACIÓN DE ESCENARIOS (BALLSIM_OPEN + ESCALAMIENTO)     -->
    <!-- =================================================================== -->
    <div v-show="activeStep === 4" class="pane-grid">
      <section class="card input-card">
        <div class="card-header">
          <div>
            <h3>4. Simulador de Escenarios</h3>
            <small class="header-note">Usa los parámetros calibrados (α₀={{ fittedParams.alpha0 }}, α₁={{ fittedParams.alpha1 }}, D<sub>crit</sub>={{ fittedParams.Dcrit }}).</small>
          </div>
          <button type="button" class="btn-preset" @click="resetScenarioToBase">↺ Igualar a Base</button>
        </div>

        <div class="fields-grid">
          <div class="form-group" v-if="dimUnit === 'ft'">
            <label>Diámetro Nuevo D (ft)</label>
            <input type="number" :value="toFt(scenarioMill.diameter_m)" @input="e => scenarioMill.diameter_m = toM(e.target.value)" step="0.5" min="1" max="40" />
          </div>
          <div class="form-group" v-else>
            <label>Diámetro Nuevo D (m)</label>
            <input type="number" v-model.number="scenarioMill.diameter_m" step="0.1" min="0.4" max="12" />
          </div>

          <div class="form-group" v-if="dimUnit === 'ft'">
            <label>Longitud Nueva L (ft)</label>
            <input type="number" :value="toFt(scenarioMill.length_m)" @input="e => scenarioMill.length_m = toM(e.target.value)" step="0.5" min="1" max="50" />
          </div>
          <div class="form-group" v-else>
            <label>Longitud Nueva L (m)</label>
            <input type="number" v-model.number="scenarioMill.length_m" step="0.1" min="0.4" max="15" />
          </div>

          <div class="form-group">
            <label>% Vel. Crítica (Nc)</label>
            <input type="number" v-model.number="scenarioMill.criticalSpeedPercent" step="1" min="40" max="90" />
          </div>
          <div class="form-group">
            <label>% Llenado de Bolas (J)</label>
            <input type="number" v-model.number="scenarioMill.ballFillingPercent" step="1" min="15" max="50" />
          </div>
          <div class="form-group">
            <label>Bola Make-up (mm)</label>
            <input type="number" v-model.number="scenarioMill.ballTopSizeMm" step="1" min="15" max="125" />
          </div>
          <div class="form-group">
            <label>Tonelaje Seco (t/h)</label>
            <input type="number" v-model.number="scenarioFeed.solidsTph" step="10" min="1" max="5000" />
          </div>
          <div class="form-group">
            <label>% Sólidos en Peso</label>
            <input type="number" v-model.number="scenarioFeed.solidsPercent" step="1" min="20" max="85" />
          </div>
          <div class="form-group">
            <label>F80 Alimentación (µm)</label>
            <input type="number" v-model.number="scenarioFeed.f80Microns" step="50" min="50" max="20000" />
          </div>
        </div>

        <div class="checkbox-row">
          <input id="chk-use-base-psd" type="checkbox" v-model="scenarioFeed.useExactBasePsd" />
          <label for="chk-use-base-psd">Usar exactamente la curva de alimentación de la Etapa 1</label>
        </div>

        <div class="scaling-summary" v-if="scenarioResult">
          <span>Escalamiento Sᵢᴱ: <strong>{{ scenarioResult.scaling.totalScaleFactor }}×</strong></span>
          <span>Ē Bolas: <strong>{{ scenarioResult.eBar }} kWh/t</strong></span>
          <span>N: <strong>{{ scenarioResult.nMixers }}</strong></span>
        </div>

        <div class="step-footer" style="margin-top: 16px;">
          <button type="button" class="btn-secondary" @click="activeStep = 3">
            ← Volver a Verificación
          </button>
        </div>
      </section>

      <section class="card results-card" v-if="scenarioResult && calibratedBaseResult">
        <h3>🚀 Comparativa: Escenario Base vs. Simulado</h3>

        <div class="kpi-grid">
          <div class="kpi-box kpi-highlight">
            <span class="kpi-label">P80 Simulado</span>
            <span class="kpi-value">{{ scenarioResult.p80 }} <small>µm</small></span>
            <span class="kpi-delta" :class="scenarioResult.p80 <= calibratedBaseResult.p80 ? 'good' : 'bad'">
              {{ formatDelta(Number((scenarioResult.p80 - calibratedBaseResult.p80).toFixed(1)), 'µm') }} vs Base
            </span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Potencia Bruta (H&amp;F)</span>
            <span class="kpi-value">{{ scenarioResult.power.grossPowerKw }} <small>kW</small></span>
            <span class="kpi-delta">Neta: {{ scenarioResult.power.netPowerKw }} kW</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">Wio Operativo</span>
            <span class="kpi-value">{{ scenarioResult.wio }} <small>kWh/t</small></span>
            <span class="kpi-delta">E. Esp: {{ scenarioResult.specificEnergyGross }} kWh/t</span>
          </div>
          <div class="kpi-box">
            <span class="kpi-label">% Finos (-400#)</span>
            <span class="kpi-value">{{ scenarioResult.finesMinus400 }} <small>%</small></span>
            <span class="kpi-delta">Base: {{ calibratedBaseResult.finesMinus400 }}%</span>
          </div>
        </div>

        <div class="chart-card">
          <div class="chart-header">
            <span class="chart-title">Curva de Descarga: Base Calibrado vs. Nuevo Escenario</span>
            <div class="chart-legend">
              <span class="leg-item"><i class="leg-dot measured"></i> Base ({{ calibratedBaseResult.p80 }} µm)</span>
              <span class="leg-item"><i class="leg-dot prod"></i> Escenario ({{ scenarioResult.p80 }} µm)</span>
            </div>
          </div>
          <svg viewBox="0 0 640 245" class="psd-svg" preserveAspectRatio="xMidYMid meet">
            <g v-for="pct in [0, 20, 40, 60, 80, 100]" :key="'sy-' + pct">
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
            <g v-for="tick in logTicks" :key="'sx-' + tick">
              <line :x1="xForSize(tick)" :x2="xForSize(tick)" :y1="chartPad.top" :y2="chartH - chartPad.bottom" stroke="#f1f5f9" stroke-width="1" />
              <text :x="xForSize(tick)" :y="chartH - chartPad.bottom + 15" text-anchor="middle" class="axis-text">{{ tick }}</text>
            </g>
            <line :x1="chartPad.left" :x2="chartPad.left" :y1="chartPad.top" :y2="chartH - chartPad.bottom" stroke="#94a3b8" stroke-width="1.2" />
            <line :x1="chartPad.left" :x2="chartW - chartPad.right" :y1="chartH - chartPad.bottom" :y2="chartH - chartPad.bottom" stroke="#94a3b8" stroke-width="1.2" />

            <polyline :points="toPolyline(calibratedBaseResult.productPsd.sizes, calibratedBaseResult.productPsd.cumulativePassing)" fill="none" stroke="#0284c7" stroke-width="2.2" stroke-dasharray="5,3" />
            <polyline :points="toPolyline(scenarioResult.productPsd.sizes, scenarioResult.productPsd.cumulativePassing)" fill="none" stroke="#b45309" stroke-width="2.8" />

            <text :x="(chartPad.left + chartW - chartPad.right) / 2" :y="chartH - 4" text-anchor="middle" class="axis-title">
              Abertura (µm) — Escala Log₁₀
            </text>
          </svg>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Malla</th>
                <th>Abertura (µm)</th>
                <th>Base % Pas.</th>
                <th>Escenario % Pas.</th>
                <th>Escenario % Ret.</th>
                <th>Sᵢᴱ (t/kWh)</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(size, idx) in scenarioResult.feedPsd.sizes" :key="size + '-' + idx">
                <td class="num-bold">{{ getMeshLabel(idx) }}</td>
                <td>{{ size }}</td>
                <td class="meas-cell">{{ calibratedBaseResult.productPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td class="prod-cell">{{ scenarioResult.productPsd.cumulativePassing[idx].toFixed(2) }}%</td>
                <td>{{ (scenarioResult.productRetained[idx] * 100).toFixed(2) }}%</td>
                <td class="sel-cell">{{ scenarioResult.selectionFunction[idx].toFixed(3) }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed } from 'vue'
import {
  TYLER_20_MESHES,
  TYLER_SIEVES_MICRONS,
  BASE_CASE_FEED_PASSING,
  BASE_CASE_DISCH_PASSING,
  ParticleDistribution,
  BallMillModel,
  calibrateBallMillParams
} from '../utils/ballMillEngine'

const activeStep = ref(1)
const dimUnit = ref('ft')
const feedMode = ref('manual')
const statusMsg = ref('')
const warnMsg = ref('')

const toFt = (m) => Number(((Number(m) || 0) / 0.3048).toFixed(2))
const toM = (ft) => Number(((Number(ft) || 0) * 0.3048).toFixed(4))

// ETAPA 1: DATOS BASE (Caso Base de Moly-Cop 18.5' x 22' precargado)
const baseMill = reactive({
  diameter_m: 18.5 * 0.3048,
  length_m: 22 * 0.3048,
  criticalSpeedPercent: 72,
  ballFillingPercent: 38,
  ballTopSizeMm: 75,
  oreSpecificGravity: 2.8,
  ballsDensity: 7.75,
  liftAngleDeg: 35,
  lossesPercent: 10
})

const baseFeed = reactive({
  solidsTph: 1622.84,
  solidsPercent: 72,
  f80Microns: 4680,
  slopeM: 0.90
})

const measuredProduct = reactive({
  p80Microns: 1273,
  slopeM: 0.85
})

const manualRows = ref(
  TYLER_20_MESHES.map((m, idx) => ({
    mesh: m.mesh,
    size: m.size,
    feedPassing: BASE_CASE_FEED_PASSING[idx],
    prodPassing: BASE_CASE_DISCH_PASSING[idx]
  }))
)

// ETAPA 2 y 3: PARÁMETROS CALIBRADOS Y VERIFICACIÓN
const isCalibrated = ref(false)
const fittedParams = reactive({
  alpha0: 0.014847,
  alpha1: 0.5697,
  alpha2: 2.5,
  Dcrit: 6459,
  beta0: 0.20,
  beta1: 0.25,
  beta2: 4.0
})
const calibratedBaseResult = ref(null)

// ETAPA 4: ESCENARIO A SIMULAR
const scenarioMill = reactive({
  diameter_m: 18.5 * 0.3048,
  length_m: 22 * 0.3048,
  criticalSpeedPercent: 72,
  ballFillingPercent: 38,
  ballTopSizeMm: 77
})

const scenarioFeed = reactive({
  solidsTph: 1702.8,
  solidsPercent: 72,
  f80Microns: 3934,
  slopeM: 0.90,
  useExactBasePsd: false
})

const basePowerPreview = computed(() => {
  const mill = new BallMillModel({ ...baseMill })
  return mill.calculatePowerDraw(baseFeed.solidsPercent)
})

const baseFeedPsd = computed(() => {
  if (feedMode.value === 'manual') {
    const sorted = [...manualRows.value].sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0))
    const sizes = sorted.map(r => Math.max(1, Number(r.size) || 38))
    const passing = sorted.map(r => Math.max(0, Math.min(100, Number(r.feedPassing) || 0)))
    return new ParticleDistribution(sizes, passing)
  }
  return ParticleDistribution.fromP80(
    TYLER_SIEVES_MICRONS,
    Math.max(30, Number(baseFeed.f80Microns) || 1500),
    Math.max(0.25, Number(baseFeed.slopeM) || 0.90)
  )
})

const measuredProdPsd = computed(() => {
  if (feedMode.value === 'manual') {
    const sorted = [...manualRows.value].sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0))
    const sizes = sorted.map(r => Math.max(1, Number(r.size) || 38))
    const passing = sorted.map(r => Math.max(0, Math.min(100, Number(r.prodPassing) || 0)))
    return new ParticleDistribution(sizes, passing)
  }
  return ParticleDistribution.fromP80(
    TYLER_SIEVES_MICRONS,
    Math.max(20, Number(measuredProduct.p80Microns) || 150),
    Math.max(0.25, Number(measuredProduct.slopeM) || 0.90)
  )
})

function addSieveRow() {
  const last = manualRows.value[manualRows.value.length - 1]
  const nextSize = last ? Math.max(5, Math.round((Number(last.size) || 38) / 1.414)) : 25
  manualRows.value.push({
    mesh: `${nextSize}µm`,
    size: nextSize,
    feedPassing: last ? Math.max(0, Number((last.feedPassing * 0.75).toFixed(1))) : 5,
    prodPassing: last ? Math.max(0, Number((last.prodPassing * 0.75).toFixed(1))) : 10
  })
  invalidateCalibration()
}

function removeSieveRow(idx) {
  if (manualRows.value.length <= 3) return
  manualRows.value.splice(idx, 1)
  invalidateCalibration()
}

function sortSieveRows() {
  manualRows.value.sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0))
  invalidateCalibration()
}

function getMeshLabel(idx) {
  if (feedMode.value === 'manual') {
    const sorted = [...manualRows.value].sort((a, b) => (Number(b.size) || 0) - (Number(a.size) || 0))
    return sorted[idx]?.mesh || `${sorted[idx]?.size || ''}µm`
  }
  return TYLER_20_MESHES[idx]?.mesh || '-'
}

function invalidateCalibration() {
  isCalibrated.value = false
  calibratedBaseResult.value = null
  warnMsg.value = ''
}

function goToStep(step) {
  if ((step === 3 || step === 4) && !isCalibrated.value) {
    warnMsg.value = 'Primero debes calibrar el modelo en la Etapa 2 antes de verificar o simular escenarios.'
    activeStep.value = 2
    return
  }
  warnMsg.value = ''
  activeStep.value = step
}

function applyPreset(preset) {
  if (preset === 'base_excel') {
    dimUnit.value = 'ft'
    Object.assign(baseMill, {
      diameter_m: 18.5 * 0.3048,
      length_m: 22 * 0.3048,
      criticalSpeedPercent: 72,
      ballFillingPercent: 38,
      ballTopSizeMm: 75,
      oreSpecificGravity: 2.8,
      ballsDensity: 7.75,
      liftAngleDeg: 35,
      lossesPercent: 10
    })
    Object.assign(baseFeed, { solidsTph: 1622.84, solidsPercent: 72, f80Microns: 4680, slopeM: 0.90 })
    manualRows.value = TYLER_20_MESHES.map((m, idx) => ({
      mesh: m.mesh,
      size: m.size,
      feedPassing: BASE_CASE_FEED_PASSING[idx],
      prodPassing: BASE_CASE_DISCH_PASSING[idx]
    }))
    feedMode.value = 'manual'
  } else if (preset === 'primary') {
    dimUnit.value = 'ft'
    Object.assign(baseMill, { diameter_m: 14 * 0.3048, length_m: 20 * 0.3048, criticalSpeedPercent: 72, ballFillingPercent: 38, ballTopSizeMm: 65, oreSpecificGravity: 2.85, ballsDensity: 7.75, liftAngleDeg: 35, lossesPercent: 10 })
    Object.assign(baseFeed, { solidsTph: 650, solidsPercent: 72, f80Microns: 2200, slopeM: 0.95 })
    Object.assign(measuredProduct, { p80Microns: 210, slopeM: 1.0 })
    feedMode.value = 'rosin'
  } else if (preset === 'secondary') {
    dimUnit.value = 'ft'
    Object.assign(baseMill, { diameter_m: 10 * 0.3048, length_m: 16 * 0.3048, criticalSpeedPercent: 74, ballFillingPercent: 36, ballTopSizeMm: 40, oreSpecificGravity: 2.85, ballsDensity: 7.75, liftAngleDeg: 35, lossesPercent: 10 })
    Object.assign(baseFeed, { solidsTph: 320, solidsPercent: 70, f80Microns: 650, slopeM: 1.05 })
    Object.assign(measuredProduct, { p80Microns: 105, slopeM: 1.05 })
    feedMode.value = 'rosin'
  }
  invalidateCalibration()
  statusMsg.value = 'Datos base cargados. Continúa a la Etapa 2 para calibrar.'
}

function runCalibration() {
  warnMsg.value = ''
  const res = calibrateBallMillParams({
    feedPsd: baseFeedPsd.value,
    measuredProdPsd: measuredProdPsd.value,
    millParams: { ...baseMill, ...fittedParams },
    solidsTph: baseFeed.solidsTph,
    solidsPercent: baseFeed.solidsPercent
  })
  fittedParams.alpha0 = res.alpha0
  fittedParams.alpha1 = res.alpha1
  fittedParams.Dcrit = res.Dcrit
  calibratedBaseResult.value = res.simulation
  isCalibrated.value = true
  statusMsg.value = `Calibración completada (α₀=${res.alpha0}, α₁=${res.alpha1}, Dcrit=${res.Dcrit} µm, Obj=${res.objectiveFunction}).`
}

function recomputeBaseWithParams() {
  const mill = new BallMillModel({ ...baseMill, ...fittedParams })
  calibratedBaseResult.value = mill.simulate(baseFeedPsd.value, baseFeed.solidsTph, baseFeed.solidsPercent)
  isCalibrated.value = true
}

const verificationStatus = computed(() => {
  if (!calibratedBaseResult.value) {
    return { ok: false, p80ErrorMicrons: 0, p80ErrorPct: 0, rmsePct: 0, objectiveFunction: 0 }
  }
  const measP80 = measuredProdPsd.value.getPercentile(80)
  const predP80 = calibratedBaseResult.value.p80
  const errAbs = Math.abs(predP80 - measP80)
  const errPct = measP80 > 0 ? (errAbs / measP80) * 100 : 0

  const measArr = measuredProdPsd.value.cumulativePassing
  const predArr = calibratedBaseResult.value.productPsd.cumulativePassing
  let sse = 0
  for (let i = 0; i < measArr.length; i++) {
    const d = predArr[i] - measArr[i]
    sse += d * d
  }
  const rmse = Math.sqrt(sse / Math.max(1, measArr.length))

  return {
    ok: errPct <= 5.0 && rmse <= 2.5,
    p80ErrorMicrons: Math.round(errAbs),
    p80ErrorPct: errPct.toFixed(2),
    rmsePct: rmse.toFixed(2),
    objectiveFunction: sse.toFixed(4)
  }
})

function resetScenarioToBase() {
  Object.assign(scenarioMill, {
    diameter_m: baseMill.diameter_m,
    length_m: baseMill.length_m,
    criticalSpeedPercent: baseMill.criticalSpeedPercent,
    ballFillingPercent: baseMill.ballFillingPercent,
    ballTopSizeMm: baseMill.ballTopSizeMm
  })
  Object.assign(scenarioFeed, {
    solidsTph: baseFeed.solidsTph,
    solidsPercent: baseFeed.solidsPercent,
    f80Microns: Math.round(baseFeedPsd.value.getPercentile(80)),
    slopeM: baseFeed.slopeM,
    useExactBasePsd: feedMode.value === 'manual'
  })
}

function enterSimulationStep() {
  resetScenarioToBase()
  activeStep.value = 4
}

const scenarioResult = computed(() => {
  if (!isCalibrated.value) return null
  const feedPsd = scenarioFeed.useExactBasePsd
    ? baseFeedPsd.value
    : ParticleDistribution.fromP80(
        TYLER_SIEVES_MICRONS,
        Math.max(30, Number(scenarioFeed.f80Microns) || 1500),
        Math.max(0.25, Number(scenarioFeed.slopeM) || 0.90)
      )
  const mill = new BallMillModel({
    ...baseMill,
    ...scenarioMill,
    ...fittedParams,
    origDiameter_m: baseMill.diameter_m,
    origCriticalSpeedPercent: baseMill.criticalSpeedPercent,
    origBallFillingPercent: baseMill.ballFillingPercent,
    origBallTopSizeMm: baseMill.ballTopSizeMm
  })
  return mill.simulate(feedPsd, scenarioFeed.solidsTph, scenarioFeed.solidsPercent)
})

function formatDelta(val, unit) {
  const sign = val > 0 ? '+' : ''
  return `${sign}${val} ${unit}`
}

// Gráfico SVG Log-Lineal dinámico según rango de mallas
const chartW = 640
const chartH = 245
const chartPad = { top: 14, right: 20, bottom: 34, left: 44 }
const minSizeChart = computed(() => {
  const sizes = baseFeedPsd.value.sizes
  return Math.max(1, Math.min(...sizes, 38))
})
const maxSizeChart = computed(() => {
  const sizes = baseFeedPsd.value.sizes
  return Math.max(...sizes, 25400)
})
const logTicks = computed(() => {
  const standard = [10, 25, 38, 75, 150, 300, 600, 1180, 2360, 4750, 9500, 25400]
  return standard.filter(t => t >= minSizeChart.value && t <= maxSizeChart.value)
})

function xForSize(size) {
  const minLog = Math.log10(minSizeChart.value)
  const maxLog = Math.log10(maxSizeChart.value)
  const usableW = chartW - chartPad.left - chartPad.right
  const ratio = (Math.log10(Math.max(minSizeChart.value, size)) - minLog) / Math.max(0.1, maxLog - minLog)
  return chartPad.left + ratio * usableW
}

function yForPct(pct) {
  const usableH = chartH - chartPad.top - chartPad.bottom
  return chartPad.top + ((100 - pct) / 100) * usableH
}

function toPolyline(sizes, passing) {
  return sizes.map((s, idx) => `${xForSize(s).toFixed(1)},${yForPct(passing[idx]).toFixed(1)}`).join(' ')
}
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
  font-size: 1.2rem;
  color: #0f172a;
}

.subtitle {
  margin: 0;
  font-size: 0.84rem;
  color: #64748b;
}

.stepper-tabs {
  display: flex;
  align-items: center;
  gap: 6px;
  flex-wrap: wrap;
}

.step-btn {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 8px 13px;
  border-radius: 10px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  font-weight: 600;
  font-size: 0.84rem;
  cursor: pointer;
  transition: all 0.18s ease;
}

.step-btn.active {
  background: #0f172a;
  color: #ffffff;
  border-color: #0f172a;
}

.step-btn.locked {
  opacity: 0.55;
}

.step-num {
  background: rgba(180, 83, 9, 0.16);
  color: #b45309;
  font-size: 0.74rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
}

.step-btn.active .step-num {
  background: #b45309;
  color: #ffffff;
}

.step-btn.completed:not(.active) .step-num {
  background: #dcfce7;
  color: #15803d;
}

.step-sep {
  color: #94a3b8;
  font-weight: 700;
}

.alert-banner {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 14px;
  border-radius: 10px;
  margin-bottom: 14px;
  font-size: 0.88rem;
  font-weight: 600;
}

.alert-banner.success {
  background: #f0fdf4;
  border: 1px solid #86efac;
  color: #166534;
}

.alert-banner.warn {
  background: #fffbeb;
  border: 1px solid #fcd34d;
  color: #92400e;
}

.close-alert {
  background: none;
  border: none;
  cursor: pointer;
  font-size: 1rem;
  color: inherit;
}

.step-panel {
  max-width: 1200px;
}

.two-col-layout {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.pane-grid {
  display: grid;
  grid-template-columns: minmax(340px, 430px) 1fr;
  gap: 18px;
  align-items: start;
}

.card {
  background: #ffffff;
  border: 1px solid #e2e8f0;
  border-radius: 14px;
  padding: 20px;
  box-shadow: 0 4px 16px -8px rgba(15, 23, 42, 0.06);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 16px;
}

.card h3 {
  margin: 0 0 3px 0;
  font-size: 1.08rem;
  color: #0f172a;
}

.header-note {
  font-size: 0.8rem;
  color: #64748b;
}

.preset-group {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.btn-preset {
  padding: 5px 10px;
  font-size: 0.76rem;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
  color: #334155;
  cursor: pointer;
}

.btn-preset-accent {
  background: #fff7ed;
  border-color: #fed7aa;
  color: #b45309;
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
  margin: 4px 0 10px;
}

.fields-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.split-inputs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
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
  max-height: 290px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
}

.mini-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.79rem;
}

.mini-table th,
.mini-table td {
  padding: 4px 6px;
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
  width: 68px;
  padding: 3px 6px;
  border: 1px solid #cbd5e1;
  border-radius: 5px;
  text-align: right;
}

.cell-input.cell-mesh {
  width: 58px;
  text-align: center;
  font-weight: 600;
}

.action-cell {
  text-align: center;
}

.btn-icon-del {
  background: transparent;
  border: none;
  cursor: pointer;
  font-size: 0.9rem;
  padding: 2px 5px;
  border-radius: 4px;
}

.btn-icon-del:hover:not(:disabled) {
  background: #fee2e2;
}

.btn-icon-del:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}

.sieve-table-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  flex-wrap: wrap;
}

.btn-add-sieve,
.btn-sort-sieves {
  padding: 5px 10px;
  font-size: 0.76rem;
  font-weight: 600;
  border-radius: 6px;
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #1e293b;
  cursor: pointer;
}

.btn-add-sieve:hover,
.btn-sort-sieves:hover {
  border-color: #b45309;
  color: #b45309;
}

.sieve-count-badge {
  margin-left: auto;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}

.summary-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 12px;
  padding: 9px 12px;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 8px;
  font-size: 0.8rem;
  color: #334155;
}

.calib-summary-box {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 0.85rem;
  color: #334155;
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 16px;
}

.calib-action-row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.hint-inline {
  font-size: 0.82rem;
  color: #64748b;
}

.param-panel {
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
  padding: 14px;
}

.verify-badge {
  padding: 5px 12px;
  border-radius: 999px;
  font-size: 0.8rem;
  font-weight: 700;
}

.verify-badge.ok {
  background: #dcfce7;
  color: #15803d;
  border: 1px solid #86efac;
}

.verify-badge.warn {
  background: #fef3c7;
  color: #b45309;
  border: 1px solid #fcd34d;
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
  display: block;
  font-size: 1.08rem;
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

.kpi-delta {
  display: block;
  font-size: 0.72rem;
  font-weight: 600;
  color: #64748b;
  margin-top: 2px;
}

.kpi-delta.good { color: #15803d; }
.kpi-delta.bad { color: #b91c1c; }

.checkbox-row {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 12px;
  font-size: 0.82rem;
  color: #334155;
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

.leg-dot.feed { background: #94a3b8; }
.leg-dot.measured { background: #0284c7; }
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
  max-height: 270px;
  overflow-y: auto;
  border: 1px solid #e2e8f0;
  border-radius: 10px;
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.81rem;
}

.data-table th,
.data-table td {
  padding: 6px 9px;
  border-bottom: 1px solid #f1f5f9;
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.data-table th {
  background: #f8fafc;
  position: sticky;
  top: 0;
  font-weight: 700;
  color: #475569;
}

.data-table th:first-child,
.data-table td:first-child {
  text-align: left;
}

.num-bold { font-weight: 700; color: #0f172a; }
.meas-cell { font-weight: 700; color: #0284c7; }
.prod-cell { font-weight: 700; color: #b45309; }
.sel-cell { color: #1d4ed8; font-weight: 600; }

.scaling-summary {
  margin-top: 12px;
  padding: 9px 12px;
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 0.8rem;
  color: #9a3412;
}

.step-footer {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 18px;
  padding-top: 14px;
  border-top: 1px solid #e2e8f0;
}

.step-footer.between {
  justify-content: space-between;
}

.btn-primary,
.btn-secondary {
  padding: 9px 16px;
  border-radius: 8px;
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
}

.btn-primary {
  background: #0f172a;
  color: #ffffff;
  border: none;
}

.btn-primary:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.btn-secondary {
  background: #ffffff;
  color: #334155;
  border: 1px solid #cbd5e1;
}

@media (max-width: 1024px) {
  .two-col-layout,
  .pane-grid {
    grid-template-columns: 1fr;
  }
  .kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>

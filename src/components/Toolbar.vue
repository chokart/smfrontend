<template>
  <div class="toolbar">
    <button @click="$emit('add-node')">{{ addNodeLabel }}</button>
    <button v-if="showAddWater" @click="$emit('add-water-node')" class="water-button" title="Añadir fuente de agua limpia para dilución">💧 Añadir Agua</button>
    <button @click="$emit('add-text-node')" class="text-button" title="Añadir texto o etiqueta libre al diagrama">📝 Añadir Texto</button>
    <button v-if="showConfig" @click="$emit('open-config')">Configurar Elementos</button>
    <button @click="$emit('open-diagrams')" class="diagrams-button">📁 Guardar / Cargar</button>
    <button @click="$emit('export')" class="export-button">Reconciliar</button>
    <button 
      @click="$emit('toggle-reconciled-only')" 
      :class="['reconciled-toggle-btn', { active: showOnlyReconciled }]"
      title="Mostrar únicamente los valores reconciliados en las tarjetas del diagrama"
    >
      {{ showOnlyReconciled ? '✓ Solo Reconciliados' : '👁️ Solo Reconciliados' }}
    </button>
    <div class="card-font-control" title="Ampliar o reducir el tamaño del texto de todas las tarjetas">
      <button
        type="button"
        class="font-step-btn"
        :disabled="cardFontScale <= 0.7"
        title="Reducir texto de todas las tarjetas"
        @click="$emit('decrease-card-font')"
      >
        A-
      </button>
      <span
        class="font-scale-value"
        title="Clic para restaurar tamaño (100%)"
        @click="$emit('reset-card-font')"
      >
        {{ Math.round(cardFontScale * 100) }}%
      </span>
      <button
        type="button"
        class="font-step-btn"
        :disabled="cardFontScale >= 1.8"
        title="Ampliar texto de todas las tarjetas"
        @click="$emit('increase-card-font')"
      >
        A+
      </button>
    </div>
    <button @click="$emit('verify-equations')" class="verify-button">Verificar Ecuaciones</button>
    <button @click="$emit('open-excel')" class="excel-button" title="Copiar y pegar propiedades de flujos desde Excel">📊 Copiar / Pegar Excel</button>
    <button 
      @click="$emit('toggle-print-area')" 
      :class="['a4-toggle-btn', { active: printAreaActive }]" 
      title="Seleccionar zona A4 (Horizontal / Vertical) e imprimir en PDF"
    >
      {{ printAreaActive ? '✓ Exportar PDF' : '📄 Exportar PDF' }}
    </button>
    <button @click="$emit('reset-circuit')" class="reset-button" title="Reiniciar circuito actual a valores por defecto">↺ Reiniciar</button>
  </div>
</template>

<script setup>
const emit = defineEmits([
  'add-node', 
  'add-water-node',
  'add-text-node',
  'export', 
  'open-config', 
  'save-diagram', 
  'load-diagram', 
  'open-diagrams', 
  'view-report', 
  'verify-equations',
  'open-excel',
  'reset-circuit',
  'toggle-reconciled-only',
  'decrease-card-font',
  'increase-card-font',
  'reset-card-font',
  'open-pdf-export',
  'toggle-print-area'
]);

const props = defineProps({
  reportAvailable: { type: Boolean, default: false },
  showConfig: { type: Boolean, default: true },
  showAddWater: { type: Boolean, default: false },
  addNodeLabel: { type: String, default: 'Añadir Celda' },
  showOnlyReconciled: { type: Boolean, default: false },
  cardFontScale: { type: Number, default: 1 },
  printAreaActive: { type: Boolean, default: false }
});
</script>

<style scoped>
.toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
}

.toolbar button {
  padding: 8px 14px;
  border: 1px solid #cbd5e1;
  background-color: #ffffff;
  color: #334155;
  border-radius: 6px;
  cursor: pointer;
  font-weight: 500;
  font-size: 0.875rem;
  transition: all 0.2s;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.toolbar button:hover {
  background-color: #f1f5f9;
  border-color: #94a3b8;
}

.diagrams-button {
  background-color: #f8fafc !important;
  color: #1e293b !important;
  font-weight: 600 !important;
  border-color: #94a3b8 !important;
}
.diagrams-button:hover {
  background-color: #e2e8f0 !important;
}

.water-button {
  background-color: #f0f9ff !important;
  color: #0284c7 !important;
  border-color: #7dd3fc !important;
  font-weight: 600 !important;
}
.water-button:hover {
  background-color: #e0f2fe !important;
  border-color: #38bdf8 !important;
}

.export-button {
  background-color: #2563eb !important;
  color: white !important;
  border-color: #1d4ed8 !important;
  font-weight: 600 !important;
}
.export-button:hover {
  background-color: #1d4ed8 !important;
}

.verify-button {
  background-color: #f0fdf4 !important;
  color: #166534 !important;
  border-color: #86efac !important;
}
.verify-button:hover {
  background-color: #dcfce7 !important;
}

.excel-button {
  background-color: #f0fdf4 !important;
  color: #15803d !important;
  border-color: #86efac !important;
  font-weight: 600 !important;
}
.excel-button:hover {
  background-color: #dcfce7 !important;
  border-color: #4ade80 !important;
}

.reset-button {
  background-color: #fff1f2 !important;
  color: #be123c !important;
  border-color: #fecdd3 !important;
  margin-left: 6px;
}
.reset-button:hover {
  background-color: #ffe4e6 !important;
  border-color: #fda4af !important;
}

.reconciled-toggle-btn {
  background-color: #f8fafc !important;
  color: #334155 !important;
  border-color: #cbd5e1 !important;
}
.reconciled-toggle-btn:hover {
  background-color: #f1f5f9 !important;
}
.reconciled-toggle-btn.active {
  background-color: #dcfce7 !important;
  color: #15803d !important;
  border-color: #4ade80 !important;
  font-weight: 700 !important;
}

.pdf-button {
  background-color: #fff7ed !important;
  color: #b45309 !important;
  border-color: #fdba74 !important;
  font-weight: 600 !important;
}
.pdf-button:hover {
  background-color: #ffedd5 !important;
  border-color: #fb923c !important;
}

.a4-toggle-btn {
  background-color: #f8fafc !important;
  color: #334155 !important;
  border-color: #cbd5e1 !important;
}
.a4-toggle-btn:hover {
  background-color: #f1f5f9 !important;
}
.a4-toggle-btn.active {
  background-color: #fef3c7 !important;
  color: #b45309 !important;
  border-color: #f59e0b !important;
  font-weight: 700 !important;
}

.card-font-control {
  display: inline-flex;
  align-items: center;
  border: 1px solid #cbd5e1;
  border-radius: 6px;
  background-color: #ffffff;
  overflow: hidden;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
}

.font-step-btn {
  border: none !important;
  border-radius: 0 !important;
  box-shadow: none !important;
  padding: 8px 10px !important;
  font-weight: 700 !important;
  font-size: 0.82rem !important;
  background-color: #f8fafc !important;
  color: #1e293b !important;
}

.font-step-btn:hover:not(:disabled) {
  background-color: #e2e8f0 !important;
}

.font-step-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed !important;
}

.font-scale-value {
  padding: 0 8px;
  font-size: 0.8rem;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
  user-select: none;
  min-width: 42px;
  text-align: center;
  border-left: 1px solid #e2e8f0;
  border-right: 1px solid #e2e8f0;
  line-height: 32px;
}

.font-scale-value:hover {
  background-color: #f1f5f9;
}
</style>

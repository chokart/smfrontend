<template>
  <div class="app-layout">
    <!-- BARRA LATERAL (SIDEBAR ÚNICO) -->
    <aside class="sidebar">
      <div class="sidebar-header" @click="switchModule('home')" style="cursor: pointer;" title="Ir al Inicio">
        <img src="@/assets/logo.png" alt="SuiteMinerals" class="sidebar-logo" />
        <h3>SUITE MINERALS</h3>
      </div>
      <nav class="sidebar-nav">
        <button 
          :class="{ active: activeModule === 'home' }" 
          @click="switchModule('home')"
        >
          <span class="icon">🏠</span> Inicio
        </button>
        <button 
          :class="{ active: activeModule === 'metallurgical' }" 
          @click="switchModule('metallurgical')"
        >
          <span class="icon icon-percent"><FlotationCellIcon /></span> Balance de Leyes
        </button>
        <button 
          :class="{ active: activeModule === 'water' }" 
          @click="switchModule('water')"
        >
          <span class="icon">💧</span> Balance de Agua
        </button>
        <button 
          :class="{ active: activeModule === 'pulp' }" 
          @click="switchModule('pulp')"
        >
          <span class="icon">🧪</span> Cálculo de Pulpa
        </button>
        <button 
          :class="{ active: activeModule === 'cyclone' }" 
          @click="switchModule('cyclone')"
        >
          <span class="icon">🌪️</span> Hidrociclones
        </button>
        <button 
          :class="{ active: activeModule === 'ball_mill' }" 
          @click="switchModule('ball_mill')"
        >
          <span class="icon">⚙️</span> Molino de Bolas
        </button>
      </nav>
      <div class="sidebar-footer">
        <p>Desarrollado por:</p>
        <a href="https://suitechpe.com" target="_blank" rel="noopener noreferrer">
          SUITECH PERU
        </a>
      </div>
    </aside>

    <!-- CONTENIDO PRINCIPAL -->
    <div class="content-wrapper" :class="`module-${activeModule}`">
      <LoadingSpinner v-if="isLoading" />
      
      <!-- CABECERA SUPERIOR (TOOLBAR) -->
      <div class="app-header" v-if="activeModule === 'metallurgical' || activeModule === 'water'">
        <Toolbar 
          @add-node="addNewNode" 
          @add-water-node="addNewWaterNode"
          @add-text-node="addNewTextNode"
          @export="reconcile" 
          @open-config="isConfigPanelVisible = true" 
          @save-diagram="handleSaveDiagram"
          @load-diagram="handleLoadDiagram"
          @open-diagrams="isDiagramsModalVisible = true"
          @view-report="isReportModalVisible = true"
          @verify-equations="handleVerifyEquations"
          @open-excel="isExcelModalVisible = true"
          @open-pdf-export="isPdfModalVisible = true"
          @toggle-print-area="printAreaActive = !printAreaActive"
          @reset-circuit="handleResetDiagram"
          @toggle-reconciled-only="showOnlyReconciled = !showOnlyReconciled"
          @decrease-card-font="adjustCardFontScale(-0.1)"
          @increase-card-font="adjustCardFontScale(0.1)"
          @reset-card-font="resetCardFontScale"
          :reportAvailable="!!reconciliationReport"
          :showConfig="activeModule === 'metallurgical'"
          :showAddWater="activeModule === 'water'"
          :addNodeLabel="activeModule === 'water' ? 'Añadir Cajón' : 'Añadir Celda'"
          :show-only-reconciled="showOnlyReconciled"
          :card-font-scale="cardFontScale"
          :print-area-active="printAreaActive"
        />
      </div>
      
      <!-- PANELES DE PROPIEDADES DINÁMICOS -->
      <PropertiesPanel 
        v-if="activeModule === 'metallurgical'"
        :modelValue="selectedElement" 
        @update:modelValue="handlePropertiesUpdate"
        @delete="handleDeleteSelected"
        @apply-ge-to-all="handleApplyGeToAll"
      />
      <WaterPropertiesPanel 
        v-if="activeModule === 'water'"
        :modelValue="selectedElement" 
        @update:modelValue="handlePropertiesUpdate"
        @delete="handleDeleteSelected"
      />
      
      <div class="main-content">
        <!-- VISTA INICIO -->
        <div v-show="activeModule === 'home'" class="page-scroll-container">
          <HomeView @open-tool="switchModule" />
        </div>

        <PulpCalculator v-if="activeModule === 'pulp'" />
        <HydrocycloneModule v-else-if="activeModule === 'cyclone'" />
        <BallMillModule v-else-if="activeModule === 'ball_mill'" />
        <div v-show="activeModule === 'metallurgical' || activeModule === 'water'" style="width: 100%; height: 100%;">
          <MetallurgicalDiagram 
            ref="diagramRef"
            :key="`${activeModule}-${diagramKey}`"
            :nodes="initialNodes" 
            :edges="initialEdges"
            :active-module="activeModule"
            :element-names="elementNames"
            :show-only-reconciled="showOnlyReconciled"
            :card-font-scale="cardFontScale"
            :print-area-active="printAreaActive"
            :print-area-orientation="printAreaOrientation"
            @update:print-area-orientation="printAreaOrientation = $event"
            @close-print-area="printAreaActive = false"
            @export-print-area-pdf="handleDirectPrintAreaPdf"
            @connect="onConnect"
            @element-click="handleSelection"
            @change="scheduleSave"
          />
        </div>
      </div>
      
      <div v-if="activeModule === 'metallurgical' || activeModule === 'water'" class="summary-footer" :class="{ 'is-expanded': isSummaryExpanded }">
        <button @click="toggleSummaryExpansion" class="summary-toggle-button">
          {{ isSummaryExpanded ? '▼ Contraer' : '▲ Expandir' }}
        </button>
        
        <!-- TABLAS DE RESUMEN POR NODO -->
        <template v-if="activeModule === 'metallurgical'">
          <NodesSummaryTable
            :nodes="currentNodes"
            :flows="currentEdges"
            :element-names="elementNames"
            @copy-reconciled-to-initial="handleCopyReconciledToInitial"
          />
        </template>
        <template v-else>
          <NodesSummaryTable
            :nodes="currentNodes"
            :flows="currentEdges"
            :element-names="[]"
            @copy-reconciled-to-initial="handleCopyReconciledToInitial"
          />
        </template>
      </div>

      <ReporteModal 
        :visible="isReportModalVisible" 
        :report="reconciliationReport" 
        @close="isReportModalVisible = false"
      />
      <EquationsModal
        :visible="isEquationsModalVisible"
        :equations="equationsList"
        @close="isEquationsModalVisible = false"
      />
      <DiagramsModal
        v-if="isDiagramsModalVisible"
        :current-module="activeModule"
        :current-nodes-count="currentNodes ? currentNodes.length : 0"
        :current-edges-count="currentEdges ? currentEdges.length : 0"
        :current-diagram-data="getDiagramExportData()"
        @close="isDiagramsModalVisible = false"
        @load-diagram-data="handleLoadDiagramFromModal"
        @export-json="handleSaveDiagram"
        @import-json="handleJsonFileImport"
      />

      <!-- EXCEL FLOWS MODAL -->
      <ExcelFlowsModal
        :visible="isExcelModalVisible"
        :active-module="activeModule"
        :nodes="currentNodes"
        :flows="currentEdges"
        :element-names="elementNames"
        @close="isExcelModalVisible = false"
        @apply="handleApplyExcelData"
      />

      <!-- EXPORT PDF MODAL -->
      <ExportPdfModal
        ref="exportPdfModalRef"
        :visible="isPdfModalVisible"
        :active-module="activeModule"
        :nodes="currentNodes"
        :flows="currentEdges"
        :element-names="elementNames"
        :show-only-reconciled="showOnlyReconciled"
        :diagram-ref="diagramRef"
        :print-area-active="printAreaActive"
        :print-area-orientation="printAreaOrientation"
        @close="isPdfModalVisible = false"
      />

      <!-- ELEMENT CONFIG PANEL -->
      <ElementConfigPanel 
        v-if="isConfigPanelVisible && activeModule === 'metallurgical'" 
        :elements="elementNames" 
        @close="isConfigPanelVisible = false" 
        @save="handleSaveElements" 
      />
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, computed, onMounted, onBeforeUnmount } from 'vue'
import HomeView from './views/HomeView.vue'
import FlotationCellIcon from './components/FlotationCellIcon.vue'
import PulpCalculator from './components/PulpCalculator.vue'
import HydrocycloneModule from './components/HydrocycloneModule.vue'
import BallMillModule from './components/BallMillModule.vue'
import MetallurgicalDiagram from './components/MetallurgicalDiagram.vue'
import Toolbar from './components/Toolbar.vue'
import PropertiesPanel from './components/PropertiesPanel.vue'
import WaterPropertiesPanel from './components/WaterPropertiesPanel.vue'
import NodesSummaryTable from './components/NodesSummaryTable.vue'
import ElementConfigPanel from './components/ElementConfigPanel.vue'
import LoadingSpinner from './components/LoadingSpinner.vue'
import ReporteModal from './components/ReporteModal.vue'
import EquationsModal from './components/EquationsModal.vue'
import DiagramsModal from './components/DiagramsModal.vue'
import ExcelFlowsModal from './components/ExcelFlowsModal.vue'
import ExportPdfModal from './components/ExportPdfModal.vue'
import api from './services/api'

// Claves para persistencia de sesión en localStorage
const STORAGE_KEY_ACTIVE_MODULE = 'suiteminerals_active_module';
const STORAGE_KEY_METALLURGICAL = 'suiteminerals_state_metallurgical';
const STORAGE_KEY_WATER = 'suiteminerals_state_water';

// Recuperar módulo desde URL (?tool=...) o desde localStorage
const VALID_MODULES = ['home', 'metallurgical', 'water', 'pulp', 'cyclone', 'ball_mill'];
const urlParams = new URLSearchParams(window.location.search);
const urlTool = urlParams.get('tool');
const savedActiveModule = localStorage.getItem(STORAGE_KEY_ACTIVE_MODULE);
const initialActiveModule = (urlTool && VALID_MODULES.includes(urlTool))
  ? urlTool
  : (savedActiveModule && VALID_MODULES.includes(savedActiveModule) ? savedActiveModule : 'home');

const MODULE_SEO = {
  home: {
    title: 'SuiteMinerals | Plataforma de Balance Metalúrgico, Agua, Pulpa e Hidrociclones',
    description: 'Plataforma de herramientas para optimizar el procesamiento de minerales: balance metalúrgico de leyes, balance de agua, cálculo de pulpa y simulación de hidrociclones.',
    path: '/'
  },
  metallurgical: {
    title: 'Balance Metalúrgico de Leyes | SuiteMinerals',
    description: 'Reconciliación de balances metalúrgicos mediante mínimos cuadrados ponderados en diagramas de flujo interactivos con exportación a PDF.',
    path: '/?tool=metallurgical'
  },
  water: {
    title: 'Balance de Agua en Circuitos | SuiteMinerals',
    description: 'Balance hídrico global y por nodos en circuitos cerrados con cálculo de flujo de pulpa, porcentaje de sólidos, caudal y dilución.',
    path: '/?tool=water'
  },
  pulp: {
    title: 'Calculadora de Pulpa Mineral | SuiteMinerals',
    description: 'Calculadora instantánea de densidad de pulpa, porcentaje de sólidos en peso y volumen, flujos másicos y volumétricos.',
    path: '/?tool=pulp'
  },
  cyclone: {
    title: 'Hidrociclones — Reconciliación y Simulación | SuiteMinerals',
    description: 'Reconciliación de surveys granulométricos y calibración/simulación de baterías de hidrociclones con el modelo de Nageswararao.',
    path: '/?tool=cyclone'
  },
  ball_mill: {
    title: 'Molino de Bolas (Austin & JKSimMet) | SuiteMinerals',
    description: 'Simulación de molino de bolas con función de selección y fractura de Austin, mezcla perfecta continua, potencia Bond y escalamiento JKSimMet.',
    path: '/?tool=ball_mill'
  }
};

function updatePageSeo(module, updateUrl = false) {
  const seo = MODULE_SEO[module] || MODULE_SEO.home;
  document.title = seo.title;
  const metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute('content', seo.description);
  const canonical = document.querySelector('link[rel="canonical"]');
  if (canonical) canonical.setAttribute('href', `https://suiteminerals.com${seo.path}`);
  if (updateUrl && window.history?.replaceState) {
    window.history.replaceState(null, '', seo.path);
  }
}

updatePageSeo(initialActiveModule, false);

// --- ESTADO REACTIVO PRINCIPAL ---
const activeModule = ref(initialActiveModule) // 'home' | 'metallurgical' | 'water' | 'pulp' | 'cyclone'
let id = 5
const diagramKey = ref(0)
const elementNames = ref(['Cu'])
const isConfigPanelVisible = ref(false)
const isDiagramsModalVisible = ref(false)
const isExcelModalVisible = ref(false)
const isPdfModalVisible = ref(false)
const printAreaActive = ref(false)
const printAreaOrientation = ref('landscape')
const exportPdfModalRef = ref(null)
const isLoading = ref(false)

function handleDirectPrintAreaPdf() {
  isPdfModalVisible.value = true
}
const isReportModalVisible = ref(false)
const reconciliationReport = ref(null)
const isEquationsModalVisible = ref(false);
const equationsList = ref([]);
const isSummaryExpanded = ref(false);
const showOnlyReconciled = ref(false);

const STORAGE_KEY_CARD_FONT_SCALE = 'suiteminerals_card_font_scale';
const savedCardScale = Number(localStorage.getItem(STORAGE_KEY_CARD_FONT_SCALE));
const cardFontScale = ref(
  Number.isFinite(savedCardScale) && savedCardScale >= 0.7 && savedCardScale <= 1.8
    ? savedCardScale
    : 1
);

function adjustCardFontScale(delta) {
  const next = Math.round(Math.max(0.7, Math.min(1.8, cardFontScale.value + delta)) * 10) / 10;
  cardFontScale.value = next;
  localStorage.setItem(STORAGE_KEY_CARD_FONT_SCALE, String(next));
}

function resetCardFontScale() {
  cardFontScale.value = 1;
  localStorage.setItem(STORAGE_KEY_CARD_FONT_SCALE, '1');
}

const diagramRef = ref(null); // Ref to the MetallurgicalDiagram component

const initialNodes = ref([])
const initialEdges = ref([])
const selectedElement = ref(null)

// Reactive state for summary tables, syncing with diagram store if available
const currentNodes = computed(() => {
  if (diagramRef.value && diagramRef.value.nodes) return diagramRef.value.nodes;
  return initialNodes.value;
});

const currentEdges = computed(() => {
  if (diagramRef.value && diagramRef.value.edges) return diagramRef.value.edges;
  return initialEdges.value;
});

// Helper functions (updated to use computed)
const getNodes = () => currentNodes.value;
const getEdges = () => currentEdges.value;

const createDefaultElementData = (name) => ({
  name,
  ley: 1.0,
  ley_error: 0.1,
  ley_fixed: false,
  not_measured: false,
  corrected_data: null,
})

const createDefaultFlowData = () => {
  if (activeModule.value === 'water') {
    return {
      is_water_only: false,
      tonelaje_agua: 100.0,
      tonelaje_agua_error: 2.0,
      tonelaje_agua_fixed: false,
      tonelaje_solido: 30.0,
      tonelaje_solido_error: 1.0,
      tonelaje_solido_fixed: false,
      not_measured: false,
      porcentaje_solidos: 30.0,
      porcentaje_solidos_error: 0.5,
      porcentaje_solidos_fixed: false,
      gravedad_especifica: 2.7,
      corrected_data: null,
      tonelaje_pulpa: 100.0,
      tonelaje_pulpa_error: 1.0,
      tonelaje_pulpa_fixed: false
    }
  }
  return {
    tonelaje: 100.0,
    tonelaje_error: 1.0,
    tonelaje_fixed: false,
    not_measured: false,
    corrected_tonelaje: null,
    elementos: elementNames.value.map(name => createDefaultElementData(name)),
  }
}

// Funciones auxiliares para gestión robusta de IDs y nombres de nodos
function updateNextNodeId(nodesList) {
  let maxId = 0;
  if (nodesList && Array.isArray(nodesList)) {
    nodesList.forEach(n => {
      const num = parseInt(n.id, 10);
      if (!isNaN(num) && num > maxId) {
        maxId = num;
      }
    });
  }
  id = Math.max(maxId + 1, 5);
}

function getNextNodeId() {
  const current = getNodes() || [];
  let maxId = 0;
  current.forEach(n => {
    const num = parseInt(n.id, 10);
    if (!isNaN(num) && num > maxId) {
      maxId = num;
    }
  });
  const nextId = Math.max(maxId + 1, id);
  id = nextId + 1;
  return String(nextId);
}

function getNextNodeLabel(prefix) {
  const current = getNodes() || [];
  let maxNum = 0;
  current.forEach(n => {
    const label = n.data?.label || '';
    if (label.startsWith(prefix)) {
      const match = label.match(new RegExp(`^${prefix}\\s*(\\d+)`));
      if (match && match[1]) {
        const num = parseInt(match[1], 10);
        if (!isNaN(num) && num > maxNum) {
          maxNum = num;
        }
      }
    }
  });
  return `${prefix} ${maxNum + 1}`;
}

// --- AUTO-GUARDADO Y RESTAURACIÓN EN LOCALSTORAGE ---
function saveCurrentState() {
  try {
    const mod = activeModule.value;
    localStorage.setItem(STORAGE_KEY_ACTIVE_MODULE, mod);

    if (mod === 'metallurgical' || mod === 'water') {
      const nodes = getNodes();
      const edges = getEdges();

      if (nodes && Array.isArray(nodes) && nodes.length > 0) {
        const cleanNodes = nodes.map(n => ({
          id: n.id,
          type: n.type || 'process',
          data: JSON.parse(JSON.stringify(n.data || {})),
          position: {
            x: n.position?.x ?? 0,
            y: n.position?.y ?? 0
          },
          sourcePosition: n.sourcePosition || n.data?.sourcePosition || 'right',
          targetPosition: n.targetPosition || n.data?.targetPosition || 'left'
        }));

        const cleanEdges = edges.map(e => ({
          id: e.id,
          source: e.source,
          target: e.target,
          type: e.type || 'custom',
          animated: e.animated !== undefined ? e.animated : true,
          data: JSON.parse(JSON.stringify(e.data || {}))
        }));

        const stateToSave = {
          nodes: cleanNodes,
          edges: cleanEdges,
          elementNames: JSON.parse(JSON.stringify(elementNames.value || ['Cu'])),
          reconciliationReport: reconciliationReport.value ? JSON.parse(JSON.stringify(reconciliationReport.value)) : null,
          activeModule: mod,
          updatedAt: Date.now()
        };

        const key = mod === 'water' ? STORAGE_KEY_WATER : STORAGE_KEY_METALLURGICAL;
        localStorage.setItem(key, JSON.stringify(stateToSave));
      }
    }
  } catch (err) {
    console.warn('Error al auto-guardar estado en localStorage:', err);
  }
}

let saveTimeout = null;
function scheduleSave() {
  clearTimeout(saveTimeout);
  saveTimeout = setTimeout(() => {
    saveCurrentState();
  }, 200);
}

// Inicialización
function initDefaultDiagram() {
  if (activeModule.value === 'water') {
    initialNodes.value = [
      { id: '1', type: 'initial', data: { label: 'Alimento', node_type: 'initial', sourcePosition: 'right' }, position: { x: 50, y: 200 }, sourcePosition: 'right' },
      { id: '2', type: 'process', data: { label: 'Cajón 1', node_type: 'process', sourcePosition: 'right', targetPosition: 'left' }, position: { x: 400, y: 200 }, sourcePosition: 'right', targetPosition: 'left' },
      { id: '3', type: 'product', data: { label: 'Producto 1', node_type: 'product', targetPosition: 'left' }, position: { x: 800, y: 100 }, targetPosition: 'left' },
      { id: '4', type: 'product', data: { label: 'Producto 2', node_type: 'product', targetPosition: 'left' }, position: { x: 800, y: 300 }, targetPosition: 'left' },
    ]
    initialEdges.value = [
      { id: 'e1-2', source: '1', target: '2', type: 'custom', animated: true, data: createDefaultFlowData() },
      { id: 'e2-3', source: '2', target: '3', type: 'custom', animated: true, data: createDefaultFlowData() },
      { id: 'e2-4', source: '2', target: '4', type: 'custom', animated: true, data: createDefaultFlowData() },
    ]
  } else {
    // Default Metallurgical Diagram
    initialNodes.value = [
      { id: '1', type: 'initial', data: { label: 'Alimento', node_type: 'initial', sourcePosition: 'right' }, position: { x: 50, y: 200 }, sourcePosition: 'right' },
      { id: '2', type: 'concentrate', data: { label: 'Concentrado', node_type: 'concentrate', targetPosition: 'left' }, position: { x: 800, y: 100 }, targetPosition: 'left' },
      { id: '3', type: 'tailing', data: { label: 'Relave', node_type: 'tailing', targetPosition: 'left' }, position: { x: 800, y: 300 }, targetPosition: 'left' },
      { id: '4', type: 'process', data: { label: 'Celda 1', node_type: 'process', sourcePosition: 'right', targetPosition: 'left' }, position: { x: 400, y: 200 }, sourcePosition: 'right', targetPosition: 'left' },
    ]
    initialEdges.value = [
      { id: 'e1-4', source: '1', target: '4', type: 'custom', animated: true, data: createDefaultFlowData() },
      { id: 'e4-2', source: '4', target: '2', type: 'custom', animated: true, data: createDefaultFlowData() },
      { id: 'e4-3', source: '4', target: '3', type: 'custom', animated: true, data: createDefaultFlowData() },
    ]
  }
  updateNextNodeId(initialNodes.value);
}

function loadSavedOrInitialDiagram() {
  const mod = activeModule.value;
  if (mod === 'pulp') return;

  const key = mod === 'water' ? STORAGE_KEY_WATER : STORAGE_KEY_METALLURGICAL;
  const raw = localStorage.getItem(key);
  if (raw) {
    try {
      const savedData = JSON.parse(raw);
      if (savedData && Array.isArray(savedData.nodes) && savedData.nodes.length > 0) {
        const cleanNodes = JSON.parse(JSON.stringify(savedData.nodes));
        const cleanEdges = Array.isArray(savedData.edges) ? JSON.parse(JSON.stringify(savedData.edges)) : [];

        if (mod === 'water') {
          cleanEdges.forEach(edge => {
            if (edge.data) {
              if (edge.data.tonelaje_solido == null && edge.data.tonelaje_pulpa != null) {
                const cp = Number(edge.data.porcentaje_solidos || 30.0);
                edge.data.tonelaje_solido = Number(edge.data.tonelaje_pulpa) * (cp / 100);
              }
              if (edge.data.tonelaje_solido_error == null && edge.data.tonelaje_pulpa_error != null) {
                edge.data.tonelaje_solido_error = Number(edge.data.tonelaje_pulpa_error) * 0.3;
              }
              if (edge.data.tonelaje_solido_fixed === undefined && edge.data.tonelaje_pulpa_fixed !== undefined) {
                edge.data.tonelaje_solido_fixed = !!edge.data.tonelaje_pulpa_fixed;
              }
              if (edge.data.gravedad_especifica == null) {
                edge.data.gravedad_especifica = 2.7;
              }
            }
          });
        }

        if (savedData.elementNames && Array.isArray(savedData.elementNames) && savedData.elementNames.length > 0) {
          elementNames.value = savedData.elementNames;
        }

        if (savedData.reconciliationReport) {
          reconciliationReport.value = savedData.reconciliationReport;
        }

        initialNodes.value = cleanNodes;
        initialEdges.value = cleanEdges;
        updateNextNodeId(cleanNodes);
        return;
      }
    } catch (err) {
      console.warn('Error al restaurar diagrama desde localStorage:', err);
    }
  }

  // Si no hay datos guardados previamente, iniciar con circuito predeterminado
  initDefaultDiagram();
}

// Cargar estado inicial al abrir o refrescar la página
loadSavedOrInitialDiagram();

function switchModule(module) {
  if (activeModule.value === module) return;

  // Persistir inmediatamente el estado del módulo actual antes de cambiar
  saveCurrentState();

  diagramRef.value = null; // Limpiar referencia para evitar lecturas obsoletas
  activeModule.value = module;
  localStorage.setItem(STORAGE_KEY_ACTIVE_MODULE, module);
  updatePageSeo(module, true);

  selectedElement.value = null;
  reconciliationReport.value = null;

  if (module === 'metallurgical' || module === 'water') {
    clearDiagram();
    loadSavedOrInitialDiagram();
    diagramKey.value++;
    nextTick(() => {
      saveCurrentState();
      if (diagramRef.value?.fitView) {
        diagramRef.value.fitView();
      }
    });
  }
}

function handleResetDiagram() {
  const modLabel = activeModule.value === 'water' ? 'de Balance de Agua' : 'Metalúrgico de Leyes';
  if (confirm(`¿Deseas reiniciar el diagrama ${modLabel} a su configuración inicial por defecto? Se perderán las modificaciones no guardadas en el servidor.`)) {
    const key = activeModule.value === 'water' ? STORAGE_KEY_WATER : STORAGE_KEY_METALLURGICAL;
    try {
      localStorage.removeItem(key);
    } catch (_e) {
      // Ignorar errores de acceso al almacenamiento local
    }
    clearDiagram();
    initDefaultDiagram();
    diagramKey.value++;
    nextTick(() => {
      saveCurrentState();
    });
    alert('Diagrama reiniciado a los valores predeterminados.');
  }
}

// --- MANEJADORES DE EVENTOS DEL DIAGRAMA ---
function onConnect(connection) {
  const currentNodes = getNodes();
  const sourceNode = currentNodes.find(n => n.id === connection.source);
  const defaultData = createDefaultFlowData();

  if (activeModule.value === 'water' && sourceNode?.data?.node_type === 'water_source') {
    defaultData.is_water_only = true;
    defaultData.tonelaje_agua = 100.0;
    defaultData.tonelaje_agua_error = 2.0;
    defaultData.tonelaje_agua_fixed = false;
    defaultData.tonelaje_solido = 0.0;
    defaultData.porcentaje_solidos = 0.0;
  }

  const newEdge = {
    id: `e${connection.source}-${connection.target}-${Date.now()}`,
    ...connection,
    type: 'custom',
    animated: true,
    data: defaultData,
  }
  // Add edge via diagram ref if available
  if (diagramRef.value && diagramRef.value.addEdges) {
    diagramRef.value.addEdges([newEdge]);
  }
  initialEdges.value.push(newEdge);
  scheduleSave();
}

function addNewWaterNode() {
  const newId = getNextNodeId();
  const newLabel = getNextNodeLabel('Agua');
  const newNode = {
    id: newId,
    type: 'water_source',
    data: { 
      label: newLabel, 
      node_type: 'water_source', 
      sourcePosition: 'bottom', 
      targetPosition: 'top' 
    },
    position: { x: Math.random() * 250 + 150, y: Math.random() * 150 + 50 },
    sourcePosition: 'bottom',
    targetPosition: 'top'
  }
  if (diagramRef.value && diagramRef.value.addNode) {
    diagramRef.value.addNode(newNode);
  }
  const exists = initialNodes.value.some(n => n.id === newNode.id);
  if (!exists) {
    initialNodes.value.push(newNode);
  }
  scheduleSave();
}

function addNewNode() {
  const labelPrefix = activeModule.value === 'water' ? 'Cajón' : 'Celda';
  const newId = getNextNodeId();
  const newLabel = getNextNodeLabel(labelPrefix);
  const newNode = {
    id: newId,
    type: 'process',
    data: { 
      label: newLabel, 
      node_type: 'process', 
      sourcePosition: 'right', 
      targetPosition: 'left' 
    },
    position: { x: Math.random() * 300 + 250, y: Math.random() * 200 + 100 },
    sourcePosition: 'right',
    targetPosition: 'left'
  }
  if (diagramRef.value && diagramRef.value.addNode) {
    diagramRef.value.addNode(newNode);
  }
  const exists = initialNodes.value.some(n => n.id === newNode.id);
  if (!exists) {
    initialNodes.value.push(newNode);
  }
  scheduleSave();
}

function addNewTextNode() {
  const newId = getNextNodeId();
  const newNode = {
    id: newId,
    type: 'text',
    data: {
      label: 'Texto libre',
      node_type: 'text',
      fontSize: 16,
      fontWeight: '600',
      fontStyle: 'normal',
      textAlign: 'left',
      textColor: '#0f172a',
      hasBox: false
    },
    position: { x: Math.random() * 250 + 200, y: Math.random() * 150 + 80 }
  };
  if (diagramRef.value && diagramRef.value.addNode) {
    diagramRef.value.addNode(newNode);
  }
  const exists = initialNodes.value.some(n => n.id === newNode.id);
  if (!exists) {
    initialNodes.value.push(newNode);
  }
  nextTick(() => {
    const added = getNodes().find(n => n.id === newId);
    if (added) selectedElement.value = added;
  });
  scheduleSave();
}

function handleSelection(element) {
  selectedElement.value = element
}

function handleApplyGeToAll(newGe) {
  const geVal = Number(newGe) || 2.7;
  const currentEdges = getEdges();
  currentEdges.forEach(edge => {
    if (edge.data) {
      edge.data.gravedad_especifica = geVal;
    }
  });
  if (diagramRef.value && diagramRef.value.setEdges) {
    diagramRef.value.setEdges([...currentEdges]);
  }
  if (selectedElement.value && selectedElement.value.data) {
    selectedElement.value.data.gravedad_especifica = geVal;
  }
  scheduleSave();
}

function handlePropertiesUpdate(payload) {
  if (!payload) {
    selectedElement.value = null;
    return;
  }
  if (selectedElement.value) {
    selectedElement.value.data = payload.data;
    if (payload.position) {
      if (payload.data.targetPosition) {
        selectedElement.value.targetPosition = payload.data.targetPosition;
      }
      if (payload.data.sourcePosition) {
        selectedElement.value.sourcePosition = payload.data.sourcePosition;
      }
      if (diagramRef.value && diagramRef.value.updateNodeInternals) {
        nextTick(() => {
          diagramRef.value.updateNodeInternals([payload.id]);
        });
      }
    }
    scheduleSave();
  }
}

function handleDeleteSelected(element) {
  const elem = element || selectedElement.value;
  if (!elem) return;
  const isNode = !!elem.position;
  const label = elem.data ? (elem.data.label || (isNode ? 'Nodo' : 'Flujo')) : (isNode ? 'Nodo' : 'Flujo');
  if (confirm(`¿Deseas eliminar "${label}"?`)) {
    if (diagramRef.value) {
      if (isNode) {
        diagramRef.value.removeNodes([elem.id]);
      } else {
        diagramRef.value.removeEdges([elem.id]);
      }
    }
    if (isNode) {
      initialNodes.value = initialNodes.value.filter(n => n.id !== elem.id);
    } else {
      initialEdges.value = initialEdges.value.filter(e => e.id !== elem.id);
    }
    selectedElement.value = null;
    scheduleSave();
  }
}

// --- LÓGICA DE NEGOCIO ---
async function reconcile() {
  isLoading.value = true;
  reconciliationReport.value = null;

  const currentNodes = getNodes();
  const currentEdges = getEdges();

  try {
    let data;
    if (activeModule.value === 'metallurgical') {
      const body = {
        nodes: currentNodes.filter(n => n.data?.node_type !== 'text').map(n => ({ id: n.id, label: n.data.label, node_type: n.data.node_type })),
        flows: currentEdges.map(f => ({
          id: f.id, source: f.source, target: f.target,
          data: {
            tonelaje: f.data.tonelaje,
            tonelaje_error: f.data.tonelaje_error,
            tonelaje_fixed: f.data.tonelaje_fixed,
            not_measured: f.data.not_measured,
            elementos: f.data.elementos.map(el => ({ ...el }))
          }
        }))
      };
      data = await api.reconcile(body);
    } else {
      const body = {
        nodes: currentNodes.filter(n => n.data?.node_type !== 'text').map(n => ({ id: n.id, label: n.data.label, node_type: n.data.node_type })),
        flows: currentEdges.map(f => {
          const isWater = !!f.data.is_water_only;
          const sVal = isWater ? 0.0 : (f.data.tonelaje_solido != null
            ? f.data.tonelaje_solido
            : (f.data.tonelaje_pulpa && f.data.porcentaje_solidos ? (f.data.tonelaje_pulpa * f.data.porcentaje_solidos / 100) : 30.0));
          const sErr = isWater ? 0.0 : (f.data.tonelaje_solido_error != null
            ? f.data.tonelaje_solido_error
            : (f.data.tonelaje_pulpa_error ? f.data.tonelaje_pulpa_error * 0.3 : 1.0));
          const sFixed = isWater ? true : (f.data.tonelaje_solido_fixed !== undefined
            ? f.data.tonelaje_solido_fixed
            : !!f.data.tonelaje_pulpa_fixed);

          const wVal = f.data.tonelaje_agua != null ? f.data.tonelaje_agua : (isWater ? 100.0 : 0.0);
          const wErr = f.data.tonelaje_agua_error != null ? f.data.tonelaje_agua_error : 2.0;
          const wFixed = !!f.data.tonelaje_agua_fixed;

          return {
            id: f.id, source: f.source, target: f.target,
            data: {
              is_water_only: isWater,
              tonelaje_agua: wVal,
              tonelaje_agua_error: wErr,
              tonelaje_agua_fixed: wFixed,
              tonelaje_solido: sVal,
              tonelaje_solido_error: sErr,
              tonelaje_solido_fixed: sFixed,
              not_measured: !!f.data.not_measured,
              porcentaje_solidos: isWater ? 0.0 : (f.data.porcentaje_solidos || 0.0),
              porcentaje_solidos_error: isWater ? 0.0 : (f.data.porcentaje_solidos_error || 0.5),
              porcentaje_solidos_fixed: isWater ? true : !!f.data.porcentaje_solidos_fixed,
              tonelaje_pulpa: isWater ? wVal : f.data.tonelaje_pulpa,
              tonelaje_pulpa_error: isWater ? wErr : f.data.tonelaje_pulpa_error,
              tonelaje_pulpa_fixed: isWater ? wFixed : sFixed,
              gravedad_especifica: Number(f.data.gravedad_especifica) || 2.7
            }
          };
        })
      };
      data = await api.reconcileWater(body);
    }

    data.flows.forEach(rf => {
      const flow = currentEdges.find(e => e.id === rf.id);
      if (flow) {
        if (activeModule.value === 'metallurgical') {
          flow.data.corrected_tonelaje = rf.corrected_data.tonelaje_corregido;
          rf.corrected_data.elementos.forEach(re => {
            const el = flow.data.elementos.find(e => e.name === re.name);
            if (el) el.corrected_data = { ...re };
          });
        } else {
          flow.data.corrected_data = rf.corrected_data;
        }
      }
    });
    reconciliationReport.value = data.report;
    scheduleSave();
    alert(`Reconciliación de ${activeModule.value === 'water' ? 'Agua' : 'Leyes'} completada.`);
  } catch (err) {
    alert(`Error: ${err.message}`);
  } finally {
    isLoading.value = false;
  }
}

async function handleVerifyEquations() {
  if (activeModule.value === 'metallurgical' && elementNames.value.length === 0) {
    alert('Por favor, configure al menos un elemento antes de verificar las ecuaciones.');
    return;
  }

  isLoading.value = true;
  equationsList.value = [];

  const currentNodes = getNodes();
  const currentEdges = getEdges();

  try {
    let data;
    if (activeModule.value === 'metallurgical') {
      const exportObject = {
        nodes: currentNodes.filter(n => n.data?.node_type !== 'text').map(n => ({ id: n.id, label: n.data.label, node_type: n.data.node_type })),
        flows: currentEdges.map(f => ({
          id: f.id,
          source: f.source,
          target: f.target,
          data: {
            tonelaje: f.data.tonelaje,
            tonelaje_error: f.data.tonelaje_error,
            tonelaje_fixed: f.data.tonelaje_fixed,
            not_measured: f.data.not_measured,
            elementos: f.data.elementos.map(el => ({
              name: el.name,
              ley: el.ley,
              ley_error: el.ley_error,
              ley_fixed: el.ley_fixed,
              not_measured: el.not_measured,
            })),
          },
        })),
      };
      data = await api.previewEquations(exportObject);
    } else {
      const exportObject = {
        nodes: currentNodes.filter(n => n.data?.node_type !== 'text').map(n => ({ id: n.id, label: n.data.label, node_type: n.data.node_type })),
        flows: currentEdges.map(f => {
          const isWater = !!f.data.is_water_only;
          const sVal = isWater ? 0.0 : (f.data.tonelaje_solido != null
            ? f.data.tonelaje_solido
            : (f.data.tonelaje_pulpa && f.data.porcentaje_solidos ? (f.data.tonelaje_pulpa * f.data.porcentaje_solidos / 100) : 30.0));
          const sErr = isWater ? 0.0 : (f.data.tonelaje_solido_error != null
            ? f.data.tonelaje_solido_error
            : (f.data.tonelaje_pulpa_error ? f.data.tonelaje_pulpa_error * 0.3 : 1.0));
          const sFixed = isWater ? true : (f.data.tonelaje_solido_fixed !== undefined
            ? f.data.tonelaje_solido_fixed
            : !!f.data.tonelaje_pulpa_fixed);

          const wVal = f.data.tonelaje_agua != null ? f.data.tonelaje_agua : (isWater ? 100.0 : 0.0);
          const wErr = f.data.tonelaje_agua_error != null ? f.data.tonelaje_agua_error : 2.0;
          const wFixed = !!f.data.tonelaje_agua_fixed;

          return {
            id: f.id,
            source: f.source,
            target: f.target,
            data: {
              is_water_only: isWater,
              tonelaje_agua: wVal,
              tonelaje_agua_error: wErr,
              tonelaje_agua_fixed: wFixed,
              tonelaje_solido: sVal,
              tonelaje_solido_error: sErr,
              tonelaje_solido_fixed: sFixed,
              not_measured: !!f.data.not_measured,
              porcentaje_solidos: isWater ? 0.0 : (f.data.porcentaje_solidos || 0.0),
              porcentaje_solidos_error: isWater ? 0.0 : (f.data.porcentaje_solidos_error || 0.5),
              porcentaje_solidos_fixed: isWater ? true : !!f.data.porcentaje_solidos_fixed,
              porcentaje_solidos_not_measured: f.data.porcentaje_solidos_not_measured || false,
              tonelaje_pulpa: isWater ? wVal : f.data.tonelaje_pulpa,
              tonelaje_pulpa_error: isWater ? wErr : f.data.tonelaje_pulpa_error,
              tonelaje_pulpa_fixed: isWater ? wFixed : sFixed,
              gravedad_especifica: Number(f.data.gravedad_especifica) || 2.7
            },
          };
        }),
      };
      data = await api.previewWaterEquations(exportObject);
    }

    equationsList.value = data.equations;
    isEquationsModalVisible.value = true;
  } catch (error) {
    console.error(`Error al verificar ecuaciones:`, error);
    alert(`Error al verificar ecuaciones: ${error.message}`);
  } finally {
    isLoading.value = false;
  }
}

function handleSaveDiagram() {
  const currentNodes = getNodes();
  const currentEdges = getEdges();
  const data = { nodes: currentNodes, edges: currentEdges, activeModule: activeModule.value, elementNames: elementNames.value };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `diagrama-${activeModule.value}.json`;
  a.click();
}

function getDiagramExportData() {
  const currentNodes = getNodes();
  const currentEdges = getEdges();
  return {
    nodes: currentNodes,
    edges: currentEdges,
    activeModule: activeModule.value,
    elementNames: elementNames.value
  };
}

function handleLoadDiagramFromModal(data) {
  handleLoadDiagram(data);
  isDiagramsModalVisible.value = false;
}

function handleJsonFileImport(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const data = JSON.parse(e.target.result);
      handleLoadDiagram(data);
      isDiagramsModalVisible.value = false;
    } catch (err) {
      alert('Error: El archivo no es un JSON válido.');
    }
  };
  reader.readAsText(file);
}

function handleLoadDiagram(data) {
  if (data && data.nodes && data.edges) {
    const newModule = data.activeModule || 'metallurgical';
    activeModule.value = newModule;
    
    // Clonación profunda de los nodos y flujos para evitar retener referencias o proxies
    const cleanNodes = JSON.parse(JSON.stringify(data.nodes));
    const cleanEdges = JSON.parse(JSON.stringify(data.edges));
    
    if (newModule === 'water') {
      cleanEdges.forEach(edge => {
        if (edge.data) {
          if (edge.data.tonelaje_solido == null && edge.data.tonelaje_pulpa != null) {
            const cp = Number(edge.data.porcentaje_solidos || 30.0);
            edge.data.tonelaje_solido = Number(edge.data.tonelaje_pulpa) * (cp / 100);
          }
          if (edge.data.tonelaje_solido_error == null && edge.data.tonelaje_pulpa_error != null) {
            edge.data.tonelaje_solido_error = Number(edge.data.tonelaje_pulpa_error) * 0.3;
          }
          if (edge.data.tonelaje_solido_fixed === undefined && edge.data.tonelaje_pulpa_fixed !== undefined) {
            edge.data.tonelaje_solido_fixed = !!edge.data.tonelaje_pulpa_fixed;
          }
        }
      });
    }

    initialNodes.value = cleanNodes;
    initialEdges.value = cleanEdges;
    elementNames.value = data.elementNames || ['Cu'];
    // Sincronizar el generador de IDs para evitar que nuevos nodos colisionen con los existentes
    updateNextNodeId(cleanNodes);
    
    selectedElement.value = null;
    reconciliationReport.value = null;
    
    // Forzar el re-montaje limpio del componente del diagrama
    diagramKey.value++;
    
    nextTick(() => {
      if (diagramRef.value && diagramRef.value.fitView) {
        diagramRef.value.fitView();
      }
      saveCurrentState();
    });
    alert('Diagrama cargado con éxito.');
  } else {
    alert('Error: El archivo no tiene el formato de diagrama esperado.');
  }
}

function clearDiagram() {
  diagramKey.value++;
  initialNodes.value = [];
  initialEdges.value = [];
  selectedElement.value = null;
  reconciliationReport.value = null;
  id = 1;
}

function handleSaveElements(newNames) {
  elementNames.value = newNames;
  const currentEdges = getEdges();
  // We need to update edges in the store.
  // We can iterate and update data.
  currentEdges.forEach(edge => {
    edge.data.elementos = newNames.map(name => {
      const ex = edge.data.elementos.find(el => el.name === name);
      return ex ? ex : createDefaultElementData(name);
    });
  });
  scheduleSave();
}

function handleFlowUpdate(payload) {
  const edges = getEdges();
  const edge = edges.find(e => e.id === payload.id);
  if (edge) {
    edge.data = {
      ...edge.data,
      ...payload,
      corrected_tonelaje: null,
      corrected_data: null
    };
    if (selectedElement.value && selectedElement.value.id === edge.id) {
      selectedElement.value.data = { ...edge.data };
    }
    reconciliationReport.value = null;
    scheduleSave();
  }
}

function handleApplyExcelData(updates) {
  const edges = getEdges();
  let updatedCount = 0;

  updates.forEach(item => {
    const edge = edges.find(e => e.id === item.id);
    if (edge) {
      updatedCount++;
      if (activeModule.value === 'water') {
        const newData = {
          ...edge.data,
          tonelaje_solido: item.tonelaje_solido !== undefined && item.tonelaje_solido !== null ? item.tonelaje_solido : edge.data.tonelaje_solido,
          porcentaje_solidos: item.porcentaje_solidos !== undefined && item.porcentaje_solidos !== null ? item.porcentaje_solidos : edge.data.porcentaje_solidos,
          tonelaje_solido_fixed: item.tonelaje_solido_fixed !== undefined ? item.tonelaje_solido_fixed : edge.data.tonelaje_solido_fixed,
          not_measured: item.not_measured !== undefined ? item.not_measured : edge.data.not_measured,
          porcentaje_solidos_fixed: item.porcentaje_solidos_fixed !== undefined ? item.porcentaje_solidos_fixed : edge.data.porcentaje_solidos_fixed,
          corrected_data: null
        };
        if (item.tonelaje_solido_error !== undefined && item.tonelaje_solido_error !== null) {
          newData.tonelaje_solido_error = item.tonelaje_solido_error;
        }
        if (item.porcentaje_solidos_error !== undefined && item.porcentaje_solidos_error !== null) {
          newData.porcentaje_solidos_error = item.porcentaje_solidos_error;
        }
        if (item.tonelaje_pulpa !== undefined && item.tonelaje_pulpa !== null) {
          newData.tonelaje_pulpa = item.tonelaje_pulpa;
        }
        if (item.tonelaje_pulpa_fixed !== undefined) {
          newData.tonelaje_pulpa_fixed = item.tonelaje_pulpa_fixed;
        }
        edge.data = newData;
      } else {
        // Balance Metalúrgico de Leyes
        const updatedElementos = (edge.data?.elementos || []).map(el => {
          const parsedEl = (item.elementos || []).find(pe => pe.name === el.name);
          if (parsedEl && parsedEl.ley !== undefined && parsedEl.ley !== null) {
            return {
              ...el,
              ley: parsedEl.ley,
              ley_error: parsedEl.ley_error !== undefined && parsedEl.ley_error !== null ? parsedEl.ley_error : el.ley_error,
              corrected_data: null
            };
          }
          return el;
        });

        const newData = {
          ...edge.data,
          tonelaje: item.tonelaje !== undefined && item.tonelaje !== null ? item.tonelaje : edge.data.tonelaje,
          tonelaje_fixed: item.tonelaje_fixed !== undefined ? item.tonelaje_fixed : edge.data.tonelaje_fixed,
          not_measured: item.not_measured !== undefined ? item.not_measured : edge.data.not_measured,
          elementos: updatedElementos,
          corrected_tonelaje: null
        };
        if (item.tonelaje_error !== undefined && item.tonelaje_error !== null) {
          newData.tonelaje_error = item.tonelaje_error;
        }
        edge.data = newData;
      }

      // Sincronizar reactivamente si este flujo está seleccionado en el panel de propiedades
      if (selectedElement.value && selectedElement.value.id === edge.id) {
        selectedElement.value.data = { ...edge.data };
      }
    }
  });

  reconciliationReport.value = null;
  scheduleSave();
  alert(`¡${updatedCount} flujo(s) actualizados correctamente desde Excel!`);
}

function handleCopyReconciledToInitial() {
  if (!confirm('Todas las diferencias son cero. ¿Deseas copiar los datos reconciliados a los datos iniciales?')) {
    return;
  }

  const edges = getEdges();
  let updatedCount = 0;

  edges.forEach(edge => {
    const d = edge.data;
    if (!d) return;

    if (activeModule.value === 'water' && d.corrected_data) {
      const cd = d.corrected_data;
      const newData = { ...d, not_measured: false, corrected_data: null };

      if (d.is_water_only) {
        if (cd.tonelaje_agua_calculado != null) {
          newData.tonelaje_agua = Number(Number(cd.tonelaje_agua_calculado).toFixed(4));
        }
      } else {
        const solido = cd.tonelaje_solido_corregido ?? cd.tonelaje_solido_calculado;
        const cp = cd.porcentaje_solidos_corregido;
        const pulpa = cd.tonelaje_pulpa_calculado ?? cd.tonelaje_pulpa_corregido;
        const agua = cd.tonelaje_agua_calculado;

        if (solido != null) newData.tonelaje_solido = Number(Number(solido).toFixed(4));
        if (cp != null) newData.porcentaje_solidos = Number(Number(cp).toFixed(4));
        if (pulpa != null) newData.tonelaje_pulpa = Number(Number(pulpa).toFixed(4));
        if (agua != null) newData.tonelaje_agua = Number(Number(agua).toFixed(4));
      }

      edge.data = newData;
      updatedCount++;
    } else if (activeModule.value === 'metallurgical') {
      let changed = false;
      const newData = { ...d };

      if (d.corrected_tonelaje != null) {
        newData.tonelaje = Number(Number(d.corrected_tonelaje).toFixed(4));
        newData.not_measured = false;
        newData.corrected_tonelaje = null;
        changed = true;
      }

      if (Array.isArray(d.elementos)) {
        newData.elementos = d.elementos.map(el => {
          if (el.corrected_data?.ley_corregida != null) {
            changed = true;
            return {
              ...el,
              ley: Number(Number(el.corrected_data.ley_corregida).toFixed(4)),
              not_measured: false,
              corrected_data: null
            };
          }
          return el;
        });
      }

      if (changed) {
        edge.data = newData;
        updatedCount++;
      }
    }

    if (selectedElement.value && selectedElement.value.id === edge.id) {
      selectedElement.value = { ...edge, data: { ...edge.data } };
    }
  });

  if (updatedCount > 0) {
    reconciliationReport.value = null;
    scheduleSave();
    alert(`¡Se copiaron los datos reconciliados a iniciales en ${updatedCount} flujo(s)!`);
  }
}

function toggleSummaryExpansion() {
  isSummaryExpanded.value = !isSummaryExpanded.value;
}

// Registrar eventos de ciclo de vida del navegador para garantizar persistencia
onMounted(() => {
  window.addEventListener('beforeunload', saveCurrentState);
});

onBeforeUnmount(() => {
  window.removeEventListener('beforeunload', saveCurrentState);
});
</script>

<style>
body {
  margin: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
}

.app-layout {
  display: flex;
  flex-direction: row;
  height: 100vh;
  width: 100vw;
  overflow: hidden;
  background-color: #f5f7fa;
}

.page-scroll-container {
  height: 100%;
  width: 100%;
  overflow-y: auto;
  background-color: #ffffff;
}

/* --- ESTILOS DE LA BARRA LATERAL (SIDEBAR) --- */
.sidebar {
  width: 260px;
  background: #2c3e50;
  color: #ecf0f1;
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  border-right: 1px solid #34495e;
  box-shadow: 2px 0 5px rgba(0,0,0,0.1);
}
.sidebar-header {
  padding: 16px 20px 14px 20px;
  background: #34495e;
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
}
.sidebar-logo {
  height: 48px;
  width: auto;
  border-radius: 8px;
  background-color: #ffffff;
  padding: 4px 8px;
  margin-bottom: 10px;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.2);
}
.sidebar-header h3 {
  margin: 0;
  font-size: 1.1rem;
  font-weight: 700;
  color: #ffffff;
  letter-spacing: 0.5px;
}
.sidebar-nav {
  display: flex;
  flex-direction: column;
  padding: 10px;
  gap: 10px;
}
.sidebar-nav button {
  background: transparent;
  color: #bdc3c7;
  border: none;
  padding: 12px 15px;
  text-align: left;
  cursor: pointer;
  border-radius: 6px;
  transition: all 0.2s;
  font-size: 1rem;
  display: flex;
  align-items: center;
  gap: 12px;
}
.sidebar-nav button:hover {
  background: #34495e;
  color: #fff;
}
.sidebar-nav button.active {
  background: #3498db;
  color: #fff;
  font-weight: bold;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}
.sidebar-nav button.active .icon {
  transform: scale(1.1);
}

/* --- ESTILOS DEL PIE DE LA BARRA LATERAL --- */
.sidebar-footer {
  margin-top: auto;
  padding: 20px;
  background: #34495e;
  border-top: 1px solid #2c3e50;
  text-align: center;
  font-size: 0.85rem;
}
.sidebar-footer p {
  margin: 0 0 5px 0;
  color: #bdc3c7;
}
.sidebar-footer a {
  color: #3498db;
  text-decoration: none;
  font-weight: bold;
  transition: color 0.2s;
}
.sidebar-footer a:hover {
  color: #5dade2;
  text-decoration: underline;
}

/* --- ESTILOS DEL CONTENEDOR PRINCIPAL --- */
.content-wrapper {
  display: flex;
  flex-direction: column;
  flex-grow: 1;
  height: 100vh;
  overflow: hidden; /* Mantener hidden para el layout total */
  position: relative;
}

.app-header {
  display: flex;
  align-items: center;
  background: #ffffff;
  padding: 10px 20px;
  border-bottom: 1px solid #e0e0e0;
  z-index: 1000;
  box-shadow: 0 1px 3px rgba(0,0,0,0.05);
}

.main-content {
  flex-grow: 1;
  position: relative;
  width: 100%;
  height: 100%;
  overflow-y: auto; /* PERMITIR SCROLL VERTICAL */
  transition: height 0.4s ease-in-out;
  background-color: #ffffff;
}

/* Footer y otros estilos preexistentes */
.summary-footer {
  flex-shrink: 0;
  max-height: 300px;
  overflow-y: auto;
  background: #f9f9f9;
  box-shadow: 0 -2px 5px rgba(0,0,0,0.1);
  transition: max-height 0.4s ease-in-out;
  position: relative;
  border-top: 1px solid #e0e0e0;
}
.summary-footer.is-expanded {
  max-height: 80vh;
}
.summary-toggle-button {
  position: absolute;
  top: 10px;
  right: 20px;
  z-index: 20;
  padding: 5px 10px;
  background-color: #fff;
  border: 1px solid #ccc;
  border-radius: 20px;
  cursor: pointer;
  font-size: 12px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}
.summary-toggle-button:hover {
  background-color: #f0f0f0;
}
.vue-flow__node {
  border-width: 2px !important;
}
.vue-flow__edge .vue-flow__edge-path {
  fill: none !important;
  stroke-width: 2.5px !important;
}
.icon { font-size: 1.2rem; }
.icon-percent {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.2rem;
  font-weight: 800;
}

@media (max-width: 1024px) {
  .sidebar {
    width: 215px;
  }
}

@media (max-width: 768px) {
  .app-layout {
    flex-direction: column;
    height: 100dvh;
  }
  .sidebar {
    width: 100%;
    height: auto;
    flex-direction: row;
    align-items: center;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    border-right: none;
    border-bottom: 1px solid #34495e;
  }
  .sidebar::-webkit-scrollbar {
    display: none;
  }
  .sidebar-header,
  .sidebar-footer {
    display: none; /* Ahorrar espacio en móvil */
  }
  .sidebar-nav {
    flex-direction: row;
    width: max-content;
    min-width: 100%;
    padding: 8px 12px;
    gap: 8px;
  }
  .sidebar-nav button {
    flex: 0 0 auto;
    white-space: nowrap;
    justify-content: center;
    font-size: 0.85rem;
    padding: 8px 12px;
    gap: 6px;
  }
  .content-wrapper {
    height: auto;
    flex: 1 1 0%;
    min-height: 0;
  }
  .properties-panel {
    position: relative;
    width: 100%;
    top: 0;
    right: 0;
    margin-top: 10px;
    box-sizing: border-box;
  }
  .summary-footer {
    max-height: 250px;
  }
  .summary-footer.is-expanded {
    max-height: 70vh;
  }
}
</style>
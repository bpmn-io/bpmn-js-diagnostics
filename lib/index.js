import DiagnosticsCoreModule from './core/index.js';
import DiagnosticsCanvasMarkersModule from './canvas-markers/index.js';
import DiagnosticsPropertiesPanelModule from './properties-panel/index.js';

/**
 * Collects diagnostics and shows them via all UI bridges: canvas markers
 * and the properties panel, each if present.
 *
 * @type { import('didi').ModuleDeclaration }
 */
const DiagnosticsModule = {
  __depends__: [
    DiagnosticsCoreModule,
    DiagnosticsCanvasMarkersModule,
    DiagnosticsPropertiesPanelModule
  ]
};

export default DiagnosticsModule;

import DiagnosticsCoreModule from '../core/index.js';

import DiagnosticsCanvasMarkers from './DiagnosticsCanvasMarkers.js';

/**
 * UI bridge: shows diagnostics as canvas markers, if overlays are present.
 *
 * @type { import('didi').ModuleDeclaration }
 */
const DiagnosticsCanvasMarkersModule = {
  __depends__: [
    DiagnosticsCoreModule
  ],
  __init__: [
    'diagnosticsCanvasMarkers'
  ],
  diagnosticsCanvasMarkers: [ 'type', DiagnosticsCanvasMarkers ]
};

export default DiagnosticsCanvasMarkersModule;

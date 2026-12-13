import DiagnosticsCoreModule from '../core/index.js';

import DiagnosticsPropertiesPanel from './DiagnosticsPropertiesPanel.js';

/**
 * UI bridge: shows diagnostics in the properties panel, if present.
 *
 * @type { import('didi').ModuleDeclaration }
 */
const DiagnosticsPropertiesPanelModule = {
  __depends__: [
    DiagnosticsCoreModule
  ],
  __init__: [
    'diagnosticsPropertiesPanel'
  ],
  diagnosticsPropertiesPanel: [ 'type', DiagnosticsPropertiesPanel ]
};

export default DiagnosticsPropertiesPanelModule;

import Diagnostics from './Diagnostics.js';
import DiagnosticsNavigation from './DiagnosticsNavigation.js';

/**
 * Collects diagnostics and navigates to shown reports, without any UI.
 * Use it headless or compose it with UI bridges.
 *
 * @type { import('didi').ModuleDeclaration }
 */
const DiagnosticsCoreModule = {
  __init__: [
    'diagnostics',
    'diagnosticsNavigation'
  ],
  diagnostics: [ 'type', Diagnostics ],
  diagnosticsNavigation: [ 'type', DiagnosticsNavigation ]
};

export default DiagnosticsCoreModule;

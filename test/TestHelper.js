import { insertCSS } from 'bpmn-js/test/helper/index.js';

import diagramCSS from 'bpmn-js/dist/assets/diagram-js.css';
import bpmnCSS from 'bpmn-js/dist/assets/bpmn-js.css';
import bpmnFontCSS from 'bpmn-js/dist/assets/bpmn-font/css/bpmn-embedded.css';
import propertiesPanelCSS from '@bpmn-io/properties-panel/dist/assets/properties-panel.css';
import diagnosticsCSS from 'bpmn-js-diagnostics/assets/bpmn-js-diagnostics.css';

export * from 'bpmn-js/test/helper/index.js';

insertCSS('diagram-js.css', diagramCSS);
insertCSS('bpmn-js.css', bpmnCSS);
insertCSS('bpmn-embedded.css', bpmnFontCSS);
insertCSS('properties-panel.css', propertiesPanelCSS);
insertCSS('bpmn-js-diagnostics.css', diagnosticsCSS);

/**
 * Wait for pending timeouts, e.g. `propertiesPanel.showEntry` or panel rendering.
 *
 * @param {number} [ms]
 *
 * @return {Promise<void>}
 */
export function nextTick(ms = 0) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

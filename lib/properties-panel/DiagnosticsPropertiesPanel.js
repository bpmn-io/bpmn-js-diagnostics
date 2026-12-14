import {
  getBusinessObject,
  is
} from 'bpmn-js/lib/util/ModelUtil.js';

import {
  getEntryIdResolver,
  getReportEntryIds
} from './EntryIds.js';

/**
 * @typedef { import('diagram-js/lib/core/Canvas.js').default } Canvas
 * @typedef { import('diagram-js/lib/core/EventBus.js').default } EventBus
 * @typedef { import('didi').Injector } Injector
 * @typedef { import('diagram-js/lib/features/selection/Selection.js').default } Selection
 * @typedef { import('diagram-js/lib/model/Types.js').ElementLike } Element
 *
 * @typedef { import('../core/Diagnostics.js').default } Diagnostics
 * @typedef { import('../types.js').Report } Report
 * @typedef { import('../types.js').DiagnosticsShowEvent } DiagnosticsShowEvent
 * @typedef { import('../types.js').ReportInput } ReportInput
 * @typedef { import('../types.js').Severity } Severity
 *
 * @typedef { { severity: Severity, message: string } } PropertiesPanelDiagnostic
 * @typedef { Record<string, PropertiesPanelDiagnostic[]> } PropertiesPanelDiagnostics
 */

/**
 * Shows the reports of the selected element in the properties panel, and
 * reveals the related properties panel entry when a report is shown.
 *
 * Active only if a properties panel is present.
 *
 * This is the only component setting properties panel diagnostics
 * (`propertiesPanel.setDiagnostics`).
 *
 * @param {Canvas} canvas
 * @param {Diagnostics} diagnostics
 * @param {EventBus} eventBus
 * @param {Injector} injector
 */
export default function DiagnosticsPropertiesPanel(canvas, diagnostics, eventBus, injector) {
  this._canvas = canvas;
  this._diagnostics = diagnostics;
  this._eventBus = eventBus;
  this._injector = injector;

  /**
   * @type {Selection|undefined}
   */
  this._selection = injector.get('selection', false);

  if (!injector.get('propertiesPanel', false)) {
    return;
  }

  eventBus.on([
    'diagnostics.changed',
    'selection.changed'
  ], () => this.update());

  // after navigation, i.e. once the element is selected
  eventBus.on('diagnostics.show', 500, (/** @type {DiagnosticsShowEvent} */ event) => {
    this.showEntry(event.report, event.element);
  });
}

DiagnosticsPropertiesPanel.$inject = [
  'canvas',
  'diagnostics',
  'eventBus',
  'injector'
];

/**
 * Update the properties panel diagnostics for the selected element.
 */
DiagnosticsPropertiesPanel.prototype.update = function() {
  this._eventBus.fire('propertiesPanel.setDiagnostics', {
    diagnostics: this.getDiagnostics(this._getSelectedElement())
  });
};

/**
 * Reveal the properties panel entry related to a report, if any.
 *
 * @param {ReportInput} report
 * @param {Element|undefined} element
 */
DiagnosticsPropertiesPanel.prototype.showEntry = function(report, element) {
  const entryIds = getReportEntryIds(report, element, getEntryIdResolver(this._injector));

  const entryId = entryIds[ entryIds.length - 1 ];

  if (!entryId) {
    return;
  }

  // the properties panel renders the newly selected element asynchronously
  setTimeout(() => {
    this._eventBus.fire('propertiesPanel.showEntry', {
      id: entryId
    });
  });
};

/**
 * Get the properties panel diagnostics of an element, keyed by entry ID.
 *
 * @param {Element|undefined} element
 *
 * @return {PropertiesPanelDiagnostics}
 */
DiagnosticsPropertiesPanel.prototype.getDiagnostics = function(element) {

  /**
   * @type {PropertiesPanelDiagnostics}
   */
  const panelDiagnostics = {};

  if (!element) {
    return panelDiagnostics;
  }

  const resolveEntryId = getEntryIdResolver(this._injector);

  for (const report of this._diagnostics.get()) {

    if (!isReportForElement(report, element)) {
      continue;
    }

    const message = report.propertiesPanel && report.propertiesPanel.message || report.message;

    for (const entryId of getReportEntryIds(report, element, resolveEntryId)) {
      panelDiagnostics[ entryId ] = [
        ...(panelDiagnostics[ entryId ] || []),
        { severity: report.severity, message }
      ];
    }
  }

  return panelDiagnostics;
};

/**
 * @return {Element}
 */
DiagnosticsPropertiesPanel.prototype._getSelectedElement = function() {
  const [ selectedElement ] = this._selection ? this._selection.get() : [];

  if (!selectedElement) {
    return this._canvas.getRootElement();
  }

  return selectedElement.labelTarget || selectedElement;
};


// helpers //////////

/**
 * Check whether a report refers to the given element, directly or,
 * for a participant, via its process.
 *
 * @param {Report} report
 * @param {Element} element
 *
 * @return {boolean}
 */
function isReportForElement(report, element) {
  const businessObject = getBusinessObject(element);

  if (!businessObject) {
    return false;
  }

  if (businessObject.get('id') === report.id) {
    return true;
  }

  const processRef = is(businessObject, 'bpmn:Participant') && businessObject.get('processRef');

  return !!processRef && processRef.get('id') === report.id;
}

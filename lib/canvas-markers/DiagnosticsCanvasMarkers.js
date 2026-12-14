import {
  html,
  render
} from 'diagram-js/lib/ui/index.js';

import { is } from 'bpmn-js/lib/util/ModelUtil.js';

import { getElement } from '../util/Elements.js';

import {
  getMostSevere,
  groupByElement
} from './Reports.js';

import DiagnosticsMarker from './DiagnosticsMarker.js';

/**
 * @typedef { import('diagram-js/lib/core/Canvas.js').default } Canvas
 * @typedef { import('diagram-js/lib/core/ElementRegistry.js').default } ElementRegistry
 * @typedef { import('diagram-js/lib/core/EventBus.js').default } EventBus
 * @typedef { import('diagram-js/lib/features/overlays/Overlays.js').default } Overlays
 * @typedef { import('diagram-js/lib/features/overlays/Overlays.js').OverlayAttrs } OverlayAttrs
 * @typedef { import('diagram-js/lib/model/Types.js').ElementLike } Element
 * @typedef { import('didi').Injector } Injector
 *
 * @typedef { import('../core/Diagnostics.js').default } Diagnostics
 * @typedef { import('../types.js').Report } Report
 * @typedef { import('../types.js').DiagnosticsCanvasMarkersConfig } DiagnosticsCanvasMarkersConfig
 */

const OVERLAY_TYPE = 'diagnostics';

/**
 * Renders a marker on every element with error or warning reports,
 * unless hidden. Info reports are not shown on the canvas.
 * Clicking a marker shows the most severe report.
 *
 * Renders only if overlays are present.
 *
 * Fires `diagnosticsCanvasMarkers.toggle` with `{ visible }`
 * whenever markers are shown or hidden.
 *
 * @param {DiagnosticsCanvasMarkersConfig|undefined} config
 * @param {Canvas} canvas
 * @param {Diagnostics} diagnostics
 * @param {ElementRegistry} elementRegistry
 * @param {EventBus} eventBus
 * @param {Injector} injector
 */
export default function DiagnosticsCanvasMarkers(config, canvas, diagnostics, elementRegistry, eventBus, injector) {
  this._canvas = canvas;
  this._eventBus = eventBus;

  this._visible = !config || config.visible !== false;

  this._diagnostics = diagnostics;
  this._elementRegistry = elementRegistry;

  /**
   * @type {Overlays|undefined}
   */
  this._overlays = injector.get('overlays', false);

  if (!this._overlays) {
    return;
  }

  const update = () => this.update();

  eventBus.on([
    'diagnostics.changed',
    'diagnosticsCanvasMarkers.toggle',
    'import.done'
  ], update);
}

DiagnosticsCanvasMarkers.$inject = [
  'config.diagnosticsCanvasMarkers',
  'canvas',
  'diagnostics',
  'elementRegistry',
  'eventBus',
  'injector'
];

/**
 * Show or hide markers. Reports are kept.
 *
 * Fires `diagnosticsCanvasMarkers.toggle` if visibility changed.
 *
 * @param {boolean} [visible] new visibility, flips it if omitted
 *
 * @return {boolean} visibility after toggling
 */
DiagnosticsCanvasMarkers.prototype.toggle = function(visible) {

  if (typeof visible === 'undefined') {
    visible = !this._visible;
  }

  if (this._visible === visible) {
    return visible;
  }

  this._visible = visible;

  this._eventBus.fire('diagnosticsCanvasMarkers.toggle', {
    visible
  });

  return visible;
};

/**
 * Check whether markers are shown.
 *
 * @return {boolean}
 */
DiagnosticsCanvasMarkers.prototype.isVisible = function() {
  return this._visible;
};

/**
 * Re-render all markers.
 */
DiagnosticsCanvasMarkers.prototype.update = function() {
  const diagnostics = this._diagnostics;
  const overlays = this._overlays;

  if (!overlays) {
    return;
  }

  overlays.remove({ type: OVERLAY_TYPE });

  if (!this._visible) {
    return;
  }

  const reports = diagnostics.get().filter(report => report.severity !== 'info');

  groupByElement(reports, id => getElement(this._elementRegistry, id)).forEach((elementReports, element) => {

    if (element === this._canvas.getRootElement()) {
      return;
    }

    const report = /** @type {Report} */ (getMostSevere(elementReports));

    const container = document.createElement('div');

    render(html`
      <${ MarkerButton }
        reports=${ elementReports }
        severity=${ report.severity }
        onClick=${ () => diagnostics.show(report) }
      />
    `, container);

    overlays.add(element.id, OVERLAY_TYPE, {
      position: getMarkerPosition(element),
      html: container,
      scale: {
        min: .7
      }
    });
  });
};



// helpers //////////

/**
 * @param {{ reports: Report[], severity: import('../types.js').Severity, onClick: () => void }} props
 */
function MarkerButton({ reports, severity, onClick }) {
  const messages = reports.map(report => report.message).join('\n');

  /**
   * @param {MouseEvent} event
   */
  const handleClick = event => {
    event.stopPropagation();
    onClick();
  };

  return html`
    <button
      type="button"
      class="bjs-diagnostics-marker-button"
      title=${ messages }
      aria-label=${ messages }
      onClick=${ handleClick }
    >
      <${ DiagnosticsMarker } severity=${ severity } />
    </button>
  `;
}

/**
 * @param {Element} element
 *
 * @return {OverlayAttrs['position']}
 */
function getMarkerPosition(element) {

  // root element of another plane, e.g. the process while drilled down
  if (!element.parent) {
    return {
      top: is(element, 'bpmn:SubProcess') ? 50 : 20,
      left: 150
    };
  }

  return {
    bottom: 11,
    left: -7
  };
}

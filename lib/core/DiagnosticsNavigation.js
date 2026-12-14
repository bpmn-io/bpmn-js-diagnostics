/**
 * @typedef { import('diagram-js/lib/core/Canvas.js').default } Canvas
 * @typedef { import('diagram-js/lib/core/EventBus.js').default } EventBus
 * @typedef { import('diagram-js/lib/features/selection/Selection.js').default } Selection
 * @typedef { import('diagram-js/lib/model/Types.js').ElementLike } Element
 * @typedef { import('didi').Injector } Injector
 *
 * @typedef { import('../types.js').DiagnosticsShowEvent } DiagnosticsShowEvent
 */

/**
 * Navigates to shown reports by reacting to `diagnostics.show` at default
 * priority: scrolls to the element and selects it, each if canvas and
 * selection are present.
 *
 * @param {EventBus} eventBus
 * @param {Injector} injector
 */
export default function DiagnosticsNavigation(eventBus, injector) {

  /**
   * @type {Canvas|undefined}
   */
  this._canvas = injector.get('canvas', false);

  /**
   * @type {Selection|undefined}
   */
  this._selection = injector.get('selection', false);

  eventBus.on('diagnostics.show', (/** @type {DiagnosticsShowEvent} */ event) => {
    this.navigate(event.element);
  });
}

DiagnosticsNavigation.$inject = [
  'eventBus',
  'injector'
];

/**
 * Scroll to and select the given element; clear the selection
 * for the root element.
 *
 * @param {Element|undefined} element
 */
DiagnosticsNavigation.prototype.navigate = function(element) {
  const canvas = this._canvas;
  const selection = this._selection;

  if (!element) {
    return;
  }

  if (canvas) {
    canvas.scrollToElement(element);
  }

  if (selection) {
    selection.select(canvas && element === canvas.getRootElement() ? [] : element);
  }
};

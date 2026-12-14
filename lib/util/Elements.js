import {
  getBusinessObject,
  is
} from 'bpmn-js/lib/util/ModelUtil.js';

/**
 * @typedef { import('diagram-js/lib/core/ElementRegistry.js').default } ElementRegistry
 * @typedef { import('diagram-js/lib/model/Types.js').ElementLike } Element
 */

/**
 * Get the diagram element a report with the given ID refers to.
 *
 * Reports about a process are mapped to the participant referencing it.
 *
 * @param {ElementRegistry} elementRegistry
 * @param {string} [id]
 *
 * @return {Element|undefined}
 */
export function getElement(elementRegistry, id) {
  if (!id) {
    return;
  }

  const element = elementRegistry.get(id);

  if (element) {
    return element;
  }

  return elementRegistry.find(element => {
    const processRef = is(element, 'bpmn:Participant') && getBusinessObject(element).get('processRef');

    return !!processRef && processRef.get('id') === id;
  });
}

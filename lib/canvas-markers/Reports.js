/**
 * @typedef { import('diagram-js/lib/model/Types.js').ElementLike } Element
 *
 * @typedef { import('../types.js').Report } Report
 * @typedef { import('../types.js').Severity } Severity
 */

const SEVERITY_RANK = {
  info: 0,
  warning: 1,
  error: 2
};

/**
 * Get the most severe of the given reports, preferring the first one
 * on equal severity.
 *
 * @template { { severity: Severity } } T
 *
 * @param {T[]} reports
 *
 * @return {T|undefined}
 */
export function getMostSevere(reports) {
  return reports.reduce((mostSevere, report) => {
    return !mostSevere || getRank(report) > getRank(mostSevere) ? report : mostSevere;
  }, /** @type {T|undefined} */ (undefined));
}

/**
 * Group reports by the element they refer to, skipping reports
 * referring to no element.
 *
 * @param {Report[]} reports
 * @param {(id: string|undefined) => Element|undefined} getElement
 *
 * @return {Map<Element, Report[]>}
 */
export function groupByElement(reports, getElement) {

  /**
   * @type {Map<Element, Report[]>}
   */
  const grouped = new Map();

  for (const report of reports) {
    const element = getElement(report.id);

    if (!element) {
      continue;
    }

    grouped.set(element, [ ...(grouped.get(element) || []), report ]);
  }

  return grouped;
}

/**
 * @param { { severity: Severity } } report
 *
 * @return {number}
 */
function getRank(report) {
  return SEVERITY_RANK[ report.severity ] || 0;
}

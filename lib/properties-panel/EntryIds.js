/**
 * @typedef { import('diagram-js/lib/model/Types.js').ElementLike } Element
 * @typedef { import('didi').Injector } Injector
 *
 * @typedef { import('../types.js').Path } Path
 * @typedef { import('../types.js').ReportInput } ReportInput
 */

/**
 * Resolves the ID of the properties panel entry that edits the
 * given moddle path of an element, or `null`.
 *
 * @typedef { (element: Element, path: Path) => string|null } EntryIdResolver
 */

/**
 * Get the moddle paths of a report.
 *
 * @param {ReportInput} report
 *
 * @return {Path[]}
 */
export function getReportPaths(report) {

  if (report.paths) {
    return report.paths.filter(path => path && path.length);
  }

  return report.path && report.path.length ? [ report.path ] : [];
}

/**
 * Resolve the properties panel entry IDs of a report.
 *
 * Every path of the report is resolved through the given resolver. If any
 * path fails to resolve, the report's precomputed
 * `propertiesPanel.entryIds` are used instead.
 *
 * @param {ReportInput} report
 * @param {Element|undefined} element
 * @param {EntryIdResolver} [resolveEntryId]
 *
 * @return {string[]}
 */
export function getReportEntryIds(report, element, resolveEntryId) {
  const paths = getReportPaths(report);

  if (element && resolveEntryId && paths.length) {

    /**
     * @type {string[]}
     */
    const entryIds = [];

    for (const path of paths) {
      const entryId = resolveEntryId(element, path);

      if (!entryId) {
        return getFallbackEntryIds(report);
      }

      entryIds.push(entryId);
    }

    return entryIds;
  }

  return getFallbackEntryIds(report);
}

/**
 * @param {ReportInput} report
 *
 * @return {string[]}
 */
function getFallbackEntryIds(report) {
  return (report.propertiesPanel && report.propertiesPanel.entryIds || []).slice();
}

/**
 * Get a resolver that maps an element and moddle path to the entry ID
 * the properties panel renders, if a properties panel is available.
 *
 * @param {Injector} injector
 *
 * @return {EntryIdResolver|undefined}
 */
export function getEntryIdResolver(injector) {

  /**
   * @type { { getEntryId?: (element: Element, path: Path) => string|null } | undefined }
   */
  const propertiesPanel = injector.get('propertiesPanel', false);

  const getEntryId = propertiesPanel && propertiesPanel.getEntryId;

  if (typeof getEntryId !== 'function') {
    return;
  }

  return (element, path) => getEntryId.call(propertiesPanel, element, path) || null;
}

import { getElement } from '../util/Elements.js';

/**
 * @typedef { import('diagram-js/lib/core/ElementRegistry.js').default } ElementRegistry
 * @typedef { import('diagram-js/lib/core/EventBus.js').default } EventBus
 *
 * @typedef { import('../types.js').Report } Report
 * @typedef { import('../types.js').ReportInput } ReportInput
 * @typedef { import('../types.js').ReportFilter } ReportFilter
 */

/**
 * Collects diagnostics (reports) about diagram elements from several sources,
 * e.g. a linter.
 *
 * Every source owns its reports: `set(source, reports)` replaces only the
 * reports of that source; `set({ [source]: reports })` replaces several
 * sources at once.
 *
 * Fires `diagnostics.changed` with `{ sources }` whenever reports change
 * and `diagnostics.show` with `{ report, element }` whenever a report is
 * shown.
 *
 *
 * @param {ElementRegistry} elementRegistry
 * @param {EventBus} eventBus
 */
export default function Diagnostics(elementRegistry, eventBus) {
  this._elementRegistry = elementRegistry;
  this._eventBus = eventBus;

  /**
   * @type { Map<string, Report[]> }
   */
  this._reports = new Map();
}

Diagnostics.$inject = [
  'elementRegistry',
  'eventBus'
];

/**
 * Set the reports of a source, replacing previously set reports of that
 * source. Reports of other sources remain untouched.
 *
 * Fires `diagnostics.changed`.
 *
 * @overload
 * @param {string} source
 * @param {ReportInput[]} reports
 * @return {void}
 */

/**
 * Set the reports of several sources at once, replacing previously set
 * reports of each given source. An empty array clears a source; reports
 * of other sources remain untouched.
 *
 * Fires a single `diagnostics.changed`.
 *
 * @overload
 * @param {Record<string, ReportInput[]>} reportsBySource
 * @return {void}
 */

/**
 * @param {string|Record<string, ReportInput[]>} reportsBySource
 * @param {ReportInput[]} [reports]
 */
Diagnostics.prototype.set = function(reportsBySource, reports) {

  if (typeof reportsBySource === 'string') {
    reportsBySource = { [ reportsBySource ]: /** @type {ReportInput[]} */ (reports) };
  }

  if (!reportsBySource || typeof reportsBySource !== 'object' || Array.isArray(reportsBySource)) {
    throw new Error('<source> must be a non-empty string or an object of sources');
  }

  const entries = Object.entries(reportsBySource);

  for (const [ source, reports ] of entries) {

    if (!source) {
      throw new Error('<source> must be a non-empty string');
    }

    if (!Array.isArray(reports)) {
      throw new Error('<reports> must be an array');
    }
  }

  for (const [ source, reports ] of entries) {

    if (reports.length) {
      this._reports.set(source, reports.map(report => ({ ...report, source })));
    } else {
      this._reports.delete(source);
    }
  }

  this._eventBus.fire('diagnostics.changed', {
    sources: entries.map(([ source ]) => source)
  });
};

/**
 * Get reports, merged across sources, optionally filtered by
 * source and / or element ID.
 *
 * @param {ReportFilter} [filter]
 *
 * @return {Report[]}
 */
Diagnostics.prototype.get = function(filter = {}) {
  const {
    source,
    id
  } = filter;

  const reports = source ? this._reports.get(source) || [] : Array.from(this._reports.values()).flat();

  return id ? reports.filter(report => report.id === id) : reports.slice();
};

/**
 * Show a report.
 *
 * Fires `diagnostics.show` with `{ report, element }`; navigation and
 * UI bridges react to it.
 *
 * @param {ReportInput} report
 */
Diagnostics.prototype.show = function(report) {
  const element = getElement(this._elementRegistry, report.id);

  this._eventBus.fire('diagnostics.show', {
    report,
    element
  });
};

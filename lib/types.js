/**
 * Severity of a report.
 *
 * @typedef { 'error' | 'warning' | 'info' } Severity
 */

/**
 * Moddle property path, relative to the business object of an element,
 * e.g. `[ 'documentation', 0, 'text' ]`.
 *
 * @typedef { (string|number)[] } Path
 */

/**
 * Properties panel hints of a report.
 *
 * @typedef { {
 *   entryIds?: string[],
 *   message?: string
 * } } ReportPropertiesPanelHints
 *
 * `entryIds` are used if the properties panel cannot resolve every path of
 * the report; `message` replaces the report message in the properties panel.
 */

/**
 * A report, as passed to `Diagnostics#set`.
 *
 * @typedef { {
 *   id?: string,
 *   path?: Path,
 *   paths?: Path[],
 *   message: string,
 *   severity: Severity,
 *   rule?: string,
 *   documentation?: { url?: string },
 *   data?: Record<string, any>,
 *   propertiesPanel?: ReportPropertiesPanelHints
 * } } ReportInput
 *
 * `id` is the ID of the affected element, if any; reports without `id`
 * concern the diagram as a whole. `paths` lists several locations
 * for a report concerning more than one property, and takes precedence
 * over `path`.
 */

/**
 * A report, as stored and returned by `Diagnostics`.
 *
 * @typedef { ReportInput & { source: string } } Report
 */

/**
 * @typedef { {
 *   source?: string,
 *   id?: string
 * } } ReportFilter
 */

/**
 * Payload of the `diagnostics.changed` event.
 *
 * @typedef { {
 *   sources: string[]
 * } } DiagnosticsChangedEvent
 */

/**
 * Configuration of canvas markers, passed as `config.diagnosticsCanvasMarkers`.
 * `visible` sets whether markers are shown, `true` if omitted.
 *
 * @typedef { {
 *   visible?: boolean
 * } } DiagnosticsCanvasMarkersConfig
 */

/**
 * Payload of the `diagnosticsCanvasMarkers.toggle` event.
 *
 * @typedef { {
 *   visible: boolean
 * } } DiagnosticsCanvasMarkersToggleEvent
 */

/**
 * Payload of the `diagnostics.show` event.
 *
 * @typedef { {
 *   report: ReportInput,
 *   element: import('diagram-js/lib/model/Types.js').ElementLike | undefined
 * } } DiagnosticsShowEvent
 */

/**
 * Props of the `DiagnosticsMarker` component.
 *
 * @typedef { {
 *   severity: Severity
 * } } DiagnosticsMarkerProps
 */

export {};

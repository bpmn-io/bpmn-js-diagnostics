import { html } from 'diagram-js/lib/ui/index.js';

/**
 * @typedef { import('../types.js').DiagnosticsMarkerProps } DiagnosticsMarkerProps
 */

const ICONS = {
  error: html`<path d="m15 9-6 6" /><path d="m9 9 6 6" />`,
  warning: html`<path d="M12 8v4.5" /><path d="M12 16.5h.01" />`,
  info: html`<path d="M12 16v-4" /><path d="M12 8h.01" />`
};

/**
 * Non-interactive severity badge.
 *
 * @param {DiagnosticsMarkerProps} props
 */
export default function DiagnosticsMarker(props) {
  const { severity } = props;

  return html`
    <span
      class=${ `bjs-diagnostics-marker bjs-diagnostics-marker-${ severity } bio-theme-parent` }
      aria-hidden="true"
    >
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="3 3 18 18" fill="none"
        stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
        ${ ICONS[ severity ] || ICONS.info }
      </svg>
    </span>
  `;
}


# bpmn-js-diagnostics

[![CI](https://github.com/bpmn-io/bpmn-js-diagnostics/workflows/CI/badge.svg)](https://github.com/bpmn-io/bpmn-js-diagnostics/actions?query=workflow%3ACI)

Collect reports about diagram elements from several sources, e.g. [bpmnlint](https://github.com/bpmn-io/bpmnlint) or other providers, in one place within [bpmn-js](https://github.com/bpmn-io/bpmn-js).

Show the issues as markers on the canvas and next to the affected fields in the [properties panel](https://github.com/bpmn-io/bpmn-js-properties-panel). Allow users to navigate to them.


## Usage

```js
import BpmnModeler from 'bpmn-js/lib/Modeler';

import DiagnosticsModule from 'bpmn-js-diagnostics';

import 'bpmn-js-diagnostics/assets/bpmn-js-diagnostics.css';

// core plus all UI bridges
const modeler = new BpmnModeler({
  additionalModules: [
    DiagnosticsModule
  ]
});

const diagnostics = modeler.get('diagnostics');
```

Compose the modules from `lib/` yourself, e.g. only the core (no UI code) for headless use, or core plus a single UI bridge:

```js
import DiagnosticsCoreModule from 'bpmn-js-diagnostics/lib/core/index.js';
import DiagnosticsCanvasMarkersModule from 'bpmn-js-diagnostics/lib/canvas-markers/index.js';
import DiagnosticsPropertiesPanelModule from 'bpmn-js-diagnostics/lib/properties-panel/index.js';
```


## API

### Source

A source publishes its reports, replacing its previously published reports:

```js
diagnostics.set('my-linter', [
  {
    id: 'Task_1',
    path: [ 'name' ],
    severity: 'warning',
    message: 'Task must be named'
  }
]);
```

Replace several sources at once, firing a single `diagnostics.changed`; an empty array clears a source:

```js
diagnostics.set({
  'my-linter': reports,
  'my-linter-rule-errors': []
});
```

| Report property | Description |
| --- | --- |
| `id` | Optional ID of the affected element; omit it for diagram-level reports. Reports about a process show on its participant |
| `message` | Human readable message |
| `severity` | `error`, `warning` or `info` |
| `path` / `paths` | Optional moddle path(s), relative to the business object, of the affected properties |
| `rule`, `documentation`, `data` | Optional details, e.g. `documentation: { url }` |
| `propertiesPanel.entryIds` | Optional entry IDs, used if the properties panel cannot resolve every path |
| `propertiesPanel.message` | Optional message to show in the properties panel instead of `message` |

### Host

The host application reads reports and navigates to them:

```js
// all reports, merged across sources, each with its `source`
diagnostics.get();

// filtered reports
diagnostics.get({ source: 'my-linter', id: 'Task_1' });

// navigate to the element and open the properties panel entry
diagnostics.show(report);

eventBus.on('diagnostics.changed', ({ sources }) => { /* ... */ });
```

### UI bridges

Each UI bridge is active only if its collaborator is present.

#### Canvas markers - `diagnosticsCanvasMarkers`

Requires `overlays`: Elements with reports get a marker, colored by the most severe report. Canvas markers show errors and warnings only; `info` reports appear in the properties panel and `diagnostics.get()`. Clicking it shows that report. Styles ship with [`assets/bpmn-js-diagnostics.css`](./assets/bpmn-js-diagnostics.css). Markers carry `bio-theme-parent` and use the [`@bpmn-io/theme`](https://github.com/bpmn-io/theme) `--bio-*` tokens; override these to apply a theme. Hosts control visibility:

```js
// configure via `diagnosticsCanvasMarkers: { visible: false }`, `true` if omitted
const canvasMarkers = modeler.get('diagnosticsCanvasMarkers');

// flips visibility if called without argument, returns the new state
canvasMarkers.toggle(false);
canvasMarkers.isVisible();

eventBus.on('diagnosticsCanvasMarkers.toggle', ({ visible }) => { /* ... */ });
```

The `DiagnosticsMarker` component (`{ severity }`) from `bpmn-js-diagnostics/lib/canvas-markers/DiagnosticsMarker.js` renders a non-interactive badge, e.g. via `diagram-js/lib/ui`.

#### Properties panel - `diagnosticsPropertiesPanel`

Reports of the selected element show next to the affected entries, and `show` reveals the related entry. Entries are resolved via `propertiesPanel.getEntryId(element, path)` (`>= 5.65.4`), falling back to `report.propertiesPanel.entryIds` if any path does not resolve.

> [!NOTE]
> Properties panel only supports a single provider of diagnostics. Ensure this library is the only one to set its diagnostics.


## Build and run

```sh
npm install

# lint, type check, test and generate types
npm run all

# open an example with sources, canvas markers and the properties panel
npm start
```


## License

MIT

import Modeler from 'bpmn-js/lib/Modeler.js';

import EventBus from 'diagram-js/lib/core/EventBus.js';

import DiagnosticsCoreModule from 'bpmn-js-diagnostics/lib/core/index.js';
import DiagnosticsCanvasMarkersModule from 'bpmn-js-diagnostics/lib/canvas-markers/index.js';
import DiagnosticsPropertiesPanelModule from 'bpmn-js-diagnostics/lib/properties-panel/index.js';

import DiagnosticsModule from 'bpmn-js-diagnostics';

import Diagnostics from 'bpmn-js-diagnostics/lib/core/Diagnostics.js';
import DiagnosticsCanvasMarkers from 'bpmn-js-diagnostics/lib/canvas-markers/DiagnosticsCanvasMarkers.js';
import DiagnosticsMarker from 'bpmn-js-diagnostics/lib/canvas-markers/DiagnosticsMarker.js';

import type {
  DiagnosticsChangedEvent,
  DiagnosticsCanvasMarkersConfig,
  DiagnosticsCanvasMarkersToggleEvent,
  DiagnosticsShowEvent,
  DiagnosticsMarkerProps,
  Report,
  ReportInput
} from 'bpmn-js-diagnostics/lib/types.js';

const canvasMarkersConfig: DiagnosticsCanvasMarkersConfig = { visible: false };

const modeler = new Modeler({
  additionalModules: [
    DiagnosticsModule
  ],
  diagnosticsCanvasMarkers: canvasMarkersConfig
});

const diagnostics = modeler.get<Diagnostics>('diagnostics');
const eventBus = modeler.get<EventBus>('eventBus');

const reports: ReportInput[] = [
  {
    id: 'Task_1',
    path: [ 'documentation' ],
    message: 'Documentation must be defined',
    severity: 'error',
    rule: 'documentation-required',
    documentation: { url: 'https://example.com' },
    data: { foo: 'bar' },
    propertiesPanel: {
      entryIds: [ 'documentation' ],
      message: 'Must be defined.'
    }
  },
  {
    id: 'Task_2',
    paths: [ [ 'name' ], [ 'id' ] ],
    message: 'Something is off',
    severity: 'info'
  },
  {
    message: 'Diagram is incomplete',
    severity: 'warning'
  }
];

diagnostics.set('my-linter', reports);
diagnostics.set({ 'my-linter': reports, 'other-source': [] });

const all: Report[] = diagnostics.get();
const filtered: Report[] = diagnostics.get({ source: 'my-linter', id: 'Task_1' });
const source: string = all[0].source;

diagnostics.show(filtered[0]);

const canvasMarkers = modeler.get<DiagnosticsCanvasMarkers>('diagnosticsCanvasMarkers');

const toggled: boolean = canvasMarkers.toggle();
canvasMarkers.toggle(true);
const visible: boolean = canvasMarkers.isVisible();

eventBus.on('diagnosticsCanvasMarkers.toggle', (event: DiagnosticsCanvasMarkersToggleEvent) => {
  const isVisible: boolean = event.visible;
});

eventBus.on('diagnostics.show', (event: DiagnosticsShowEvent) => {
  const shownReport: ReportInput = event.report;
  const shownElementId: string | undefined = event.element?.id;
});

eventBus.on('diagnostics.changed', (event: DiagnosticsChangedEvent) => {
  const sources: string[] = event.sources;
});

// @ts-expect-error invalid severity
diagnostics.set('foo', [ { id: 'Task_1', message: 'foo', severity: 'fatal' } ]);

// @ts-expect-error message missing
diagnostics.set('foo', [ { id: 'Task_1', severity: 'error' } ]);

// @ts-expect-error reports missing
diagnostics.set('foo');

// @ts-expect-error reports not an array
diagnostics.set({ foo: {} });

// @ts-expect-error object form takes no reports
diagnostics.set({ foo: [] }, []);

new Modeler({
  additionalModules: [
    DiagnosticsCoreModule,
    DiagnosticsCanvasMarkersModule,
    DiagnosticsPropertiesPanelModule
  ]
});

const markerProps: DiagnosticsMarkerProps = {
  severity: 'warning'
};

DiagnosticsMarker(markerProps);

// @ts-expect-error invalid severity
DiagnosticsMarker({ severity: 'fatal' });

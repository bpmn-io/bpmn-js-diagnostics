import { expect } from 'chai';

import TestContainer from 'mocha-test-container-support';

import { is } from 'bpmn-js/lib/util/ModelUtil.js';

import {
  html,
  render
} from 'diagram-js/lib/ui/index.js';

import {
  BpmnPropertiesPanelModule,
  BpmnPropertiesProviderModule
} from 'bpmn-js-properties-panel';

import DiagnosticsModule from 'bpmn-js-diagnostics';
import DiagnosticsMarker from 'bpmn-js-diagnostics/lib/canvas-markers/DiagnosticsMarker.js';

import {
  bootstrapModeler,
  getBpmnJS,
  inject,
  insertCSS,
  nextTick
} from '../TestHelper.js';

import exampleXML from './example.bpmn';

insertCSS('example.css', `
  .bjs-example {
    display: flex;
    height: 600px;
    font-family: sans-serif;
    font-size: 13px;
    color: #22242a;
  }

  .bjs-example.fullscreen {
    position: fixed;
    inset: 0;
    height: auto;
    z-index: 1;
    background: #fff;
  }

  .bjs-example .main {
    display: flex;
    flex-direction: column;
    flex: 1;
    min-width: 0;
  }

  .bjs-example .canvas {
    flex: 1;
    min-height: 0;
    position: relative;
  }

  .bjs-example .sidebar {
    width: 360px;
    max-width: 40%;
    display: flex;
    flex-direction: column;
    border-left: 1px solid #ddd;
  }

  .bjs-example .problems {
    --bjs-diagnostics-marker-size: 16px;
  }

  .bjs-example .problems {
    height: 220px;
    max-height: 40%;
    flex-shrink: 0;
    overflow: auto;
    border-top: 1px solid #ddd;
    padding: 8px;
  }

  .bjs-example .problems header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 6px;
    font-weight: 600;
  }

  .bjs-example .problems ul {
    list-style: none;
    margin: 0;
    padding: 0;
  }

  .bjs-example .problem {
    display: flex;
    align-items: center;
    text-align: left;
    border: none;
    background: none;
    padding: 4px;
    cursor: pointer;
    font: inherit;
    white-space: nowrap;
    flex: 1;
  }

  .bjs-example .problem-row {
    display: flex;
    align-items: center;
  }

  .bjs-example .problem-row:hover {
    background: #F0F0F0;
  }

  .bjs-example .problem-marker {
    display: flex;
    flex: none;
    margin: 2px 6px 2px 2px;
  }

  .bjs-example .problem .detail {
    color: #888;
  }

  .bjs-example .properties {
    flex: 1;
    overflow: auto;
  }
`);

const singleStart = window.__env__ && window.__env__.SINGLE_START === 'example';

/**
 * Create a source that computes reports from the diagram and publishes them
 * via `diagnostics.set`, replacing its previous reports.
 *
 * @param {string} source
 * @param {(element: any) => any[]} check
 */
function createSource(source, check) {

  function DiagnosticSource(diagnostics, elementRegistry, eventBus) {
    eventBus.on([ 'import.done', 'commandStack.changed' ], () => {
      const reports = elementRegistry.getAll().flatMap(element => {
        return element.labelTarget ? [] : check(element);
      });

      diagnostics.set(source, reports);
    });
  }

  DiagnosticSource.$inject = [ 'diagnostics', 'elementRegistry', 'eventBus' ];

  return DiagnosticSource;
}

const ExampleSourcesModule = {
  __init__: [ 'diagnosticNamingSource', 'diagnosticDocumentationSource', 'diagnosticExecutionSource' ],
  diagnosticNamingSource: [ 'type', createSource('naming', element => {
    const bo = element.businessObject;

    return is(bo, 'bpmn:FlowNode') && !bo.name ? [ {
      id: bo.id,
      path: [ 'name' ],
      message: 'Element must have a name',
      severity: 'warning',
      propertiesPanel: {
        entryIds: [ 'name' ]
      }
    } ] : [];
  }) ],
  diagnosticDocumentationSource: [ 'type', createSource('documentation', element => {
    const bo = element.businessObject;

    return is(bo, 'bpmn:Task') && !bo.get('documentation').length ? [ {
      id: bo.id,
      path: [ 'documentation' ],
      message: 'Task should be documented',
      severity: 'info'
    } ] : [];
  }) ],
  diagnosticExecutionSource: [ 'type', createSource('execution', element => {
    const process = is(element, 'bpmn:Participant') && element.businessObject.processRef;

    return process && !process.isExecutable ? [ {
      id: process.id,
      message: 'Process must be executable',
      severity: 'error',
      propertiesPanel: {
        entryIds: [ 'isExecutable' ]
      }
    } ] : [];
  }) ]
};


describe('example', function() {

  let example;

  beforeEach(bootstrapModeler(exampleXML, {
    additionalModules: [
      BpmnPropertiesPanelModule,
      BpmnPropertiesProviderModule,
      DiagnosticsModule,
      ExampleSourcesModule
    ]
  }));

  beforeEach(function() {
    example = document.createElement('div');

    example.className = 'bjs-example' + (singleStart ? ' fullscreen' : '');
    example.innerHTML = `
      <div class="main">
        <div class="canvas"></div>
        <div class="problems"></div>
      </div>
      <div class="sidebar">
        <div class="properties"></div>
      </div>
    `;

    TestContainer.get(this).appendChild(example);

    const modeler = getBpmnJS();

    modeler.attachTo(example.querySelector('.canvas'));
    modeler.get('propertiesPanel').attachTo(example.querySelector('.properties'));

    renderProblems(modeler, example.querySelector('.problems'));

    modeler.get('canvas').zoom('fit-viewport');
  });


  /**
   * @param {any} modeler
   * @param {HTMLElement} parent
   */
  function renderProblems(modeler, parent) {
    const diagnostics = modeler.get('diagnostics');
    const canvasMarkers = modeler.get('diagnosticsCanvasMarkers');
    const eventBus = modeler.get('eventBus');

    parent.innerHTML = `
      <header>
        <span class="count"></span>
        <button type="button" class="toggle-markers"></button>
      </header>
      <ul></ul>
    `;

    const toggleButton = /** @type {HTMLButtonElement} */ (parent.querySelector('.toggle-markers'));
    const count = /** @type {HTMLElement} */ (parent.querySelector('.count'));
    const list = /** @type {HTMLElement} */ (parent.querySelector('ul'));

    toggleButton.addEventListener('click', () => canvasMarkers.toggle());

    const updateToggle = () => {
      toggleButton.textContent = canvasMarkers.isVisible() ? 'Hide markers' : 'Show markers';
    };

    const updateList = () => {
      const reports = diagnostics.get();

      count.textContent = `Problems (${ reports.length })`;

      list.replaceChildren(...reports.map(report => {
        const item = document.createElement('li');
        const button = document.createElement('button');
        const marker = document.createElement('span');
        const message = document.createElement('span');

        item.className = 'problem-row';
        marker.className = 'problem-marker';
        message.className = 'problem-message';

        render(html`
          <${ DiagnosticsMarker }
            severity=${ report.severity }
          />
        `, marker);

        message.innerHTML = `${ report.message } <span class="detail">${ report.source } · ${ report.id }</span>`;

        button.type = 'button';
        button.className = 'problem';
        button.addEventListener('click', () => diagnostics.show(report));

        button.append(marker, message);
        item.appendChild(button);

        return item;
      }));
    };

    eventBus.on('diagnosticsCanvasMarkers.toggle', updateToggle);
    eventBus.on('diagnostics.changed', updateList);

    updateToggle();
    updateList();
  }


  (singleStart ? it.only : it)('should integrate sources, markers and properties panel', inject(function(diagnostics) {

    // then
    expect(diagnostics.get({ source: 'naming' })).to.have.length(3);
    expect(diagnostics.get({ source: 'documentation' })).to.have.length(2);
    expect(diagnostics.get({ source: 'execution' })).to.have.length(1);

    expect(example.querySelectorAll('.problem')).to.have.length(6);
    expect(example.querySelectorAll('.problems .bjs-diagnostics-marker')).to.have.length(6);
    expect(example.querySelectorAll('.canvas .bjs-diagnostics-marker')).to.have.length(4);
    expect(example.querySelectorAll('.canvas .bjs-diagnostics-marker-info')).to.be.empty;
  }));


  it('should lay out problems below the diagram with aligned markers and messages', function() {

    // when
    const canvasBounds = example.querySelector('.canvas').getBoundingClientRect();
    const problemsBounds = example.querySelector('.problems').getBoundingClientRect();
    const markerBounds = example.querySelector('.problems .bjs-diagnostics-marker').getBoundingClientRect();
    const messageBounds = example.querySelector('.problem-message').getBoundingClientRect();

    // then
    expect(problemsBounds.top).to.be.at.least(canvasBounds.bottom);
    expect(problemsBounds.left).to.eql(canvasBounds.left);
    expect(markerBounds.right).to.be.at.most(messageBounds.left);
    expect(markerBounds.top + markerBounds.height / 2)
      .to.be.closeTo(messageBounds.top + messageBounds.height / 2, 1);
    expect(example.querySelectorAll('.problem-row button')).to.have.length(6);
    expect(example.querySelector('.problem .bjs-diagnostics-marker').getAttribute('aria-hidden')).to.eql('true');
  });


  it('should show problem', async function() {

    // when
    /** @type {HTMLElement} */ (example.querySelector('.problem')).click();

    await nextTick(50);

    // then
    expect(getBpmnJS().get('selection').get()).to.have.length(1);
    expect(example.querySelector('[data-entry-id="name"]').textContent).to.contain('Element must have a name');
  });


  it('should toggle markers', function() {

    // when
    /** @type {HTMLElement} */ (example.querySelector('.toggle-markers')).click();

    // then
    expect(example.querySelectorAll('.canvas .bjs-diagnostics-marker')).to.be.empty;
    expect(example.querySelectorAll('.problems .bjs-diagnostics-marker')).to.have.length(6);
    expect(example.querySelector('.toggle-markers').textContent).to.eql('Show markers');
  });

});

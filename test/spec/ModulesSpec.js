import { expect } from 'chai';

import sinon from 'sinon';

import BaseViewer from 'bpmn-js/lib/BaseViewer.js';
import CoreModule from 'bpmn-js/lib/core/index.js';

import {
  bootstrapBpmnJS,
  bootstrapModeler,
  inject
} from '../TestHelper.js';

import DiagnosticsCoreModule from 'bpmn-js-diagnostics/lib/core/index.js';
import DiagnosticsCanvasMarkersModule from 'bpmn-js-diagnostics/lib/canvas-markers/index.js';
import DiagnosticsPropertiesPanelModule from 'bpmn-js-diagnostics/lib/properties-panel/index.js';

import DiagnosticsModule from 'bpmn-js-diagnostics';

import diagramXML from '../fixtures/diagram.bpmn';


describe('modules', function() {

  it('should compose core and UI bridges', function() {
    expect(DiagnosticsModule.__depends__).to.eql([
      DiagnosticsCoreModule,
      DiagnosticsCanvasMarkersModule,
      DiagnosticsPropertiesPanelModule
    ]);
  });


  describe('without overlays and selection', function() {

    beforeEach(bootstrapBpmnJS(BaseViewer, diagramXML, {
      additionalModules: [
        CoreModule,
        DiagnosticsModule
      ]
    }));


    it('should collect and show reports', inject(function(diagnostics, diagnosticsCanvasMarkers, eventBus) {

      // given
      const spy = sinon.spy();

      eventBus.on('diagnostics.show', spy);

      // when
      diagnostics.set('a', [ { id: 'Task_1', message: 'foo', severity: 'error' } ]);
      diagnosticsCanvasMarkers.toggle(false);
      diagnosticsCanvasMarkers.toggle(true);
      diagnostics.show(diagnostics.get()[0]);

      // then
      expect(diagnostics.get()).to.have.length(1);
      expect(spy).to.have.been.calledOnce;
    }));

  });


  describe('with properties panel', function() {

    let setDiagnosticsSpy;

    beforeEach(bootstrapModeler(diagramXML, {
      additionalModules: [
        DiagnosticsModule,
        {
          propertiesPanel: [ 'value', { getEntryId: (element, path) => path.join('-') } ]
        }
      ]
    }));

    beforeEach(inject(function(eventBus) {
      setDiagnosticsSpy = sinon.spy();

      eventBus.on('propertiesPanel.setDiagnostics', setDiagnosticsSpy);
    }));


    it('should keep properties panel diagnostics if canvas markers are hidden', inject(
      function(diagnostics, diagnosticsCanvasMarkers, elementRegistry, overlays, selection) {

        // given
        selection.select(elementRegistry.get('Task_1'));

        diagnostics.set('a', [ { id: 'Task_1', path: [ 'name' ], message: 'a', severity: 'error' } ]);

        // when
        diagnosticsCanvasMarkers.toggle(false);
        selection.select(elementRegistry.get('Task_1'));

        // then
        expect(overlays.get({ type: 'diagnostics' })).to.be.empty;
        expect(setDiagnosticsSpy.lastCall.args[0].diagnostics).to.have.keys([ 'name' ]);
      }
    ));

  });

});

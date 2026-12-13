import { expect } from 'chai';

import sinon from 'sinon';

import {
  bootstrapModeler,
  getBpmnJS,
  inject
} from '../../TestHelper.js';

import DiagnosticsCanvasMarkersModule from 'bpmn-js-diagnostics/lib/canvas-markers/index.js';

import diagramXML from '../../fixtures/diagram.bpmn';


describe('canvas-markers/DiagnosticsCanvasMarkers', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsCanvasMarkersModule,
      {
        propertiesPanel: [ 'value', { getEntryId: () => 'name' } ]
      }
    ]
  }));

  function getMarkers(id) {
    return getBpmnJS().get('overlays').get({ element: id, type: 'diagnostics' }).map(overlay => overlay.html);
  }

  function getMarker(id) {
    const markers = getMarkers(id);

    expect(markers).to.have.length(1);

    return markers[0].querySelector('.bjs-diagnostics-marker');
  }


  it('should render marker with most severe report', inject(function(diagnostics) {

    // when
    diagnostics.set('a', [
      { id: 'Task_1', message: 'warning', severity: 'warning' },
      { id: 'Task_2', message: 'info', severity: 'info' }
    ]);

    diagnostics.set('b', [
      { id: 'Task_1', message: 'error', severity: 'error' }
    ]);

    // then
    const marker = getMarker('Task_1');

    expect(marker.classList.contains('bjs-diagnostics-marker-error')).to.be.true;
    expect(marker.parentElement.title).to.eql('warning\nerror');

    expect(getMarkers('StartEvent_1')).to.be.empty;
  }));


  it('should not render marker for info reports only', inject(function(diagnostics) {

    // when
    diagnostics.set('a', [
      { id: 'Task_2', message: 'info', severity: 'info' }
    ]);

    // then
    expect(getMarkers('Task_2')).to.be.empty;
    expect(diagnostics.get()).to.have.length(1);
  }));


  it('should render warning marker for info and warning reports', inject(function(diagnostics) {

    // when
    diagnostics.set('a', [
      { id: 'Task_2', message: 'info', severity: 'info' },
      { id: 'Task_2', message: 'warning', severity: 'warning' }
    ]);

    // then
    const marker = getMarker('Task_2');

    expect(marker.classList.contains('bjs-diagnostics-marker-warning')).to.be.true;
    expect(marker.parentElement.title).to.eql('warning');
  }));


  it('should remove markers', inject(function(diagnostics) {

    // given
    diagnostics.set('a', [ { id: 'Task_1', message: 'error', severity: 'error' } ]);

    // when
    diagnostics.set('a', []);

    // then
    expect(getMarkers('Task_1')).to.be.empty;
  }));


  it('should not render marker for root element', inject(function(diagnostics, overlays) {

    // when
    diagnostics.set('a', [ { id: 'Collaboration_1', message: 'error', severity: 'error' } ]);

    // then
    expect(overlays.get({ type: 'diagnostics' })).to.be.empty;
  }));


  it('should render process marker on participant', inject(function(diagnostics) {

    // when
    diagnostics.set('a', [ { id: 'Process_1', message: 'error', severity: 'error' } ]);

    // then
    expect(getMarker('Participant_1')).to.exist;
  }));


  it('should ignore unknown elements', inject(function(diagnostics, overlays) {

    // when
    diagnostics.set('a', [
      { id: 'Unknown', message: 'error', severity: 'error' },
      { message: 'diagram', severity: 'error' }
    ]);

    // then
    expect(overlays.get({ type: 'diagnostics' })).to.be.empty;
  }));


  describe('visibility', function() {

    it('should be visible by default', inject(function(diagnosticsCanvasMarkers) {
      expect(diagnosticsCanvasMarkers.isVisible()).to.be.true;
    }));


    it('should flip visibility', inject(function(diagnosticsCanvasMarkers) {

      // when
      const hidden = diagnosticsCanvasMarkers.toggle();

      // then
      expect(hidden).to.be.false;
      expect(diagnosticsCanvasMarkers.isVisible()).to.be.false;

      // when
      const shown = diagnosticsCanvasMarkers.toggle();

      // then
      expect(shown).to.be.true;
      expect(diagnosticsCanvasMarkers.isVisible()).to.be.true;
    }));


    it('should force visibility', inject(function(diagnosticsCanvasMarkers) {

      // when
      const forcedHidden = [ diagnosticsCanvasMarkers.toggle(false), diagnosticsCanvasMarkers.toggle(false) ];

      // then
      expect(forcedHidden).to.eql([ false, false ]);
      expect(diagnosticsCanvasMarkers.isVisible()).to.be.false;

      // when
      const forcedShown = [ diagnosticsCanvasMarkers.toggle(true), diagnosticsCanvasMarkers.toggle(true) ];

      // then
      expect(forcedShown).to.eql([ true, true ]);
      expect(diagnosticsCanvasMarkers.isVisible()).to.be.true;
    }));


    it('should fire <diagnosticsCanvasMarkers.toggle> on change', inject(function(diagnosticsCanvasMarkers, eventBus) {

      // given
      const spy = sinon.spy();

      eventBus.on('diagnosticsCanvasMarkers.toggle', spy);

      // when
      diagnosticsCanvasMarkers.toggle(false);
      diagnosticsCanvasMarkers.toggle(false);
      diagnosticsCanvasMarkers.toggle(true);

      // then
      expect(spy).to.have.been.calledTwice;
      expect(spy.getCall(0).args[0]).to.include({ visible: false });
      expect(spy.getCall(1).args[0]).to.include({ visible: true });
    }));


    describe('markers', function() {

      beforeEach(inject(function(diagnostics) {
        diagnostics.set('a', [ { id: 'Task_1', message: 'a', severity: 'error' } ]);
        diagnostics.set('b', [ { id: 'Task_2', message: 'b', severity: 'warning' } ]);
      }));


      it('should hide markers', inject(function(diagnosticsCanvasMarkers, overlays) {

        // when
        diagnosticsCanvasMarkers.toggle(false);

        // then
        expect(overlays.get({ type: 'diagnostics' })).to.be.empty;
      }));


      it('should show markers', inject(function(diagnosticsCanvasMarkers) {

        // given
        diagnosticsCanvasMarkers.toggle(false);

        // when
        diagnosticsCanvasMarkers.toggle(true);

        // then
        expect(getMarkers('Task_1')).to.have.length(1);
        expect(getMarkers('Task_2')).to.have.length(1);
      }));


      it('should not render markers while hidden', inject(function(diagnostics, diagnosticsCanvasMarkers, overlays) {

        // given
        diagnosticsCanvasMarkers.toggle(false);

        // when
        diagnostics.set('a', [ { id: 'StartEvent_1', message: 'a', severity: 'error' } ]);

        // then
        expect(overlays.get({ type: 'diagnostics' })).to.be.empty;
      }));

    });

  });


  it('should show most severe report on click', inject(function(diagnostics, elementRegistry, selection) {

    // given
    diagnostics.set('a', [
      { id: 'Task_1', message: 'warning', severity: 'warning' },
      { id: 'Task_1', message: 'error', severity: 'error' }
    ]);

    const showSpy = sinon.spy(diagnostics, 'show');

    // when
    getMarker('Task_1').parentElement.click();

    // then
    expect(showSpy).to.have.been.calledOnce;
    expect(showSpy.getCall(0).args[0]).to.include({ message: 'error', source: 'a' });

    expect(selection.get()).to.eql([ elementRegistry.get('Task_1') ]);
  }));


  it('should be keyboard operable', inject(function(diagnostics) {

    // given
    diagnostics.set('a', [ { id: 'Task_1', message: 'error', severity: 'error' } ]);

    const showSpy = sinon.spy(diagnostics, 'show');

    const marker = getMarker('Task_1').parentElement;

    // when
    marker.focus();

    // then
    expect(marker.tagName).to.eql('BUTTON');
    expect(marker.type).to.eql('button');
    expect(marker.getAttribute('aria-label')).to.eql('error');
    expect(document.activeElement).to.equal(marker);

    // when
    // activation via Enter / Space dispatches a click on native buttons
    marker.click();

    // then
    expect(showSpy).to.have.been.calledOnce;
  }));


  it('should re-render on import', async function() {

    // given
    const modeler = getBpmnJS();

    modeler.get('diagnostics').set('a', [ { id: 'Task_1', message: 'error', severity: 'error' } ]);

    const { xml } = await modeler.saveXML();

    // when
    await modeler.importXML(xml);

    // then
    expect(getMarkers('Task_1')).to.have.length(1);
  });


  it('should not load properties panel bridge', inject(function(diagnostics, elementRegistry, eventBus, injector, selection) {

    // given
    const spy = sinon.spy();

    eventBus.on('propertiesPanel.setDiagnostics', spy);

    selection.select(elementRegistry.get('Task_1'));

    // when
    diagnostics.set('a', [
      { id: 'Task_1', path: [ 'name' ], message: 'foo', severity: 'error' }
    ]);

    // then
    expect(injector.get('diagnosticsPropertiesPanel', false)).not.to.exist;
    expect(spy).not.to.have.been.called;
  }));

});


describe('canvas-markers/DiagnosticsCanvasMarkers - config', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsCanvasMarkersModule
    ],
    diagnosticsCanvasMarkers: {
      visible: false
    }
  }));


  it('should hide markers until shown', inject(function(diagnostics, diagnosticsCanvasMarkers, overlays) {

    // given
    diagnostics.set('a', [ { id: 'Task_1', message: 'a', severity: 'error' } ]);

    // assume
    expect(diagnosticsCanvasMarkers.isVisible()).to.be.false;
    expect(overlays.get({ type: 'diagnostics' })).to.be.empty;

    // when
    diagnosticsCanvasMarkers.toggle(true);

    // then
    expect(overlays.get({ element: 'Task_1', type: 'diagnostics' })).to.have.length(1);
  }));

});

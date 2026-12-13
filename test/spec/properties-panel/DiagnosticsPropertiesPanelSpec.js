import { expect } from 'chai';

import sinon from 'sinon';

import TestContainer from 'mocha-test-container-support';

import {
  BpmnPropertiesPanelModule,
  BpmnPropertiesProviderModule
} from 'bpmn-js-properties-panel';

import {
  bootstrapModeler,
  inject,
  nextTick
} from '../../TestHelper.js';

import DiagnosticsPropertiesPanelModule from 'bpmn-js-diagnostics/lib/properties-panel/index.js';

import diagramXML from '../../fixtures/diagram.bpmn';


describe('properties-panel/DiagnosticsPropertiesPanel', function() {

  let setDiagnosticsSpy;

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsPropertiesPanelModule,
      {
        propertiesPanel: [ 'value', {
          getEntryId(element, path) {
            return path[0] === 'unresolvable' ? null : path.join('-');
          }
        } ]
      }
    ]
  }));

  beforeEach(inject(function(eventBus) {
    setDiagnosticsSpy = sinon.spy();

    eventBus.on('propertiesPanel.setDiagnostics', setDiagnosticsSpy);
  }));

  function lastDiagnostics() {
    return setDiagnosticsSpy.lastCall.args[0].diagnostics;
  }

  function select(id) {
    return inject(function(elementRegistry, selection) {
      selection.select(elementRegistry.get(id));
    })();
  }


  it('should set diagnostics on <diagnostics.changed>', inject(function(diagnostics) {

    // given
    select('Task_1');

    // when
    diagnostics.set('a', [
      { id: 'Task_1', path: [ 'name' ], message: 'name', severity: 'error' },
      { id: 'Task_2', path: [ 'name' ], message: 'other', severity: 'error' }
    ]);

    // then
    expect(lastDiagnostics()).to.eql({
      name: [ { severity: 'error', message: 'name' } ]
    });
  }));


  it('should set diagnostics on <selection.changed>', inject(function(diagnostics) {

    // given
    diagnostics.set('a', [
      { id: 'Task_1', path: [ 'name' ], message: 'one', severity: 'error' },
      { id: 'Task_2', path: [ 'name' ], message: 'two', severity: 'warning' }
    ]);

    // when
    select('Task_2');

    // then
    expect(lastDiagnostics()).to.eql({
      name: [ { severity: 'warning', message: 'two' } ]
    });
  }));


  it('should use root element if nothing is selected', inject(function(diagnostics) {

    // when
    diagnostics.set('a', [
      { id: 'Collaboration_1', path: [ 'documentation' ], message: 'root', severity: 'info' }
    ]);

    // then
    expect(lastDiagnostics()).to.eql({
      documentation: [ { severity: 'info', message: 'root' } ]
    });
  }));


  it('should use label target', inject(function(diagnostics) {

    // given
    diagnostics.set('a', [
      { id: 'StartEvent_1', path: [ 'name' ], message: 'name', severity: 'error' }
    ]);

    // when
    select('StartEvent_1_label');

    // then
    expect(lastDiagnostics()).to.have.keys([ 'name' ]);
  }));


  it('should include process reports for participant', inject(function(diagnostics) {

    // given
    diagnostics.set('a', [
      { id: 'Process_1', path: [ 'isExecutable' ], message: 'process', severity: 'error' }
    ]);

    // when
    select('Participant_1');

    // then
    expect(lastDiagnostics()).to.have.keys([ 'isExecutable' ]);
  }));


  it('should merge sources and reports per entry', inject(function(diagnostics) {

    // given
    select('Task_1');

    // when
    diagnostics.set('a', [ { id: 'Task_1', path: [ 'name' ], message: 'a', severity: 'error' } ]);
    diagnostics.set('b', [ { id: 'Task_1', path: [ 'name' ], message: 'b', severity: 'warning' } ]);

    // then
    expect(lastDiagnostics()).to.eql({
      name: [
        { severity: 'error', message: 'a' },
        { severity: 'warning', message: 'b' }
      ]
    });
  }));


  it('should prefer <propertiesPanel.message>', inject(function(diagnostics) {

    // given
    select('Task_1');

    // when
    diagnostics.set('a', [
      {
        id: 'Task_1',
        path: [ 'name' ],
        message: 'Task <Task_1> has no name',
        severity: 'error',
        propertiesPanel: { message: 'Must be defined.' }
      }
    ]);

    // then
    expect(lastDiagnostics()).to.eql({
      name: [ { severity: 'error', message: 'Must be defined.' } ]
    });
  }));


  it('should not load canvas markers bridge', inject(function(diagnostics, injector, overlays) {

    // given
    select('Task_1');

    // when
    diagnostics.set('a', [
      { id: 'Task_1', path: [ 'name' ], message: 'foo', severity: 'error' }
    ]);

    // then
    expect(lastDiagnostics()).to.have.keys([ 'name' ]);

    expect(injector.get('diagnosticsCanvasMarkers', false)).not.to.exist;
    expect(overlays.get({ type: 'diagnostics' })).to.be.empty;
  }));


  describe('entry id resolution', function() {

    beforeEach(function() {
      select('Task_1');
    });


    it('should prefer resolved entry ids', inject(function(diagnostics) {

      // when
      diagnostics.set('a', [
        {
          id: 'Task_1',
          path: [ 'name' ],
          message: 'a',
          severity: 'error',
          propertiesPanel: { entryIds: [ 'fallback' ] }
        }
      ]);

      // then
      expect(lastDiagnostics()).to.have.keys([ 'name' ]);
    }));


    it('should resolve all <paths>', inject(function(diagnostics) {

      // when
      diagnostics.set('a', [
        { id: 'Task_1', paths: [ [ 'name' ], [ 'documentation' ] ], message: 'a', severity: 'error' }
      ]);

      // then
      expect(lastDiagnostics()).to.have.keys([ 'name', 'documentation' ]);
    }));


    it('should fall back to <propertiesPanel.entryIds> if any path is unresolved', inject(function(diagnostics) {

      // when
      diagnostics.set('a', [
        {
          id: 'Task_1',
          paths: [ [ 'name' ], [ 'unresolvable' ] ],
          message: 'a',
          severity: 'error',
          propertiesPanel: { entryIds: [ 'fallback' ] }
        }
      ]);

      // then
      expect(lastDiagnostics()).to.have.keys([ 'fallback' ]);
    }));


    it('should fall back to <propertiesPanel.entryIds> without path', inject(function(diagnostics) {

      // when
      diagnostics.set('a', [
        {
          id: 'Task_1',
          message: 'a',
          severity: 'error',
          propertiesPanel: { entryIds: [ 'fallback' ] }
        }
      ]);

      // then
      expect(lastDiagnostics()).to.have.keys([ 'fallback' ]);
    }));


    it('should skip report without entry', inject(function(diagnostics) {

      // when
      diagnostics.set('a', [
        { id: 'Task_1', path: [ 'unresolvable' ], message: 'a', severity: 'error' }
      ]);

      // then
      expect(lastDiagnostics()).to.eql({});
    }));

  });


  describe('show entry', function() {

    let showEntrySpy;

    beforeEach(inject(function(eventBus) {
      showEntrySpy = sinon.spy();

      eventBus.on('propertiesPanel.showEntry', showEntrySpy);
    }));


    it('should show entry resolved by properties panel', async function() {

      // given
      let getEntryIdSpy;

      await inject(function(propertiesPanel) {
        getEntryIdSpy = sinon.spy(propertiesPanel, 'getEntryId');
      })();

      // when
      await inject(function(diagnostics) {
        diagnostics.show({
          id: 'Task_1',
          path: [ 'name' ],
          message: 'foo',
          severity: 'error',
          propertiesPanel: { entryIds: [ 'fallback' ] }
        });
      })();

      await nextTick();

      // then
      await inject(function(elementRegistry) {
        expect(getEntryIdSpy).to.have.been.calledWith(elementRegistry.get('Task_1'), [ 'name' ]);
      })();

      expect(showEntrySpy).to.have.been.calledOnce;
      expect(showEntrySpy.getCall(0).args[0].id).to.eql('name');
    });


    it('should show last entry from <propertiesPanel.entryIds>', async function() {

      // when
      await inject(function(diagnostics) {
        diagnostics.show({
          id: 'Task_1',
          message: 'foo',
          severity: 'error',
          propertiesPanel: { entryIds: [ 'a', 'b' ] }
        });
      })();

      await nextTick();

      // then
      expect(showEntrySpy).to.have.been.calledOnce;
      expect(showEntrySpy.getCall(0).args[0].id).to.eql('b');
    });


    it('should not show entry if none', async function() {

      // when
      await inject(function(diagnostics) {
        diagnostics.show({ id: 'Task_1', path: [ 'unresolvable' ], message: 'foo', severity: 'error' });
      })();

      await nextTick();

      // then
      expect(showEntrySpy).not.to.have.been.called;
    });


    it('should show entry after selection', async function() {

      // given
      let selectionOnShowEntry, task;

      await inject(function(elementRegistry, eventBus, selection) {
        task = elementRegistry.get('Task_1');

        eventBus.on('propertiesPanel.showEntry', () => {
          selectionOnShowEntry = selection.get();
        });
      })();

      // when
      await inject(function(diagnostics) {
        diagnostics.show({ id: 'Task_1', path: [ 'name' ], message: 'foo', severity: 'error' });
      })();

      await nextTick();

      // then
      expect(selectionOnShowEntry).to.eql([ task ]);
    });

  });

});


describe('properties-panel/DiagnosticsPropertiesPanel - no properties panel', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsPropertiesPanelModule
    ]
  }));


  it('should not fire <propertiesPanel.*>', async function() {

    // given
    let fireSpy;

    await inject(function(diagnostics, elementRegistry, eventBus, selection) {
      fireSpy = sinon.spy(eventBus, 'fire');

      selection.select(elementRegistry.get('Task_1'));

      // when
      diagnostics.set('a', [
        {
          id: 'Task_1',
          path: [ 'name' ],
          message: 'foo',
          severity: 'error',
          propertiesPanel: { entryIds: [ 'name' ] }
        }
      ]);

      diagnostics.show(diagnostics.get()[0]);

      selection.select(elementRegistry.get('Task_2'));
    })();

    await nextTick();

    // then
    const types = fireSpy.getCalls().map(call => {
      const [ type ] = call.args;

      return typeof type === 'string' ? type : type.type;
    });

    expect(types).to.include('diagnostics.show');
    expect(types.filter(type => /^propertiesPanel\./.test(type))).to.be.empty;
  });

});


describe('properties-panel/DiagnosticsPropertiesPanel - integration', function() {

  let propertiesPanelParent;

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsPropertiesPanelModule,
      BpmnPropertiesPanelModule,
      BpmnPropertiesProviderModule
    ]
  }));

  beforeEach(function() {
    propertiesPanelParent = document.createElement('div');

    TestContainer.get(this).appendChild(propertiesPanelParent);

    return inject(function(propertiesPanel) {
      propertiesPanel.attachTo(propertiesPanelParent);
    })();
  });


  it('should show diagnostic in properties panel', async function() {

    // given
    await inject(function(diagnostics) {
      diagnostics.set('my-linter', [
        {
          id: 'Task_1',
          path: [ 'documentation' ],
          message: 'Documentation is missing',
          severity: 'warning'
        }
      ]);

      // when
      diagnostics.show(diagnostics.get()[0]);
    })();

    await nextTick(50);

    // then
    const entry = propertiesPanelParent.querySelector('[data-entry-id="documentation"]');

    expect(entry, 'documentation entry').to.exist;
    expect(entry.textContent).to.contain('Documentation is missing');
  });

});

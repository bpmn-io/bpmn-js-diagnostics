import { expect } from 'chai';

import sinon from 'sinon';

import { Injector } from 'didi';

import EventBus from 'diagram-js/lib/core/EventBus.js';
import ElementRegistry from 'diagram-js/lib/core/ElementRegistry.js';

import {
  bootstrapModeler,
  inject
} from '../../TestHelper.js';

import DiagnosticsCoreModule from 'bpmn-js-diagnostics/lib/core/index.js';

import diagramXML from '../../fixtures/diagram.bpmn';


describe('core/DiagnosticsNavigation', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsCoreModule
    ]
  }));


  it('should navigate on <diagnostics.show>', inject(function(diagnostics, diagnosticsNavigation, elementRegistry) {

    // given
    const navigateSpy = sinon.spy(diagnosticsNavigation, 'navigate');

    // when
    diagnostics.show({ id: 'Task_1', message: 'foo', severity: 'error' });

    // then
    expect(navigateSpy).to.have.been.calledOnceWith(elementRegistry.get('Task_1'));
  }));


  it('should select and scroll to element', inject(function(diagnostics, canvas, elementRegistry, selection) {

    // given
    const scrollSpy = sinon.spy(canvas, 'scrollToElement');

    const task = elementRegistry.get('Task_1');

    // when
    diagnostics.show({ id: 'Task_1', message: 'foo', severity: 'error' });

    // then
    expect(selection.get()).to.eql([ task ]);
    expect(scrollSpy).to.have.been.calledWith(task);
  }));


  it('should select participant for process', inject(function(diagnostics, elementRegistry, selection) {

    // when
    diagnostics.show({ id: 'Process_1', message: 'foo', severity: 'error' });

    // then
    expect(selection.get()).to.eql([ elementRegistry.get('Participant_1') ]);
  }));


  it('should deselect for root element', inject(function(diagnostics, elementRegistry, selection) {

    // given
    selection.select(elementRegistry.get('Task_1'));

    // when
    diagnostics.show({ id: 'Collaboration_1', message: 'foo', severity: 'error' });

    // then
    expect(selection.get()).to.be.empty;
  }));


  it('should ignore unknown element', inject(function(diagnostics, canvas, elementRegistry, selection) {

    // given
    const task = elementRegistry.get('Task_1');

    selection.select(task);

    const scrollSpy = sinon.spy(canvas, 'scrollToElement');

    // when
    diagnostics.show({ id: 'Unknown', message: 'foo', severity: 'error' });

    // then
    expect(selection.get()).to.eql([ task ]);
    expect(scrollSpy).not.to.have.been.called;
  }));

});


describe('core/DiagnosticsNavigation - headless', function() {

  it('should not navigate without canvas and selection', function() {

    // given
    const injector = new Injector([
      {
        config: [ 'value', {} ],
        eventBus: [ 'type', EventBus ],
        elementRegistry: [ 'type', ElementRegistry ]
      },
      DiagnosticsCoreModule
    ]);

    injector.init();

    const navigation = injector.get('diagnosticsNavigation');

    // then
    expect(() => navigation.navigate({ id: 'Task_1' })).not.to.throw();
  });

});

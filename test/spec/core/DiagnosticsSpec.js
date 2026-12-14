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


describe('core/Diagnostics', function() {

  beforeEach(bootstrapModeler(diagramXML, {
    additionalModules: [
      DiagnosticsCoreModule
    ]
  }));


  describe('#set', function() {

    it('should set reports of source', inject(function(diagnostics) {

      // given
      const report = { id: 'Task_1', message: 'foo', severity: 'error' };

      // when
      diagnostics.set('a', [ report ]);

      // then
      expect(diagnostics.get()).to.eql([
        { id: 'Task_1', message: 'foo', severity: 'error', source: 'a' }
      ]);

      // input is not mutated
      expect(report).not.to.have.property('source');
    }));


    it('should replace only reports of the source', inject(function(diagnostics) {

      // given
      diagnostics.set('a', [ { id: 'Task_1', message: 'a1', severity: 'error' } ]);
      diagnostics.set('b', [ { id: 'Task_2', message: 'b1', severity: 'warning' } ]);

      // when
      diagnostics.set('a', [ { id: 'Task_2', message: 'a2', severity: 'info' } ]);

      // then
      expect(diagnostics.get().map(r => r.message)).to.have.members([ 'a2', 'b1' ]);
    }));


    it('should clear reports of the source', inject(function(diagnostics) {

      // given
      diagnostics.set('a', [ { id: 'Task_1', message: 'a1', severity: 'error' } ]);
      diagnostics.set('b', [ { id: 'Task_2', message: 'b1', severity: 'warning' } ]);

      // when
      diagnostics.set('a', []);

      // then
      expect(diagnostics.get().map(r => r.message)).to.eql([ 'b1' ]);
    }));


    it('should fire <diagnostics.changed>', inject(function(diagnostics, eventBus) {

      // given
      const spy = sinon.spy();

      eventBus.on('diagnostics.changed', spy);

      // when
      diagnostics.set('a', []);

      // then
      expect(spy).to.have.been.calledOnce;
      expect(spy.getCall(0).args[0].sources).to.eql([ 'a' ]);
    }));


    it('should validate input', inject(function(diagnostics) {
      expect(() => diagnostics.set('', [])).to.throw(/<source>/);
      expect(() => diagnostics.set('a', null)).to.throw(/<reports>/);
      expect(() => diagnostics.set(null)).to.throw(/<source>/);
      expect(() => diagnostics.set({ '': [] })).to.throw(/<source>/);
    }));


    describe('multiple sources', function() {

      it('should set reports of several sources', inject(function(diagnostics, eventBus) {

        // given
        const spy = sinon.spy();

        diagnostics.set('c', [ { id: 'Task_1', message: 'c1', severity: 'error' } ]);

        eventBus.on('diagnostics.changed', spy);

        // when
        diagnostics.set({
          a: [ { id: 'Task_1', message: 'a1', severity: 'error' } ],
          b: [ { id: 'Task_2', message: 'b1', severity: 'warning' } ]
        });

        // then
        expect(diagnostics.get().map(r => r.message)).to.have.members([ 'a1', 'b1', 'c1' ]);

        expect(spy).to.have.been.calledOnce;
        expect(spy.getCall(0).args[0].sources).to.eql([ 'a', 'b' ]);
      }));


      it('should clear sources with empty reports', inject(function(diagnostics) {

        // given
        diagnostics.set({
          a: [ { id: 'Task_1', message: 'a1', severity: 'error' } ],
          b: [ { id: 'Task_2', message: 'b1', severity: 'warning' } ]
        });

        // when
        diagnostics.set({ a: [] });

        // then
        expect(diagnostics.get().map(r => r.message)).to.eql([ 'b1' ]);
      }));


      it('should change nothing on invalid input', inject(function(diagnostics, eventBus) {

        // given
        const spy = sinon.spy();

        diagnostics.set('a', [ { id: 'Task_1', message: 'a1', severity: 'error' } ]);

        eventBus.on('diagnostics.changed', spy);

        // when
        expect(() => diagnostics.set({
          a: [],
          b: null
        })).to.throw(/<reports>/);

        // then
        expect(diagnostics.get().map(r => r.message)).to.eql([ 'a1' ]);
        expect(spy).not.to.have.been.called;
      }));

    });

  });


  describe('#get', function() {

    beforeEach(inject(function(diagnostics) {
      diagnostics.set('a', [
        { id: 'Task_1', message: 'a1', severity: 'error' },
        { id: 'Task_2', message: 'a2', severity: 'error' }
      ]);

      diagnostics.set('b', [
        { id: 'Task_1', message: 'b1', severity: 'warning' }
      ]);
    }));


    it('should get all', inject(function(diagnostics) {
      expect(diagnostics.get().map(r => r.message)).to.eql([ 'a1', 'a2', 'b1' ]);
    }));


    it('should filter by source', inject(function(diagnostics) {
      expect(diagnostics.get({ source: 'b' }).map(r => r.message)).to.eql([ 'b1' ]);
      expect(diagnostics.get({ source: 'unknown' })).to.eql([]);
    }));


    it('should filter by id', inject(function(diagnostics) {
      expect(diagnostics.get({ id: 'Task_1' }).map(r => r.message)).to.eql([ 'a1', 'b1' ]);
    }));


    it('should filter by source and id', inject(function(diagnostics) {
      expect(diagnostics.get({ source: 'a', id: 'Task_1' }).map(r => r.message)).to.eql([ 'a1' ]);
    }));


    it('should retain reports without id', inject(function(diagnostics) {

      // given
      const report = { message: 'diagram', severity: 'warning' };

      // when
      diagnostics.set('c', [ report ]);

      // then
      expect(diagnostics.get({ source: 'c' })).to.eql([ { ...report, source: 'c' } ]);
      expect(diagnostics.get().map(r => r.message)).to.include('diagram');
    }));

  });


  describe('#show', function() {

    it('should fire <diagnostics.show>', inject(function(diagnostics, elementRegistry, eventBus) {

      // given
      const spy = sinon.spy();

      eventBus.on('diagnostics.show', spy);

      const report = { id: 'Task_1', message: 'foo', severity: 'error' };

      // when
      diagnostics.show(report);

      // then
      expect(spy).to.have.been.calledOnce;
      expect(spy.getCall(0).args[0].report).to.equal(report);
      expect(spy.getCall(0).args[0].element).to.equal(elementRegistry.get('Task_1'));
    }));


    it('should resolve process to participant', inject(function(diagnostics, elementRegistry, eventBus) {

      // given
      const spy = sinon.spy();

      eventBus.on('diagnostics.show', spy);

      // when
      diagnostics.show({ id: 'Process_1', message: 'foo', severity: 'error' });

      // then
      expect(spy.getCall(0).args[0].element).to.equal(elementRegistry.get('Participant_1'));
    }));


    it('should fire for unknown element', inject(function(diagnostics, eventBus) {

      // given
      const spy = sinon.spy();

      eventBus.on('diagnostics.show', spy);

      // when
      diagnostics.show({ id: 'Unknown', message: 'foo', severity: 'error' });

      // then
      expect(spy).to.have.been.calledOnce;
      expect(spy.getCall(0).args[0].element).not.to.exist;
    }));


    it('should show report without id', inject(function(diagnostics, eventBus) {

      // given
      const spy = sinon.spy();
      const report = { message: 'diagram', severity: 'warning' };

      eventBus.on('diagnostics.show', spy);

      // when
      diagnostics.show(report);

      // then
      expect(spy).to.have.been.calledOnce;
      expect(spy.getCall(0).args[0]).to.include({ report, element: undefined });
    }));

  });

});


describe('core/Diagnostics - headless', function() {

  let injector;

  beforeEach(function() {
    injector = new Injector([
      {
        config: [ 'value', {} ],
        eventBus: [ 'type', EventBus ],
        elementRegistry: [ 'type', ElementRegistry ]
      },
      DiagnosticsCoreModule
    ]);

    injector.init();
  });


  it('should collect reports', function() {

    // given
    const diagnostics = injector.get('diagnostics');

    // when
    diagnostics.set('a', [ { id: 'Task_1', message: 'foo', severity: 'error' } ]);

    // then
    expect(diagnostics.get()).to.eql([
      { id: 'Task_1', message: 'foo', severity: 'error', source: 'a' }
    ]);
  });


  it('should only fire <diagnostics.show>', function() {

    // given
    const element = { id: 'Task_1' };

    sinon.stub(injector.get('elementRegistry'), 'get').returns(element);

    const fireSpy = sinon.spy(injector.get('eventBus'), 'fire');

    const report = { id: 'Task_1', message: 'foo', severity: 'error' };

    // when
    injector.get('diagnostics').show(report);

    // then
    expect(fireSpy).to.have.been.calledOnce;
    expect(fireSpy.getCall(0).args[0]).to.eql('diagnostics.show');
    expect(fireSpy.getCall(0).args[1]).to.eql({ report, element });
  });


  it('should not load UI bridges', function() {
    expect(injector.get('diagnosticsCanvasMarkers', false)).not.to.exist;
    expect(injector.get('diagnosticsPropertiesPanel', false)).not.to.exist;
  });

});

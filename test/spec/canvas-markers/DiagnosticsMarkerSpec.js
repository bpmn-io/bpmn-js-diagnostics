import { expect } from 'chai';

import TestContainer from 'mocha-test-container-support';

import {
  html,
  render
} from 'diagram-js/lib/ui/index.js';

import DiagnosticsMarker from 'bpmn-js-diagnostics/lib/canvas-markers/DiagnosticsMarker.js';

import { insertCSS } from '../../TestHelper.js';

insertCSS('styling.css', `
  .bjs-styling {
    padding: 20px 24px;
    font-family: sans-serif;
    color: #22242a;
    background: #fff;
  }

  .bjs-styling h2 {
    font-size: 15px;
    margin: 0 0 4px;
  }

  .bjs-styling .intro {
    color: #666;
    font-size: 12px;
    margin: 0 0 20px;
    max-width: 640px;
  }

  .bjs-styling table {
    border-collapse: collapse;
  }

  .bjs-styling th {
    text-align: left;
    font-size: 11px;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: .04em;
    color: #888;
    padding: 0 20px 8px 0;
  }

  .bjs-styling td {
    padding: 10px 20px 10px 0;
    border-top: 1px solid #eee;
    vertical-align: middle;
  }

  .bjs-styling .swatch {
    display: inline-block;
    width: 16px;
    height: 16px;
    border-radius: 4px;
    vertical-align: middle;
    margin-right: 8px;
  }

  .bjs-styling .severity {
    font-weight: 600;
    font-size: 13px;
  }

  .bjs-styling .value {
    font-family: monospace;
    font-size: 12px;
    color: #444;
  }

  .bjs-styling .badge {
    display: inline-flex;
  }

  .bjs-styling .badge-14 { --bjs-diagnostics-marker-size: 14px; }
  .bjs-styling .badge-18 { --bjs-diagnostics-marker-size: 18px; }
  .bjs-styling .badge-24 { --bjs-diagnostics-marker-size: 24px; }
`);

const singleStart = window.__env__ && window.__env__.SINGLE_START === 'styles';

const SEVERITIES = [
  { severity: 'error', label: 'Error' },
  { severity: 'warning', label: 'Warning' },
  { severity: 'info', label: 'Info' }
];

const SIZES = [ 14, 18, 24 ];


describe('canvas-markers/DiagnosticsMarker', function() {

  let container;

  beforeEach(function() {
    container = TestContainer.get(this);
  });


  /**
   * @param {string} severity
   * @param {number} size
   *
   * @return {HTMLElement}
   */
  function badge(severity, size) {
    const el = document.createElement('span');

    el.className = `badge badge-${ size }`;

    render(html`
      <${ DiagnosticsMarker }
        severity=${ severity }
      />
    `, el);

    return el;
  }

  /**
   * @param {string} rgb
   *
   * @return {string}
   */
  function rgbToHex(rgb) {
    const match = rgb.match(/\d+/g);

    if (!match) {
      return rgb;
    }

    return '#' + match.slice(0, 3)
      .map(n => parseInt(n, 10).toString(16).padStart(2, '0'))
      .join('');
  }

  function stylingExample() {
    const board = document.createElement('div');

    board.className = 'bjs-styling bio-theme-parent';
    board.innerHTML = `
      <h2>Diagnostics markers &mdash; colors &amp; glyphs</h2>
      <p class="intro">
        Canvas markers as rendered by the library. The marker scales via the
        <code>--bjs-diagnostics-marker-size</code> custom property &mdash;
        shown here at 14px, 18px and 24px.
      </p>
      <table>
        <thead>
          <tr>
            <th>Severity</th>
            <th>Color</th>
            ${ SIZES.map(size => `<th>${ size }px</th>`).join('') }
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    `;

    const tbody = /** @type {HTMLElement} */ (board.querySelector('tbody'));

    SEVERITIES.forEach(({ severity, label }) => {
      const row = document.createElement('tr');

      row.innerHTML = `
        <td class="severity">${ label }</td>
        <td class="color"></td>
        ${ SIZES.map(size => `<td class="s${ size }"></td>`).join('') }
      `;

      SIZES.forEach(size => {
        row.querySelector(`.s${ size }`).appendChild(badge(severity, size));
      });

      tbody.appendChild(row);
    });

    container.appendChild(board);

    // read back the actual rendered color
    SEVERITIES.forEach((_, index) => {
      const row = tbody.children[ index ];
      const marker = row.querySelector('.bjs-diagnostics-marker');
      const color = window.getComputedStyle(marker).backgroundColor;

      row.querySelector('.color').innerHTML =
        `<span class="swatch" style="background:${ color }"></span>` +
        `<span class="value">${ rgbToHex(color) }</span>`;
    });

    return board;
  }


  it('should render non-interactive badge', function() {

    // when
    render(html`<${ DiagnosticsMarker } severity="warning" />`, container);

    // then
    const marker = container.querySelector('.bjs-diagnostics-marker');

    expect(marker.tagName).to.eql('SPAN');
    expect(marker.getAttribute('aria-hidden')).to.eql('true');
    expect(marker.classList.contains('bjs-diagnostics-marker-warning')).to.be.true;
    expect(marker.classList.contains('bio-theme-parent')).to.be.true;
    expect(marker.querySelector('svg')).to.exist;
    expect(container.querySelector('button')).not.to.exist;
  });


  (singleStart ? it.only : it)('should render severities and sizes', function() {

    // when
    const board = stylingExample();

    // then
    const markers = board.querySelectorAll('span.bjs-diagnostics-marker[aria-hidden="true"]');

    expect(markers).to.have.length(SEVERITIES.length * SIZES.length);

    SEVERITIES.forEach(({ severity }) => {
      expect(board.querySelectorAll(`.bjs-diagnostics-marker-${ severity }`)).to.have.length(SIZES.length);
    });

    const [ small, , large ] = /** @type {HTMLElement[]} */ (Array.from(markers));

    expect(small.getBoundingClientRect().width).to.eql(14);
    expect(large.getBoundingClientRect().width).to.eql(24);
  });

});

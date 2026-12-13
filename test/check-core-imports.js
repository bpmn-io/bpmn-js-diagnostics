import fs from 'node:fs';
import path from 'node:path';

/**
 * Verify the headless core does not (transitively, within this package)
 * import UI code.
 */

const FORBIDDEN = [
  /^diagram-js\/lib\/ui/,
  /^@bpmn-io\/diagram-js-ui/,
  /^preact/,
  /^min-dom/,
  /DiagnosticsCanvasMarkers\.js$/,
  /DiagnosticsPropertiesPanel\.js$/
];

const entry = path.resolve('lib/core/index.js');

const visited = new Set();
const violations = [];

function check(file) {

  if (visited.has(file)) {
    return;
  }

  visited.add(file);

  const source = fs.readFileSync(file, 'utf8');

  for (const [ , specifier ] of source.matchAll(/(?:import|export)[^'"]*?from\s*['"]([^'"]+)['"]/g)) {

    if (FORBIDDEN.some(pattern => pattern.test(specifier))) {
      violations.push(`${ path.relative(process.cwd(), file) } imports ${ specifier }`);
    }

    if (specifier.startsWith('.')) {
      check(path.resolve(path.dirname(file), specifier));
    }
  }
}

check(entry);

if (violations.length) {
  console.error('Core must not import UI code:\n' + violations.join('\n'));
  process.exit(1);
}

console.log(`Core imports OK (${ visited.size } files checked)`);

// Combines the source modules, example data and page template into one offline file.
// Usage: node scripts/build-demo.js [--check]
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const output = 'demo/index.html';

// Modules are inlined because browsers do not load ES modules from file:// pages.
const inline = path => read(path).replace(/^import .*;\n/gm, '').replace(/^export /gm, '');
const json = path => JSON.stringify(JSON.parse(read(path)));
const script = [
  '\n"use strict";',
  inline('src/policy-engine/index.js'),
  inline('src/audit-log/index.js'),
  inline('src/approval-controls/index.js'),
  `const POLICY_CONFIG = ${json('examples/policy-configurations/reference.json')};`,
  `const SCENARIOS = ${json('examples/simulated-scenarios/scenarios.json')};`,
  read('demo/src/app.js')
].join('\n');
if (/^(import|export)\b/m.test(script) || script.includes('</script')) throw new Error('A module could not be inlined safely.');

const styles = `\n${read('demo/src/styles.css')}`;
const hash = text => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;
const values = { SCRIPT: script, STYLES: styles, SCRIPT_HASH: hash(script), STYLES_HASH: hash(styles) };
const html = read('demo/src/template.html').replace(/\{\{(\w+)\}\}/g, (_, name) => values[name]);

if (process.argv.includes('--check')) {
  if (read(output) !== html) {
    console.error(`${output} is out of date. Run: npm run build`);
    process.exit(1);
  }
  console.log(`${output} matches its sources.`);
} else {
  writeFileSync(new URL(output, root), html);
  console.log(`Wrote ${output} (${Buffer.byteLength(html)} bytes).`);
}

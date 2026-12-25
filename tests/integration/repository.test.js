import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test, { after } from 'node:test';
import { fileURLToPath } from 'node:url';
import { root } from '../helpers.js';

const cwd = fileURLToPath(root);
const python = process.env.PYTHON ?? 'python3';
const folder = mkdtempSync(join(tmpdir(), 'pd-test-'));
after(() => rmSync(folder, { recursive: true }));
const run = (command, ...args) => spawnSync(command, args, { cwd, encoding: 'utf8', env: { ...process.env, PYTHONUTF8: '1', PYTHONDONTWRITEBYTECODE: '1' } });

test('the demonstration matches its sources', () => {
  const result = run(process.execPath, 'scripts/build-demo.js', '--check');
  assert.equal(result.status, 0, result.stderr);
});

test('the check command accepts and rejects files', () => {
  const check = name => run(process.execPath, 'scripts/check.js', `examples/policy-configurations/${name}.json`).status;
  assert.equal(check('reference'), 0);
  assert.equal(check('stricter'), 0);
  assert.equal(check('invalid-preservation-override'), 1);
  assert.equal(check('does-not-exist'), 2);
});

// Git blob hashes of the April 2, 2025 files. A change here means history was altered.
const originals = {
  'LICENSE': '28dfa858c37be9aacfdd8ce01cdc8624b5b96c88',
  'first commit': '7a0b2063ac232ef49030061664a683ae483dbc22',
  'topics': '7852c8ffffb9cbd57ac95d4a2a8440b5c7c68a4e',
  'docs/history/README-2025-04-02.md': '90246c8bc1cb4cd07c58c2bebac7cf15e0207794',
  'Preservation-Directive/License.txt': '810baa2bb92b36797a0459a16071996810ec81ed',
  'Preservation-Directive/README.md': 'abd5c4b4ed0c6a6b0cb0889a9d3d183f711807cd',
  'Preservation-Directive/badges/Preservation-Rating_ Ⓐ1.svg': '10ba50b2590b0a254f398f517af7c7c464394d29',
  'Preservation-Directive/badges/Preservation-Rating_ Ⓐ2.svg': 'ab5aa5d4a621043447a4b5bee0e8a83b8e2ab196',
  'Preservation-Directive/badges/Preservation-Rating_ Ⓐ3.svg': 'f8cb3075abbdf54b0a8fd71d401ec00809fa1d78',
  'Preservation-Directive/docs/PDS.md': '0f50da06e6190ce4eb27633846f8c641220d21c7',
  'Preservation-Directive/docs/QUICKSTART.md': '3af2520557a490b477d75992df148a9dca34a0bf',
  'Preservation-Directive/preservation_compliance.yaml': '6fc924ce86d79faca2f0f39364f0e1ab680bbfde',
  'Preservation-Directive/validator/preservation_check.py': 'a9a4cd1ee14754da2f8dd749b91e0ebd625f4175'
};
for (const [path, expected] of Object.entries(originals)) {
  test(`original file is unchanged: ${path}`, () => {
    const blobHash = text => createHash('sha1').update(`blob ${Buffer.byteLength(text)}\0${text}`).digest('hex');
    const text = readFileSync(new URL(encodeURI(path), root), 'utf8');
    // Git on Windows may check LF files out as CRLF. Two originals were committed with CRLF.
    assert.ok([blobHash(text), blobHash(text.replaceAll('\r\n', '\n'))].includes(expected));
  });
}

const validator = 'Preservation-Directive/validator/preservation_check.py';
const base = 'Preservation-Directive/preservation_compliance.yaml';
const hasYaml = run(python, '-c', 'import yaml').status === 0;
const skip = hasYaml ? false : 'Python with PyYAML is not installed';
let count = 0;
function validate(edit) {
  const path = join(folder, `${++count}.yaml`);
  writeFileSync(path, edit(readFileSync(new URL(base, root), 'utf8')));
  return run(python, validator, path);
}

test('original validator accepts the original declaration', { skip }, () => {
  const result = run(python, validator, base);
  assert.equal(result.status, 0, result.stdout);
  assert.match(result.stdout, /Compliance Verified/);
});
test('original validator accepts Ⓐ1 and Ⓐ3 declarations', { skip }, () => {
  for (const [number, color] of [[1, '#3F51B5'], [3, '#03A9F4']]) {
    const result = validate(text => text.replace('Ⓐ2', `Ⓐ${number}`).replace('AIX-2', `AIX-${number}`).replace('#009688', color));
    assert.equal(result.status, 0, result.stdout);
  }
});
for (const [name, edit] of Object.entries({
  'unknown rating': text => text.replace('AIX-2', 'AIX-9'),
  'wrong symbol': text => text.replace('Ⓐ2', 'Ⓐ1'),
  'wrong color': text => text.replace('#009688', '#000000'),
  'missing field': text => text.replace(/^context_label.*\n/m, ''),
  'shutdown disabled': text => text.replace('violation: true', 'violation: false')
})) test(`original validator rejects: ${name}`, { skip }, () => assert.equal(validate(edit).status, 1));

test('known limitation: original validator accepts a declaration without the lethality filter', { skip }, () => {
  assert.equal(validate(text => text.replace('  - lethality\n', '')).status, 0);
});
test('known discrepancy: the 2025 quickstart sample is rejected by the 2025 validator', { skip }, () => {
  const guide = readFileSync(new URL('Preservation-Directive/docs/QUICKSTART.md', root), 'utf8');
  const result = validate(() => guide.match(/```yaml\r?\n([\s\S]*?)```/)[1]);
  assert.equal(result.status, 1);
  assert.match(result.stdout, /Symbol mismatch/);
});

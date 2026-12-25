// Checks a policy configuration or an exported audit record.
// Usage: node scripts/check.js <file.json>
import { readFileSync } from 'node:fs';
import { validatePolicy } from '../src/policy-engine/index.js';
import { checkExport } from '../src/audit-log/index.js';

const path = process.argv[2];
if (!path) {
  console.error('Usage: node scripts/check.js <file.json>');
  process.exit(2);
}
let data;
try {
  data = JSON.parse(readFileSync(path, 'utf8'));
} catch (error) {
  console.error(`Cannot read ${path}: ${error.message}`);
  process.exit(2);
}
const isAudit = data?.format === 'preservation-directive-audit';
const errors = isAudit ? checkExport(data) : validatePolicy(data);
if (errors.length) {
  console.error(`INVALID ${path}\n- ${errors.join('\n- ')}`);
  process.exit(1);
}
console.log(isAudit ? 'OK: audit record is self-consistent (this does not prove it is unedited).' : `OK: policy "${data.name}" is valid.`);

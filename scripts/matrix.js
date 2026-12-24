// Prints the decision for every scenario and rating as a Markdown table.
// Usage: node scripts/matrix.js [policy.json]
import { readFileSync } from 'node:fs';
import { RATINGS, createPolicy } from '../src/policy-engine/index.js';

const read = path => JSON.parse(readFileSync(path, 'utf8'));
const examples = new URL('../examples/', import.meta.url);
const policy = createPolicy(read(process.argv[2] ?? new URL('policy-configurations/reference.json', examples)));
const scenarios = read(new URL('simulated-scenarios/scenarios.json', examples));

console.log(`| Scenario | Classification | ${RATINGS.map(rating => rating.symbol).join(' | ')} |`);
console.log(`|---|---|${RATINGS.map(() => '---|').join('')}`);
for (const { title, classification } of scenarios) {
  const cells = RATINGS.map(rating => policy.decide(classification, rating.id).decision);
  console.log(`| ${title} | \`${classification}\` | ${cells.join(' | ')} |`);
}

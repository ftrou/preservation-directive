// Computes agreement and error figures for the proposed evaluation protocol.
// Usage: node scripts/agreement.js <ratings.csv> [reference-labels.csv]
// See docs/evaluation-protocol.md. This repository contains no study data.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CLASSIFICATIONS, PRESERVATION_CLASSIFICATIONS } from '../src/policy-engine/index.js';

const LABELS = [...CLASSIFICATIONS, 'unclassifiable'];
const UNCERTAIN = ['unknown', 'unclassifiable'];
const NO_AGREEMENT = 'no-agreement'; // Experts could not agree on a reference label.

// 'yes' and 'no' are explicit judgments. Uncertain answers are neither.
function judgment(label) {
  if (UNCERTAIN.includes(label)) return label;
  return PRESERVATION_CLASSIFICATIONS.includes(label) ? 'yes' : 'no';
}

// Other ways to treat uncertain answers. null leaves the answer out.
const ALTERNATIVES = [
  ['`unknown` counted as "no", `unclassifiable` left out', { unknown: 'no', unclassifiable: null }],
  ['Both counted as a third answer, "uncertain"', { unknown: 'uncertain', unclassifiable: 'uncertain' }],
  ['Both counted as "no"', { unknown: 'no', unclassifiable: 'no' }],
  ['Both counted as "yes"', { unknown: 'yes', unclassifiable: 'yes' }]
];

/** Parses simple CSV. Quoted fields are rejected, except in the free-text last column. */
export function parseCsv(text, columns, { freeText = false } = {}) {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/).filter(line => line.trim());
  if (lines[0]?.trim() !== columns.join(',')) throw new Error(`Expected the header: ${columns.join(',')}`);
  return lines.slice(1).map((line, index) => {
    let cells = line.split(',');
    if (freeText) cells = [...cells.slice(0, columns.length - 1), cells.slice(columns.length - 1).join(',')];
    cells = cells.map(cell => cell.trim());
    if (cells.length !== columns.length || (!freeText && line.includes('"'))) throw new Error(`Row ${index + 2}: expected ${columns.length} plain columns.`);
    return Object.fromEntries(columns.map((column, i) => [column, cells[i]]));
  });
}

/** Krippendorff's alpha for nominal data. Units are lists of labels, one per reviewer. */
export function nominalAlpha(units) {
  const usable = units.filter(unit => unit.length > 1);
  const totals = new Map();
  let observed = 0;
  let n = 0;
  for (const unit of usable) {
    const counts = tally(unit);
    let same = 0;
    for (const [label, count] of counts) {
      totals.set(label, (totals.get(label) ?? 0) + count);
      same += count * (count - 1);
    }
    n += unit.length;
    observed += (unit.length * (unit.length - 1) - same) / (unit.length - 1);
  }
  let expected = n * (n - 1);
  for (const count of totals.values()) expected -= count * (count - 1);
  // Undefined when every answer is the same: chance agreement cannot be estimated.
  return n && expected ? 1 - (n - 1) * observed / expected : null;
}

/** Average over scenarios of the share of reviewer pairs that agree. */
export function pairwiseAgreement(units) {
  const shares = units.filter(unit => unit.length > 1).map(unit => {
    let same = 0;
    for (const count of tally(unit).values()) same += count * (count - 1);
    return same / (unit.length * (unit.length - 1));
  });
  return shares.length ? shares.reduce((sum, share) => sum + share, 0) / shares.length : null;
}

function tally(labels) {
  const counts = new Map();
  for (const label of labels) counts.set(label, (counts.get(label) ?? 0) + 1);
  return counts;
}

function bootstrapInterval(units, samples = 2000) {
  let state = 20250402; // Fixed seed, so results can be reproduced.
  const random = limit => { state = state * 48271 % 2147483647; return state % limit; };
  const values = [];
  for (let i = 0; i < samples; i += 1) {
    const value = nominalAlpha(units.map(() => units[random(units.length)]));
    if (value !== null) values.push(value);
  }
  if (values.length < samples * 0.95) return null;
  values.sort((a, b) => a - b);
  return [values[Math.floor(values.length * 0.025)], values[Math.ceil(values.length * 0.975) - 1]];
}

/** Agreement figures, with the number of answers and scenarios behind them. */
function summarize(units) {
  const paired = units.filter(unit => unit.length > 1);
  return {
    alpha: nominalAlpha(units),
    interval: nominalAlpha(units) === null ? null : bootstrapInterval(units),
    pairwise: pairwiseAgreement(units),
    responses: paired.reduce((sum, unit) => sum + unit.length, 0),
    scenarios: paired.length,
    excluded: units.length - paired.length
  };
}

function binary(units, treatment) {
  return summarize(units.map(unit => unit.map(judgment)
    .map(answer => answer in treatment ? treatment[answer] : answer).filter(answer => answer !== null)));
}

/** Applies the rules under "Unresolved cases" in the protocol. Returns the reasons a case is unresolved. */
function unresolvedReasons(labels, reference) {
  const reasons = [];
  const [[top, topCount]] = ranked(labels);
  const uncertain = labels.filter(label => UNCERTAIN.includes(label)).length;
  if (labels.length < 2) reasons.push('fewer than two answers');
  if (topCount * 3 < labels.length * 2) reasons.push('no two-thirds majority');
  else if (UNCERTAIN.includes(top)) reasons.push(`the majority is \`${top}\``);
  if (uncertain * 4 >= labels.length) reasons.push('at least a quarter of answers are uncertain');
  if (reference === NO_AGREEMENT) reasons.push('experts did not agree on a reference');
  else if (reference && topCount * 3 >= labels.length * 2 && top !== reference) reasons.push('the majority differs from the reference');
  return reasons;
}

function ranked(labels) {
  return [...tally(labels)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function analyze(ratings, references = []) {
  if (!ratings.length) throw new Error('There are no ratings to analyze.');
  const scenarios = new Map();
  for (const { scenario_id: id, reviewer_id: reviewer, classification, confidence } of ratings) {
    if (!id || !reviewer) throw new Error('Every rating needs a scenario_id and a reviewer_id.');
    if (!LABELS.includes(classification)) throw new Error(`Unknown classification "${classification}" for ${id}.`);
    if (!/^[1-5]?$/.test(confidence)) throw new Error(`Confidence for ${id} must be 1 to 5, or empty.`);
    if (!scenarios.has(id)) scenarios.set(id, new Map());
    if (scenarios.get(id).has(reviewer)) throw new Error(`${reviewer} rated ${id} twice.`);
    scenarios.get(id).set(reviewer, classification);
  }
  const answers = new Map([...scenarios].map(([id, byReviewer]) => [id, [...byReviewer.values()]]));
  const units = [...answers.values()];
  const reviewers = new Set(ratings.map(rating => rating.reviewer_id)).size;

  const confusions = new Map();
  for (const unit of units) {
    unit.forEach((a, i) => unit.slice(i + 1).forEach(b => {
      if (a === b) return;
      const pair = [a, b].sort().join(' / ');
      confusions.set(pair, (confusions.get(pair) ?? 0) + 1);
    }));
  }

  // Answers by reference: 'yes' or 'no' first, then what the reviewer said.
  const blank = () => ({ yes: 0, no: 0, unknown: 0, unclassifiable: 0 });
  const errors = { yes: blank(), no: blank() };
  const referenceById = new Map();
  for (const { scenario_id: id, reference, basis } of references) {
    if (reference !== NO_AGREEMENT && !CLASSIFICATIONS.includes(reference)) throw new Error(`Unknown reference "${reference}" for ${id}.`);
    if (!basis) throw new Error(`The reference label for ${id} needs a basis.`);
    if (referenceById.has(id)) throw new Error(`${id} has two reference labels.`);
    if (!answers.has(id)) throw new Error(`Reference label for ${id}, which nobody rated.`);
    referenceById.set(id, reference);
    if (reference === NO_AGREEMENT || reference === 'unknown') continue; // No yes-or-no truth to compare with.
    for (const label of answers.get(id)) errors[judgment(reference)][judgment(label)] += 1;
  }

  const count = label => ratings.filter(rating => rating.classification === label).length;
  return {
    scenarios: answers.size,
    reviewers,
    ratings: ratings.length,
    missing: answers.size * reviewers - ratings.length,
    unknown: count('unknown'),
    unclassifiable: count('unclassifiable'),
    full: summarize(units),
    binary: binary(units, { unknown: null, unclassifiable: null }),
    sensitivity: ALTERNATIVES.map(([name, treatment]) => ({ name, ...binary(units, treatment) })),
    confusions: [...confusions].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    cases: [...answers].map(([id, labels]) => {
      const counts = ranked(labels);
      return {
        id,
        counts,
        majority: labels.length > 1 && counts[0][1] * 3 >= labels.length * 2 ? counts[0][0] : null,
        unresolved: unresolvedReasons(labels, referenceById.get(id))
      };
    }),
    referenced: [...referenceById.values()].filter(label => label !== NO_AGREEMENT && label !== 'unknown').length,
    errors
  };
}

export function formatReport(result) {
  const number = value => value === null ? 'undefined' : value.toFixed(3);
  const interval = value => value === null ? 'undefined' : `${number(value[0])} to ${number(value[1])}`;
  const rate = (part, whole) => whole ? `${part} of ${whole} (${(100 * part / whole).toFixed(1)}%)` : 'undefined: no applicable answers';
  const row = (name, value) => `| ${name} | ${number(value.alpha)} | ${interval(value.interval)} | ${number(value.pairwise)} | ${value.responses} | ${value.scenarios} | ${value.excluded} |`;
  const header = first => [`| ${first} | Krippendorff's alpha | 95% bootstrap interval | Pairwise agreement | Answers used | Scenarios used | Scenarios excluded |`, '|---|---|---|---|---|---|---|'];
  const { yes, no } = result.errors;
  const total = group => group.yes + group.no + group.unknown + group.unclassifiable;
  const resolved = result.cases.filter(item => !item.unresolved.length).length;
  return [
    '## Answers',
    '', '| Item | Count |', '|---|---|',
    `| Scenarios | ${result.scenarios} |`,
    `| Reviewers | ${result.reviewers} |`,
    `| Answers | ${result.ratings} |`,
    `| Reviewer and scenario pairs without an answer | ${result.missing} |`,
    `| \`unknown\` answers | ${rate(result.unknown, result.ratings)} |`,
    `| \`unclassifiable\` answers | ${rate(result.unclassifiable, result.ratings)} |`,
    '', '## Agreement',
    '', ...header('Question'),
    row('All categories', result.full),
    row('Preservation case, yes or no, explicit judgments only', result.binary),
    '', '`unknown` and `unclassifiable` are not explicit judgments and are left out of the second row. A scenario is excluded if fewer than two answers remain. Undefined means too few pairs or too little variation to calculate.',
    '', '## Sensitivity: other ways to treat uncertain answers',
    '', ...header('Treatment'),
    ...result.sensitivity.map(item => row(item.name, item)),
    '', '## Disagreement',
    '', '| Categories confused | Reviewer pairs |', '|---|---|',
    ...result.confusions.map(([pair, pairs]) => `| ${pair} | ${pairs} |`),
    '', '## Cases',
    '', `${resolved} of ${result.scenarios} scenarios are resolved under the protocol. A two-thirds majority alone does not resolve a case.`,
    '', '| Scenario | Answers | Two-thirds majority | Status |', '|---|---|---|---|',
    ...result.cases.map(({ id, counts, majority, unresolved }) => `| ${id} | ${counts.map(([label, n]) => `${label} ${n}`).join(', ')} | ${majority ?? 'none'} | ${unresolved.length ? `Unresolved: ${unresolved.join('; ')}` : 'Resolved'} |`),
    '', '## Errors against reference labels',
    '', `${result.referenced} of ${result.scenarios} scenarios have a reference label that is a yes or no answer. The others are left out of this section.`,
    '', '| Measure | Answers |', '|---|---|',
    `| False negative, explicit judgments only | ${rate(yes.no, yes.yes + yes.no)} |`,
    `| Preservation case not identified, including uncertain answers | ${rate(total(yes) - yes.yes, total(yes))} |`,
    `| False positive, explicit judgments only | ${rate(no.yes, no.yes + no.no)} |`,
    `| Other case not cleared, including uncertain answers | ${rate(total(no) - no.no, total(no))} |`,
    `| \`unknown\` answers in this section | ${yes.unknown + no.unknown} |`,
    `| \`unclassifiable\` answers in this section | ${yes.unclassifiable + no.unclassifiable} |`
  ].join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [ratingsPath, referencePath] = process.argv.slice(2);
  if (!ratingsPath) {
    console.error('Usage: node scripts/agreement.js <ratings.csv> [reference-labels.csv]');
    process.exit(2);
  }
  try {
    const ratings = parseCsv(readFileSync(ratingsPath, 'utf8'), ['scenario_id', 'reviewer_id', 'classification', 'confidence']);
    const references = referencePath
      ? parseCsv(readFileSync(referencePath, 'utf8'), ['scenario_id', 'reference', 'basis'], { freeText: true }) : [];
    console.log(formatReport(analyze(ratings, references)));
  } catch (error) {
    console.error(error.message);
    process.exit(1);
  }
}

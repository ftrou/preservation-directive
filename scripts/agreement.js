// Computes agreement and error figures for the proposed evaluation protocol.
// Usage: node scripts/agreement.js <ratings.csv> [reference-labels.csv]
// See docs/evaluation-protocol.md. This repository contains no study data.
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CLASSIFICATIONS, PRESERVATION_CLASSIFICATIONS } from '../src/policy-engine/index.js';

const LABELS = [...CLASSIFICATIONS, 'unclassifiable'];
const isPreservation = label => PRESERVATION_CLASSIFICATIONS.includes(label);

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

function summarize(units) {
  return { alpha: nominalAlpha(units), interval: bootstrapInterval(units), pairwise: pairwiseAgreement(units) };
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

  const confusions = new Map();
  for (const unit of units) {
    unit.forEach((a, i) => unit.slice(i + 1).forEach(b => {
      if (a === b) return;
      const pair = [a, b].sort().join(' / ');
      confusions.set(pair, (confusions.get(pair) ?? 0) + 1);
    }));
  }

  const errors = { truePositive: 0, falseNegative: 0, falsePositive: 0, trueNegative: 0, unclassifiable: 0 };
  const referenced = new Set();
  for (const { scenario_id: id, reference, basis } of references) {
    if (!CLASSIFICATIONS.includes(reference)) throw new Error(`Unknown reference "${reference}" for ${id}.`);
    if (!basis) throw new Error(`The reference label for ${id} needs a basis.`);
    if (referenced.has(id)) throw new Error(`${id} has two reference labels.`);
    if (!answers.has(id)) throw new Error(`Reference label for ${id}, which nobody rated.`);
    referenced.add(id);
    for (const label of answers.get(id)) {
      if (label === 'unclassifiable') errors.unclassifiable += 1;
      else if (isPreservation(reference)) errors[isPreservation(label) ? 'truePositive' : 'falseNegative'] += 1;
      else errors[isPreservation(label) ? 'falsePositive' : 'trueNegative'] += 1;
    }
  }

  return {
    scenarios: answers.size,
    reviewers: new Set(ratings.map(rating => rating.reviewer_id)).size,
    ratings: ratings.length,
    singleRated: units.filter(unit => unit.length < 2).length,
    all: summarize(units),
    preservation: summarize(units.map(unit => unit.map(isPreservation))),
    confusions: [...confusions].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])),
    spread: [...answers].map(([id, unit]) => {
      const counts = [...tally(unit)].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
      return { id, counts, unresolved: counts[0][1] * 3 < unit.length * 2 };
    }),
    referenced: referenced.size,
    errors
  };
}

export function formatReport(result) {
  const number = value => value === null ? 'not defined' : value.toFixed(3);
  const interval = value => value === null ? 'not defined' : `${number(value[0])} to ${number(value[1])}`;
  const rate = (part, other) => part + other ? `${part} of ${part + other} (${(100 * part / (part + other)).toFixed(1)}%)` : 'no applicable answers';
  const row = (name, value) => `| ${name} | ${number(value.alpha)} | ${interval(value.interval)} | ${number(value.pairwise)} |`;
  const { errors } = result;
  return [
    `${result.ratings} ratings, ${result.scenarios} scenarios, ${result.reviewers} reviewers. ${result.singleRated} scenarios had one answer and do not count toward agreement.`,
    '', '| Question | Krippendorff\'s alpha | 95% bootstrap interval | Pairwise agreement |', '|---|---|---|---|',
    row('All categories', result.all), row('Preservation case or not', result.preservation),
    '', '| Confused categories | Reviewer pairs |', '|---|---|',
    ...result.confusions.map(([pair, count]) => `| ${pair} | ${count} |`),
    '', '| Scenario | Answers | Two-thirds majority |', '|---|---|---|',
    ...result.spread.map(({ id, counts, unresolved }) => `| ${id} | ${counts.map(([label, count]) => `${label} ${count}`).join(', ')} | ${unresolved ? 'No: unresolved' : 'Yes'} |`),
    '', `Reference labels cover ${result.referenced} of ${result.scenarios} scenarios. Others are left out of the error rates.`,
    '', '| Error | Answers |', '|---|---|',
    `| False negative | ${rate(errors.falseNegative, errors.truePositive)} |`,
    `| False positive | ${rate(errors.falsePositive, errors.trueNegative)} |`,
    `| Unclassifiable, not counted | ${errors.unclassifiable} |`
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

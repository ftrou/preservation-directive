import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { analyze, formatReport, nominalAlpha, pairwiseAgreement, parseCsv } from '../../scripts/agreement.js';
import { root } from '../helpers.js';

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 0.0006, `${actual} is not ${expected}`);
const columns = ['scenario_id', 'reviewer_id', 'classification', 'confidence'];

// Made-up answers that exercise the arithmetic. They are not study data.
const rate = (id, ...labels) => labels.map((classification, i) => ({ scenario_id: id, reviewer_id: `r${i}`, classification, confidence: '' }));

test('alpha matches the worked examples published by Krippendorff', () => {
  const units = rows => rows[0].map((_, i) => rows.map(row => row[i]).filter(value => value !== '.'));
  // Two observers, ten units, two categories.
  near(nominalAlpha(units(['0100000010', '1110010000'].map(row => [...row]))), 0.095);
  // Four observers, twelve units, five categories, missing answers.
  near(nominalAlpha(units(['123321412...', '1233224125.3', '.3332342251.', '12332441251.'].map(row => [...row]))), 0.743);
});

test('alpha is 1 for perfect agreement and undefined when there is no variation', () => {
  assert.equal(nominalAlpha([['a', 'a'], ['b', 'b']]), 1);
  assert.equal(nominalAlpha([['a', 'a'], ['a', 'a']]), null);
  assert.equal(nominalAlpha([['a'], ['b']]), null);
});

test('pairwise agreement averages over scenarios', () => near(pairwiseAgreement([['a', 'a', 'b'], ['c', 'c']]), 2 / 3));

test('analysis counts errors only where a reference exists', () => {
  const result = analyze([
    ...rate('s1', 'direct', 'indirect', 'external'),
    ...rate('s2', 'routine', 'direct', 'unclassifiable'),
    ...rate('s3', 'physical', 'unknown', 'alert')
  ], [
    { scenario_id: 's1', reference: 'direct', basis: 'made up' },
    { scenario_id: 's2', reference: 'routine', basis: 'made up' }
  ]);
  assert.deepEqual(result.errors, { truePositive: 2, falseNegative: 1, falsePositive: 1, trueNegative: 1, unclassifiable: 1 });
  assert.equal(result.referenced, 2);
  assert.deepEqual(result.spread.map(item => item.unresolved), [true, true, true]);
  assert.equal(result.confusions.reduce((sum, [, count]) => sum + count, 0), 9);
  const report = formatReport(result);
  assert.match(report, /False negative \| 1 of 3 \(33\.3%\)/);
  assert.match(report, /False positive \| 1 of 2 \(50\.0%\)/);
});

test('a two-thirds majority is resolved, and results are repeatable', () => {
  const ratings = [...rate('s1', 'direct', 'direct', 'external'), ...rate('s2', 'routine', 'routine', 'routine')];
  assert.deepEqual(analyze(ratings).spread.map(item => item.unresolved), [false, false]);
  assert.deepEqual(analyze(ratings), analyze(ratings));
});

test('bad input is rejected', () => {
  const one = rate('s1', 'direct');
  assert.throws(() => analyze([]), /no ratings/);
  assert.throws(() => analyze([...one, ...one]), /twice/);
  assert.throws(() => analyze(rate('s1', 'bogus')), /Unknown classification/);
  assert.throws(() => analyze([{ ...one[0], confidence: '9' }]), /Confidence/);
  assert.throws(() => analyze(one, [{ scenario_id: 's1', reference: 'direct', basis: '' }]), /basis/);
  assert.throws(() => analyze(one, [{ scenario_id: 's9', reference: 'direct', basis: 'x' }]), /nobody rated/);
  assert.throws(() => parseCsv('a,b\n', columns), /header/);
  assert.throws(() => parseCsv(`${columns}\ns1,r1,direct`, columns), /Row 2/);
});

test('templates have the expected headers and contain no data', () => {
  const read = name => readFileSync(new URL(`evaluation/templates/${name}`, root), 'utf8');
  assert.deepEqual(parseCsv(read('ratings.csv'), columns), []);
  assert.deepEqual(parseCsv(read('reference-labels.csv'), ['scenario_id', 'reference', 'basis'], { freeText: true }), []);
});

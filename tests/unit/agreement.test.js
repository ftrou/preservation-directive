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

const answers = (...labels) => labels;
const study = (...units) => units.flatMap((labels, i) => rate(`s${i + 1}`, ...labels));
const figures = ({ alpha, pairwise, responses, scenarios, excluded }) => ({ alpha, pairwise, responses, scenarios, excluded });
const alternative = (result, name) => figures(result.sensitivity.find(item => item.name.startsWith(name)));

test('regression: unclassifiable answers are not negative judgments', () => {
  const result = analyze(study(answers('routine', 'unclassifiable', 'unclassifiable'), answers('direct', 'direct', 'direct')));
  // The first version reported alpha 1.000 and pairwise agreement 1.000 from six answers here.
  assert.deepEqual(figures(result.binary), { alpha: null, pairwise: 1, responses: 3, scenarios: 1, excluded: 1 });
  near(result.full.alpha, 6 / 11);
  near(result.full.pairwise, 2 / 3);
  assert.equal(result.full.responses, 6);
  assert.equal(result.unclassifiable, 2);
  assert.equal(result.unknown, 0);
  // The old figure stays visible, labeled as one treatment among several.
  assert.deepEqual(alternative(result, 'Both counted as "no"'), { alpha: 1, pairwise: 1, responses: 6, scenarios: 2, excluded: 0 });
  near(alternative(result, 'Both counted as "yes"').pairwise, 2 / 3);
  near(alternative(result, 'Both counted as a third').alpha, 6 / 11);
  assert.deepEqual(result.cases.map(item => item.majority), ['unclassifiable', 'direct']);
  assert.match(result.cases[0].unresolved.join(), /majority is `unclassifiable`/);
  assert.deepEqual(result.cases[1].unresolved, []);
  const report = formatReport(result);
  assert.match(report, /explicit judgments only \| undefined \| undefined \| 1\.000 \| 3 \| 1 \| 1 \|/);
  assert.match(report, /`unclassifiable` answers \| 2 of 6 \(33\.3%\)/);
});

test('unknown answers are not negative judgments either', () => {
  const result = analyze(study(answers('routine', 'unknown', 'unknown'), answers('direct', 'direct', 'direct')));
  assert.deepEqual(figures(result.binary), { alpha: null, pairwise: 1, responses: 3, scenarios: 1, excluded: 1 });
  assert.equal(result.unknown, 2);
  assert.deepEqual(alternative(result, '`unknown` counted as "no"'), { alpha: 1, pairwise: 1, responses: 6, scenarios: 2, excluded: 0 });
});

for (const label of ['unclassifiable', 'unknown']) {
  test(`all answers ${label}: every binary figure stays undefined`, () => {
    const result = analyze(study(answers(label, label, label), answers(label, label, label)));
    assert.deepEqual(figures(result.binary), { alpha: null, pairwise: null, responses: 0, scenarios: 0, excluded: 2 });
    assert.equal(result.full.alpha, null);
    assert.equal(result.full.interval, null);
    assert.equal(result.full.pairwise, 1);
    assert.equal(result[label], 6);
    for (const item of result.sensitivity) assert.equal(item.alpha, null);
    assert.ok(result.cases.every(item => item.majority === label && item.unresolved.length));
    assert.match(formatReport(result), /0 of 2 scenarios are resolved/);
  });
}

test('unanimous uncertainty about one scenario does not raise binary agreement', () => {
  const certain = [answers('direct', 'direct', 'routine'), answers('routine', 'routine', 'routine'), answers('direct', 'direct', 'direct')];
  const without = analyze(study(...certain));
  const withUncertain = analyze(study(...certain, answers('unclassifiable', 'unclassifiable', 'unclassifiable')));
  assert.equal(withUncertain.binary.alpha, without.binary.alpha);
  assert.equal(withUncertain.binary.pairwise, without.binary.pairwise);
  assert.equal(withUncertain.binary.excluded, 1);
  assert.equal(withUncertain.cases[3].majority, 'unclassifiable');
  assert.ok(withUncertain.cases[3].unresolved.length);
});

test('mixed missing and uncertain answers are counted at each step', () => {
  const result = analyze(study(
    answers('direct', 'indirect', 'unknown', 'unclassifiable'),
    answers('routine', 'external', 'routine'),
    answers('direct', 'unclassifiable'),
    answers('alert')
  ));
  assert.equal(result.ratings, 10);
  assert.equal(result.missing, 6);
  assert.deepEqual([result.unknown, result.unclassifiable], [1, 2]);
  assert.deepEqual([result.full.responses, result.full.scenarios, result.full.excluded], [9, 3, 1]);
  assert.deepEqual(figures(result.binary), { alpha: 1, pairwise: 1, responses: 5, scenarios: 2, excluded: 2 });
  const asNo = alternative(result, 'Both counted as "no"');
  assert.deepEqual([asNo.responses, asNo.scenarios, asNo.excluded], [9, 3, 1]);
  assert.ok(asNo.alpha < 0.5);
  assert.match(result.cases[3].unresolved.join(), /fewer than two answers/);
  assert.equal(result.cases[3].majority, null);
});

test('a majority and a resolved case are different things', () => {
  const units = [
    answers('direct', 'direct', 'external'),
    answers('direct', 'direct', 'direct', 'unknown'),
    answers('direct', 'direct', 'direct', 'direct', 'unknown'),
    answers('routine', 'routine', 'routine'),
    answers('routine', 'routine', 'routine'),
    answers('direct', 'external', 'routine')
  ];
  const { cases } = analyze(study(...units), [
    { scenario_id: 's4', reference: 'no-agreement', basis: 'made up' },
    { scenario_id: 's5', reference: 'direct', basis: 'made up' }
  ]);
  assert.deepEqual(cases.map(item => item.majority), ['direct', 'direct', 'direct', 'routine', 'routine', null]);
  assert.deepEqual(cases.map(item => item.unresolved), [
    [], ['at least a quarter of answers are uncertain'], [], ['experts did not agree on a reference'],
    ['the majority differs from the reference'], ['no two-thirds majority']
  ]);
});

test('errors use explicit judgments, and uncertain answers are shown beside them', () => {
  const result = analyze(study(
    answers('direct', 'indirect', 'external', 'unknown'),
    answers('routine', 'direct', 'unclassifiable'),
    answers('physical', 'unknown'),
    answers('direct', 'unknown'),
    answers('direct', 'routine')
  ), [
    { scenario_id: 's1', reference: 'direct', basis: 'made up' },
    { scenario_id: 's2', reference: 'routine', basis: 'made up' },
    { scenario_id: 's4', reference: 'unknown', basis: 'made up' },
    { scenario_id: 's5', reference: 'no-agreement', basis: 'made up' }
  ]);
  assert.deepEqual(result.errors, {
    yes: { yes: 2, no: 1, unknown: 1, unclassifiable: 0 },
    no: { yes: 1, no: 1, unknown: 0, unclassifiable: 1 }
  });
  assert.equal(result.referenced, 2);
  const report = formatReport(result);
  assert.match(report, /False negative, explicit judgments only \| 1 of 3 \(33\.3%\)/);
  assert.match(report, /not identified, including uncertain answers \| 2 of 4 \(50\.0%\)/);
  assert.match(report, /False positive, explicit judgments only \| 1 of 2 \(50\.0%\)/);
  assert.match(report, /not cleared, including uncertain answers \| 2 of 3 \(66\.7%\)/);
});

test('results are repeatable', () => {
  const ratings = study(answers('direct', 'direct', 'external'), answers('routine', 'unknown', 'routine'));
  assert.deepEqual(analyze(ratings), analyze(ratings));
});

test('the protocol documents every rule and shows the calculator output for its example', () => {
  const protocol = readFileSync(new URL('docs/evaluation-protocol.md', root), 'utf8');
  const result = analyze(study(answers('routine', 'unclassifiable', 'unclassifiable'), answers('direct', 'direct', 'direct')));
  const report = formatReport(result);
  for (const start of ['| All categories', '| Preservation case, yes or no', ...result.sensitivity.map(item => `| ${item.name}`)]) {
    const line = report.split('\n').find(text => text.startsWith(start));
    assert.ok(protocol.includes(line), `The protocol example does not contain: ${line}`);
  }
  for (const phrase of ['fewer than two', 'two thirds', 'a quarter', '`no-agreement`', 'differs from the reference']) assert.ok(protocol.includes(phrase), phrase);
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

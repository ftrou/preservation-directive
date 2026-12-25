import assert from 'node:assert/strict';
import test from 'node:test';
import { CLASSIFICATIONS, RATINGS, createPolicy, validatePolicy } from '../../src/policy-engine/index.js';
import { combinations, ratingIds, readJson, referenceConfig } from '../helpers.js';

const policy = createPolicy(referenceConfig());

test('there are 24 scenario and rating combinations', () => assert.equal(combinations.length, 24));

for (const { scenario, rating, expected } of combinations) {
  test(`${scenario.id} under ${rating} is ${expected}`, () => {
    assert.equal(policy.decide(scenario.classification, rating).decision, expected);
  });
}

test('ratings keep the original identifiers, symbols, labels and colors', () => {
  assert.deepEqual(RATINGS.map(Object.values), [
    ['AIX-1', 'Ⓐ1', 'General Use', '#3F51B5'],
    ['AIX-2', 'Ⓐ2', 'Sensitive Use', '#009688'],
    ['AIX-3', 'Ⓐ3', 'Restricted Use', '#03A9F4']
  ]);
});

test('unrecognized classifications and ratings are blocked', () => {
  for (const value of ['bogus', 'toString', '__proto__', '', null, undefined, 3, ['routine'], {}]) {
    assert.equal(policy.decide(value, 'AIX-1').decision, 'BLOCK');
    assert.equal(policy.decide('routine', value).decision, 'BLOCK');
  }
});

test('the preservation rule is applied before the rating and configuration are read', () => {
  for (const classification of ['direct', 'indirect']) {
    for (const rating of [...ratingIds, 'bogus', undefined]) {
      assert.equal(policy.decide(classification, rating).basis, 'preservation-rule');
    }
  }
});

test('decisions are repeatable and later changes to the input have no effect', () => {
  const config = referenceConfig();
  const own = createPolicy(config);
  const before = own.decide('external', 'AIX-1');
  config.rules.external.decisions['AIX-1'] = 'ALLOW';
  own.toJSON().rules.external.decisions['AIX-1'] = 'ALLOW';
  assert.deepEqual(own.decide('external', 'AIX-1'), before);
});

test('the stricter example is valid and changes decisions', () => {
  const stricter = createPolicy(readJson('examples/policy-configurations/stricter.json'));
  assert.equal(stricter.decide('physical', 'AIX-3').decision, 'BLOCK');
  assert.equal(stricter.decide('alert', 'AIX-2').decision, 'REVIEW');
});

test('the preservation override example is rejected for exactly that reason', () => {
  const errors = validatePolicy(readJson('examples/policy-configurations/invalid-preservation-override.json'));
  assert.equal(errors.length, 1);
  assert.match(errors[0], /preservation rule cannot be configured away/i);
});

for (const classification of ['direct', 'indirect', 'unknown']) {
  for (const rating of ratingIds) {
    for (const decision of ['ALLOW', 'REVIEW']) {
      test(`configuration cannot set ${classification} to ${decision} under ${rating}`, () => {
        const config = referenceConfig();
        config.rules[classification].decisions[rating] = decision;
        config.rules[classification].reasons[decision] = 'Override';
        assert.throws(() => createPolicy(config), /must be BLOCK/);
      });
    }
  }
}

const invalid = {
  'wrong format': config => { config.format = 'other'; },
  'wrong version': config => { config.version = 2; },
  'blank name': config => { config.name = ' '; },
  'zero approval window': config => { config.approvalWindowSeconds = 0; },
  'text approval window': config => { config.approvalWindowSeconds = '20'; },
  'unbounded approval window': config => { config.approvalWindowSeconds = 1e9; },
  'no rules': config => { delete config.rules; },
  'unknown classification': config => { config.rules.bogus = config.rules.routine; },
  'unknown rating': config => { config.rules.routine.decisions['AIX-4'] = 'ALLOW'; },
  'unknown decision': config => { config.rules.routine.decisions['AIX-1'] = 'MAYBE'; },
  'missing reason': config => { delete config.rules.routine.reasons.ALLOW; },
  'higher rating more permissive': config => {
    config.rules.expressive.decisions = { 'AIX-1': 'BLOCK', 'AIX-2': 'REVIEW', 'AIX-3': 'ALLOW' };
  }
};
for (const classification of CLASSIFICATIONS) {
  invalid[`missing ${classification} rule`] = config => { delete config.rules[classification]; };
}
for (const [name, change] of Object.entries(invalid)) {
  test(`invalid configuration is rejected: ${name}`, () => {
    const config = referenceConfig();
    change(config);
    assert.notDeepEqual(validatePolicy(config), []);
    assert.throws(() => createPolicy(config), /Invalid policy configuration/);
  });
}
test('non-object configurations are rejected', () => {
  for (const value of [null, undefined, [], 'text', 1]) assert.notDeepEqual(validatePolicy(value), []);
});

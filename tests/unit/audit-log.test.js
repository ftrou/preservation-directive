import assert from 'node:assert/strict';
import test from 'node:test';
import { createSession } from '../../src/approval-controls/index.js';
import { buildExport, checkExport } from '../../src/audit-log/index.js';
import { createPolicy } from '../../src/policy-engine/index.js';
import { referenceConfig, scenarios } from '../helpers.js';

const policy = createPolicy(referenceConfig());

// 1 blocked, 2 allowed, 3 approved, 4 denied, 5 expired, 6 open
function record() {
  let now = 0;
  const session = createSession({ policy, clock: () => now });
  const submit = (classification) => { now += 10; session.submit({ classification, rating: 'AIX-1' }); };
  submit('direct');
  submit('routine');
  submit('external'); session.respond(3, true);
  submit('external'); session.respond(4, false);
  submit('external'); now += 20000;
  submit('external');
  return buildExport({ policy: policy.toJSON(), scenarios, snapshot: session.snapshot(), exportedAt: 'test' });
}

test('export records exactly what happened and survives JSON', () => {
  const data = JSON.parse(JSON.stringify(record()));
  assert.deepEqual(data.events.map(event => [event.request, event.status]), [
    [1, 'BLOCK'], [2, 'ALLOW'], [2, 'EXECUTED'], [3, 'REVIEW'], [3, 'EXECUTED'],
    [4, 'REVIEW'], [4, 'DENIED'], [5, 'REVIEW'], [5, 'EXPIRED'], [6, 'REVIEW']
  ]);
  assert.deepEqual(data.executedRequests, [2, 3]);
  assert.equal(data.pendingRequest.request, 6);
  assert.equal(data.simulation, true);
  assert.deepEqual(data.policy, referenceConfig());
  assert.deepEqual(checkExport(data), []);
});

const contradictions = {
  'removed event': [data => data.events.splice(1, 1), /sequence/],
  'blocked request executed': [data => { data.events[1].request = 1; data.events[1].status = 'EXECUTED'; }, /blocked request 1 has outcome/],
  'preservation request allowed': [data => { data.events[0].status = 'ALLOW'; }, /preservation classification was not blocked/],
  'hidden execution': [data => data.executedRequests.pop(), /executedRequests does not match/],
  'execution after expiry': [data => { data.events[4].time = data.events[3].expiresAt; }, /executed after the approval window/],
  'two outcomes': [data => { data.events[8].request = 4; }, /already ended as DENIED/],
  'decided twice': [data => { data.events[5].request = 3; }, /decided twice/],
  'time reversal': [data => { data.events[5].time = -1; }, /time goes backwards/],
  'missing time': [data => { data.events[5].time = null; }, /time is missing/],
  'hidden pending request': [data => { data.pendingRequest = null; }, /pendingRequest does not match/],
  'unknown status': [data => { data.events[6].status = 'FINE'; }, /unknown status FINE/],
  'not marked as simulation': [data => { data.simulation = false; }, /simulation must be true/]
};
for (const [name, [change, message]] of Object.entries(contradictions)) {
  test(`consistency check reports: ${name}`, () => {
    const data = record();
    change(data);
    assert.match(checkExport(data).join('\n'), message);
  });
}

test('known limitation: a careful edit is not detected', () => {
  const data = record();
  data.events[6].reason = 'Edited after the fact.';
  assert.deepEqual(checkExport(data), []);
});

test('malformed records are reported, not thrown', () => {
  for (const value of [null, [], {}, 'text', { events: [null], executedRequests: [] }]) assert.notDeepEqual(checkExport(value), []);
});

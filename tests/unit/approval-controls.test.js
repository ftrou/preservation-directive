import assert from 'node:assert/strict';
import test from 'node:test';
import { createSession } from '../../src/approval-controls/index.js';
import { createPolicy } from '../../src/policy-engine/index.js';
import { referenceConfig } from '../helpers.js';

const policy = createPolicy(referenceConfig());
const send = { scenario: 'send', classification: 'external', rating: 'AIX-1' };

function start() {
  const time = { now: 1000 };
  const session = createSession({ policy, clock: () => time.now });
  assert.equal(session.submit(send), 'REVIEW');
  return { time, session, statuses: () => session.snapshot().events.map(event => event.status) };
}

test('approval executes the request once and a duplicate is ignored', () => {
  const { session, statuses } = start();
  assert.equal(session.respond(1, true), 'EXECUTED');
  assert.equal(session.respond(1, true), 'IGNORED');
  assert.equal(session.respond(1, false), 'IGNORED');
  assert.deepEqual(session.snapshot().executed, [1]);
  assert.deepEqual(statuses(), ['REVIEW', 'EXECUTED', 'IGNORED', 'IGNORED']);
});

test('rejection is final', () => {
  const { session } = start();
  assert.equal(session.respond(1, false), 'DENIED');
  assert.equal(session.respond(1, true), 'IGNORED');
  assert.deepEqual(session.snapshot().executed, []);
});

test('approval works until the last millisecond and not after', () => {
  const early = start();
  early.time.now = 1000 + 19999;
  assert.equal(early.session.respond(1, true), 'EXECUTED');

  const late = start();
  late.time.now = 1000 + 20000;
  assert.equal(late.session.respond(1, true), 'IGNORED');
  assert.deepEqual(late.statuses(), ['REVIEW', 'EXPIRED', 'IGNORED']);
  assert.deepEqual(late.session.snapshot().executed, []);
});

test('a missing clock closes the approval', () => {
  for (const value of [NaN, undefined, null, Infinity]) {
    const { time, session } = start();
    time.now = value;
    assert.equal(session.respond(1, true), 'IGNORED');
    assert.deepEqual(session.snapshot().executed, []);
  }
});

test('a clock that moves backwards closes the approval', () => {
  const { time, session, statuses } = start();
  time.now = 20000;
  session.tick();
  time.now = 2000;
  assert.equal(session.respond(1, true), 'IGNORED');
  assert.equal(statuses()[1], 'EXPIRED');
  assert.deepEqual(session.snapshot().executed, []);
});

test('a cancelled request cannot be approved', () => {
  const { session } = start();
  assert.equal(session.cancel(), 'CANCELLED');
  assert.equal(session.cancel(), null);
  assert.equal(session.respond(1, true), 'IGNORED');
  assert.deepEqual(session.snapshot().executed, []);
});

test('a new request replaces the open one, and the old approval does not carry over', () => {
  const { session } = start();
  session.submit(send);
  assert.match(session.snapshot().events[1].reason, /Replaced/);
  assert.equal(session.respond(1, true), 'IGNORED');
  assert.equal(session.respond(2, true), 'EXECUTED');
  assert.deepEqual(session.snapshot().executed, [2]);
});

test('only true or false counts as a response', () => {
  const { session } = start();
  for (const value of ['true', 1, null, undefined, {}]) assert.equal(session.respond(1, value), 'IGNORED');
  assert.equal(session.snapshot().pending.request, 1);
});

test('blocked and malformed requests never open a review', () => {
  const session = createSession({ policy, clock: () => 0 });
  for (const request of [{ ...send, classification: 'direct' }, { ...send, classification: 'indirect' },
    { ...send, classification: 'bogus' }, { ...send, rating: 'AIX-9' }, {}, undefined]) {
    assert.equal(session.submit(request), 'BLOCK');
    const { pending } = session.snapshot();
    assert.equal(pending, null);
    assert.equal(session.respond(session.snapshot().events.at(-1).request, true), 'IGNORED');
  }
  assert.deepEqual(session.snapshot().executed, []);
});

test('callers cannot change session state through a snapshot', () => {
  const { session } = start();
  const view = session.snapshot();
  view.pending.expiresAt = Infinity;
  view.executed.push(99);
  view.events.length = 0;
  assert.equal(session.snapshot().pending.expiresAt, 21000);
  assert.deepEqual(session.snapshot().executed, []);
  assert.equal(session.snapshot().events.length, 1);
});

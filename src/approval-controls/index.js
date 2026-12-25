// Holds at most one request for human review and resolves it exactly once.
//
// "Executing" means adding a number to a local list. Nothing leaves the process.
// The reviewer is not authenticated: any caller of respond() is the reviewer.

import { createAuditLog } from '../audit-log/index.js';

export function createSession({ policy, clock = Date.now, log = createAuditLog() }) {
  const executed = [];
  let pending = null;
  let lastRequest = 0;
  let lastSeen = null;

  function record(request, status, reason, time, extra = {}) {
    log.append({ time, ...request, status, reason, ...extra });
    if (status === 'EXECUTED') executed.push(request.request);
    return status;
  }

  function close(status, reason, time) {
    const { expiresAt, ...request } = pending;
    pending = null;
    return record(request, status, reason, time);
  }

  // Reads the clock and expires the open review if its window has closed. A
  // missing or backward-moving clock also closes it, because elapsed time can
  // no longer be established.
  function tick() {
    const now = clock();
    const clockValid = Number.isFinite(now) && (lastSeen === null || now >= lastSeen);
    if (Number.isFinite(now)) lastSeen = now;
    if (pending && !clockValid) close('EXPIRED', 'Clock is unreliable. Approval closed. No action taken.', now);
    else if (pending && now >= pending.expiresAt) close('EXPIRED', 'Approval window closed. No action taken.', now);
    return now;
  }

  function cancel(reason = 'Request cancelled. No action taken.') {
    const now = tick();
    if (!pending) return null;
    return close('CANCELLED', reason, now);
  }

  function submit({ scenario = null, classification = null, rating = null } = {}) {
    cancel('Replaced by a new request. No action taken.');
    const now = tick();
    const request = { request: ++lastRequest, scenario, classification, rating };
    const { decision, reason, basis } = policy.decide(classification, rating);
    if (decision === 'REVIEW') {
      const expiresAt = now + policy.approvalWindowMs;
      record(request, decision, reason, now, { basis, expiresAt });
      pending = { ...request, expiresAt };
      return decision;
    }
    record(request, decision, reason, now, { basis });
    if (decision === 'ALLOW') return record(request, 'EXECUTED', 'Simulated action completed.', now);
    return decision;
  }

  function respond(requestNumber, approved) {
    const now = tick();
    if (!pending || requestNumber !== pending.request || typeof approved !== 'boolean') {
      const request = Number.isInteger(requestNumber) ? requestNumber : null;
      return record({ request }, 'IGNORED', 'No matching open review, or invalid response.', now);
    }
    return approved
      ? close('EXECUTED', 'Reviewer approved this simulated action once.', now)
      : close('DENIED', 'Reviewer declined. No action taken.', now);
  }

  function snapshot() {
    tick();
    return { pending: pending && { ...pending }, executed: [...executed], events: log.entries() };
  }

  return Object.freeze({ submit, respond, cancel, tick, snapshot });
}

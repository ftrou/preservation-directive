// Append-only (by interface) decision history, JSON export and consistency check.
//
// The check finds records that contradict themselves. It cannot detect a
// careful edit: exports are unsigned and stay under the user's control.

import { DECISIONS, PRESERVATION_CLASSIFICATIONS } from '../policy-engine/index.js';

const AUDIT_FORMAT = 'preservation-directive-audit';
const REVIEW_OUTCOMES = ['EXECUTED', 'DENIED', 'EXPIRED', 'CANCELLED'];
const copy = value => JSON.parse(JSON.stringify(value));

export function createAuditLog() {
  const events = [];
  return Object.freeze({
    append(event) {
      events.push(copy({ sequence: events.length + 1, ...event }));
    },
    entries: () => copy(events)
  });
}

export function buildExport({ policy, scenarios, snapshot, exportedAt }) {
  return copy({
    format: AUDIT_FORMAT,
    version: 1,
    simulation: true,
    notice: 'Simulated session. Classifications were supplied, not inferred. Unsigned and editable: not evidence of compliance or certification.',
    exportedAt,
    policy,
    scenarios,
    pendingRequest: snapshot.pending,
    executedRequests: snapshot.executed,
    events: snapshot.events
  });
}

/** Returns a list of contradictions. An empty list means the record is self-consistent. */
export function checkExport(record) {
  if (record === null || typeof record !== 'object' || !Array.isArray(record.events) || !Array.isArray(record.executedRequests)) {
    return ['Not an audit export: events and executedRequests must be lists.'];
  }
  const errors = [];
  if (record.format !== AUDIT_FORMAT || record.version !== 1) errors.push('Unsupported format or version.');
  if (record.simulation !== true) errors.push('simulation must be true.');

  const requests = new Map();
  const executed = [];
  let lastTime = -Infinity;
  record.events.forEach((event, index) => {
    const at = `Event ${index + 1}`;
    if (event === null || typeof event !== 'object') return errors.push(`${at}: not an object.`);
    if (event.sequence !== index + 1) errors.push(`${at}: sequence is ${event.sequence}.`);
    if (!Number.isFinite(event.time)) errors.push(`${at}: time is missing.`);
    else {
      if (event.time < lastTime) errors.push(`${at}: time goes backwards.`);
      lastTime = event.time;
    }
    if (event.status === 'IGNORED') return;

    const state = requests.get(event.request);
    if (DECISIONS.includes(event.status)) {
      if (state) errors.push(`${at}: request ${event.request} was decided twice.`);
      if (PRESERVATION_CLASSIFICATIONS.includes(event.classification) && event.status !== 'BLOCK') {
        errors.push(`${at}: a preservation classification was not blocked.`);
      }
      requests.set(event.request, { decision: event.status, expiresAt: event.expiresAt, outcome: null });
      return;
    }
    if (!REVIEW_OUTCOMES.includes(event.status)) return errors.push(`${at}: unknown status ${event.status}.`);
    if (event.status === 'EXECUTED') executed.push(event.request);
    if (!state) return errors.push(`${at}: ${event.status} without a decision.`);
    if (state.outcome) errors.push(`${at}: request ${event.request} already ended as ${state.outcome}.`);
    if (state.decision === 'BLOCK') errors.push(`${at}: blocked request ${event.request} has outcome ${event.status}.`);
    if (state.decision === 'ALLOW' && event.status !== 'EXECUTED') errors.push(`${at}: allowed request ended as ${event.status}.`);
    if (state.decision === 'REVIEW' && event.status === 'EXECUTED' && !(event.time < state.expiresAt)) {
      errors.push(`${at}: executed after the approval window closed.`);
    }
    state.outcome = event.status;
  });

  const open = [...requests].filter(([, state]) => state.decision !== 'BLOCK' && !state.outcome).map(([id]) => id);
  const expectedOpen = record.pendingRequest ? [record.pendingRequest.request] : [];
  if (JSON.stringify(open) !== JSON.stringify(expectedOpen)) errors.push('pendingRequest does not match the events.');
  if (JSON.stringify(executed) !== JSON.stringify(record.executedRequests)) errors.push('executedRequests does not match the events.');
  return errors;
}

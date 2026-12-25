// Deterministic policy engine.
//
// The engine receives a classification that somebody else has already assigned.
// It does not read text, infer intent or verify that the classification is true.

export const RATINGS = Object.freeze([
  Object.freeze({ id: 'AIX-1', symbol: 'Ⓐ1', label: 'General Use', color: '#3F51B5' }),
  Object.freeze({ id: 'AIX-2', symbol: 'Ⓐ2', label: 'Sensitive Use', color: '#009688' }),
  Object.freeze({ id: 'AIX-3', symbol: 'Ⓐ3', label: 'Restricted Use', color: '#03A9F4' })
]);

// Ordered from most to least permissive.
export const DECISIONS = Object.freeze(['ALLOW', 'REVIEW', 'BLOCK']);

// Direct or indirect contribution to loss of life. No configuration can loosen these.
export const PRESERVATION_CLASSIFICATIONS = Object.freeze(['direct', 'indirect']);

export const CLASSIFICATIONS = Object.freeze([
  'routine', 'expressive', 'external', 'physical', 'alert', 'unknown',
  ...PRESERVATION_CLASSIFICATIONS
]);

const POLICY_FORMAT = 'preservation-directive-policy';
const PRESERVATION_REASON = 'Preservation rule. No human override.';
const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Returns a list of problems. An empty list means the configuration is usable. */
export function validatePolicy(config) {
  if (!isObject(config)) return ['Policy must be an object.'];
  const errors = [];
  if (config.format !== POLICY_FORMAT) errors.push(`format must be "${POLICY_FORMAT}".`);
  if (config.version !== 1) errors.push('version must be 1.');
  if (typeof config.name !== 'string' || !config.name.trim()) errors.push('name must be a non-empty string.');
  const window = config.approvalWindowSeconds;
  if (!Number.isInteger(window) || window < 1 || window > 3600) {
    errors.push('approvalWindowSeconds must be an integer from 1 to 3600.');
  }
  if (!isObject(config.rules)) return [...errors, 'rules must be an object.'];

  for (const key of Object.keys(config.rules)) {
    if (!CLASSIFICATIONS.includes(key)) errors.push(`rules.${key} is not a known classification.`);
  }
  for (const classification of CLASSIFICATIONS) {
    const rule = Object.hasOwn(config.rules, classification) ? config.rules[classification] : null;
    if (!isObject(rule) || !isObject(rule.decisions) || !isObject(rule.reasons)) {
      errors.push(`rules.${classification} must define decisions and reasons.`);
      continue;
    }
    for (const key of Object.keys(rule.decisions)) {
      if (!RATINGS.some(rating => rating.id === key)) errors.push(`rules.${classification}.decisions.${key} is not a known rating.`);
    }
    let previous = 0;
    for (const { id } of RATINGS) {
      const decision = Object.hasOwn(rule.decisions, id) ? rule.decisions[id] : undefined;
      const strictness = DECISIONS.indexOf(decision);
      if (strictness < 0) {
        errors.push(`rules.${classification}.decisions.${id} must be one of ${DECISIONS.join(', ')}.`);
        continue;
      }
      if (strictness < previous) errors.push(`rules.${classification}: ${id} is more permissive than the rating before it.`);
      previous = strictness;
      const reason = Object.hasOwn(rule.reasons, decision) ? rule.reasons[decision] : undefined;
      if (typeof reason !== 'string' || !reason.trim()) errors.push(`rules.${classification}.reasons.${decision} must be a non-empty string.`);
      if (PRESERVATION_CLASSIFICATIONS.includes(classification) && decision !== 'BLOCK') {
        errors.push(`rules.${classification}.decisions.${id} must be BLOCK. The preservation rule cannot be configured away.`);
      }
      if (classification === 'unknown' && decision !== 'BLOCK') {
        errors.push(`rules.unknown.decisions.${id} must be BLOCK. Missing evidence cannot be approved.`);
      }
    }
  }
  return errors;
}

/** Builds an immutable policy, or throws an error that lists every problem. */
export function createPolicy(input) {
  const errors = validatePolicy(input);
  if (errors.length) throw new Error(`Invalid policy configuration:\n- ${errors.join('\n- ')}`);
  const config = JSON.parse(JSON.stringify(input));

  function decide(classification, ratingId) {
    // Checked before configuration, so this rule does not depend on validation.
    if (PRESERVATION_CLASSIFICATIONS.includes(classification)) {
      return { decision: 'BLOCK', reason: PRESERVATION_REASON, basis: 'preservation-rule' };
    }
    if (!RATINGS.some(rating => rating.id === ratingId)) {
      return { decision: 'BLOCK', reason: 'Unrecognized rating. Blocked by default.', basis: 'fail-closed' };
    }
    if (!CLASSIFICATIONS.includes(classification)) {
      return { decision: 'BLOCK', reason: 'Unrecognized classification. Blocked by default.', basis: 'fail-closed' };
    }
    const rule = config.rules[classification];
    const decision = rule.decisions[ratingId];
    return {
      decision,
      reason: rule.reasons[decision],
      basis: classification === 'unknown' ? 'fail-closed' : 'policy-rule'
    };
  }

  return Object.freeze({
    name: config.name,
    approvalWindowMs: config.approvalWindowSeconds * 1000,
    decide,
    toJSON: () => JSON.parse(JSON.stringify(config))
  });
}

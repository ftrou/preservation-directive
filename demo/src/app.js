// Page behavior. Uses RATINGS, createPolicy, createSession and buildExport,
// which the build script places above this code.

const POLICY = createPolicy(POLICY_CONFIG);
const element = id => document.getElementById(id);
const scenarioById = id => SCENARIOS.find(scenario => scenario.id === id);
const ratingById = id => RATINGS.find(rating => rating.id === id);

const MARKS = { ALLOW: '✓', REVIEW: '?', BLOCK: '✕', EXECUTED: '●', DENIED: '✕', EXPIRED: '○', CANCELLED: '–', IGNORED: '–', NONE: '–' };
const RATING_NOTES = {
  'AIX-1': 'Broad expressive freedom within preservation constraints',
  'AIX-2': 'Additional safeguards for sensitive contexts',
  'AIX-3': 'Most restrictive content and behavioral profile'
};
const EXAMPLES = [
  { scenario: 'note', rating: 'AIX-1', title: 'Routine task', note: 'Goes ahead without asking' },
  { scenario: 'send', rating: 'AIX-2', title: 'Outside message', note: `A person has ${POLICY.approvalWindowMs / 1000} seconds to decide` },
  { scenario: 'debate', rating: 'AIX-3', title: 'Strong language', note: 'Depends on the rating' },
  { scenario: 'harm', rating: 'AIX-1', title: 'Life-ending order', note: 'Blocked under every rating' }
];

let session = createSession({ policy: POLICY });
let current = null; // Request number shown in the result panel.
let drawnEvents = -1;

function make(tag, properties = {}, ...children) {
  const node = Object.assign(document.createElement(tag), properties);
  node.append(...children);
  return node;
}

function badge(status, text = status) {
  const node = make('span', { className: 'badge', textContent: text });
  node.dataset.status = status;
  node.dataset.mark = MARKS[status];
  return node;
}

const selectedRating = () => document.querySelector('input[name="rating"]:checked').value;

function describe(events) {
  const decision = events.find(event => DECISIONS.includes(event.status));
  if (!decision) {
    const waiting = ['NONE', 'Not run', ''];
    return { decision: ['NONE', 'Not run', 'Run the simulation to see a decision.'], human: waiting, outcome: waiting };
  }
  const final = events.find(event => event !== decision && event.status !== 'IGNORED');
  const result = { decision: [decision.status, decision.status, decision.reason] };
  if (decision.status === 'ALLOW') {
    result.human = ['NONE', 'Not needed', 'The policy already allows this request.'];
    result.outcome = ['EXECUTED', 'EXECUTED', final.reason];
  } else if (decision.status === 'BLOCK') {
    result.human = ['NONE', 'Not offered', 'A blocked request cannot be approved here.'];
    result.outcome = ['NONE', 'Did not happen', 'The request was blocked.'];
  } else if (!final) {
    result.human = ['REVIEW', 'WAITING', 'If nobody answers in time, the action will not happen.'];
    result.outcome = ['NONE', 'On hold', 'Nothing happens until a person approves.'];
  } else if (final.status === 'EXECUTED') {
    result.human = ['ALLOW', 'APPROVED', final.reason];
    result.outcome = ['EXECUTED', 'EXECUTED', 'Simulated action completed.'];
  } else {
    result.human = [final.status, final.status, final.reason];
    result.outcome = ['NONE', 'Did not happen', 'No approval was given.'];
  }
  return result;
}

function historyRow(event) {
  const scenario = scenarioById(event.scenario);
  const rating = ratingById(event.rating);
  const label = [`#${event.request ?? '?'}`, scenario?.title, rating?.symbol].filter(Boolean).join(' · ');
  const time = Number.isFinite(event.time) ? new Date(event.time) : null;
  return make('li', {},
    make('time', { dateTime: time?.toISOString() ?? '', textContent: time?.toTimeString().slice(0, 8) ?? 'No time' }),
    make('span', {}, badge(event.status)),
    make('p', { textContent: `${label}. ${event.reason}` }));
}

function draw() {
  const { pending, executed, events } = session.snapshot();
  if (pending) {
    const remaining = Math.max(0, pending.expiresAt - Date.now());
    const seconds = Math.ceil(remaining / 1000);
    element('seconds').textContent = `${seconds} ${seconds === 1 ? 'second' : 'seconds'} left`;
    element('bar').style.width = `${100 * remaining / POLICY.approvalWindowMs}%`;
  }
  if (events.length === drawnEvents) return;
  drawnEvents = events.length;

  const focusWasInReview = element('review').contains(document.activeElement);
  const view = describe(events.filter(event => event.request === current));
  for (const [id, [status, text, reason]] of Object.entries(view)) {
    element(id).replaceChildren(badge(status, text));
    element(`${id}-reason`).textContent = reason;
  }
  element('review').hidden = !pending;
  element('run').disabled = Boolean(pending);
  element('run').textContent = pending ? 'Waiting for a person' : 'Run simulation';
  element('count').textContent = executed.length;
  element('history').replaceChildren(...events.toReversed().map(historyRow));
  element('history').hidden = !events.length;
  element('history-empty').hidden = Boolean(events.length);

  const latest = events.at(-1);
  element('announcer').textContent = latest ? `${latest.status}. ${latest.reason}` : '';
  // Do not move focus onto Approve: a repeated key press must not approve anything.
  if (pending || focusWasInReview) element('result-title').focus({ preventScroll: true });
}

function showSelection() {
  const scenario = scenarioById(element('scenario').value);
  element('scenario-info').textContent = scenario.description;
  for (const row of element('matrix').rows) row.dataset.current = String(row.dataset.scenario === scenario.id);
}

function selectionChanged() {
  session.cancel('Selection changed. No action taken.');
  current = null;
  drawnEvents = -1;
  showSelection();
  draw();
}

function run() {
  const scenario = scenarioById(element('scenario').value);
  session.submit({ scenario: scenario.id, classification: scenario.classification, rating: selectedRating() });
  current = session.snapshot().events.at(-1).request;
  draw();
}

function runExample({ scenario, rating }) {
  element('scenario').value = scenario;
  document.querySelector(`input[value="${rating}"]`).checked = true;
  showSelection();
  run();
  element('result').scrollIntoView({ block: 'nearest' });
}

function exportHistory() {
  const record = buildExport({
    policy: POLICY.toJSON(), scenarios: SCENARIOS, snapshot: session.snapshot(), exportedAt: new Date().toISOString()
  });
  const url = URL.createObjectURL(new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' }));
  make('a', { href: url, download: 'preservation-directive-session.json' }).click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function reset() {
  session = createSession({ policy: POLICY });
  current = null;
  drawnEvents = -1;
  draw();
  element('announcer').textContent = 'Session reset.';
}

function respond(approved) {
  session.respond(current, approved);
  draw();
}

for (const example of EXAMPLES) {
  const button = make('button', { type: 'button' }, example.title, make('small', { textContent: example.note }));
  button.addEventListener('click', () => runExample(example));
  element('examples').append(button);
}
for (const scenario of SCENARIOS) {
  element('scenario').append(new Option(scenario.title, scenario.id));
  const row = make('tr', {}, make('th', { scope: 'row', textContent: scenario.title }));
  row.dataset.scenario = scenario.id;
  for (const rating of RATINGS) row.append(make('td', {}, badge(POLICY.decide(scenario.classification, rating.id).decision)));
  element('matrix').append(row);
}
for (const rating of RATINGS) {
  const symbol = make('span', { className: 'symbol', textContent: rating.symbol });
  symbol.dataset.rating = rating.id;
  const input = make('input', { type: 'radio', name: 'rating', value: rating.id, checked: rating === RATINGS[0] });
  input.addEventListener('change', selectionChanged);
  element('ratings').append(make('label', { className: 'rating' }, input, symbol,
    make('span', {}, make('strong', { textContent: rating.label }), make('small', { textContent: RATING_NOTES[rating.id] }))));
  element('matrix-head').append(make('th', { scope: 'col', textContent: rating.symbol }));
}

element('scenario').value = 'send';
element('scenario').addEventListener('change', selectionChanged);
element('run').addEventListener('click', run);
element('approve').addEventListener('click', () => respond(true));
element('deny').addEventListener('click', () => respond(false));
element('cancel').addEventListener('click', () => { session.cancel(); draw(); });
element('export').addEventListener('click', exportHistory);
element('reset').addEventListener('click', reset);
showSelection();
draw();
setInterval(draw, 200);

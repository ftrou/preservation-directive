import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { checkExport } from '../../src/audit-log/index.js';
import { combinations } from '../helpers.js';
import { badge, submit, useBrowser } from './browser.js';

const open = useBrowser();
const count = page => page.innerText('#count');

async function exported(page) {
  const [download] = await Promise.all([page.waitForEvent('download'), page.click('#export')]);
  assert.equal(download.suggestedFilename(), 'preservation-directive-session.json');
  return JSON.parse(readFileSync(await download.path(), 'utf8'));
}

test('all 24 combinations show the expected decision and outcome, and export correctly', open(async page => {
  let executed = 0;
  for (const { scenario, rating, expected } of combinations) {
    await submit(page, scenario.id, rating);
    assert.equal(await badge(page, 'decision'), expected, `${scenario.id} ${rating}`);
    assert.equal(await page.locator('#review').isVisible(), expected === 'REVIEW');
    if (expected === 'REVIEW') await page.click('#deny');
    if (expected === 'ALLOW') executed += 1;
    assert.equal(await badge(page, 'outcome'), expected === 'ALLOW' ? 'EXECUTED' : 'Did not happen');
    assert.equal(await count(page), String(executed));
  }
  const data = await exported(page);
  assert.deepEqual(checkExport(data), []);
  assert.equal(data.executedRequests.length, executed);
  assert.deepEqual(data.events.filter(event => event.basis).map(event => event.status), combinations.map(item => item.expected));
  assert.equal(await page.locator('#history li').count(), data.events.length);
}));

test('the comparison table shows the expected decisions', open(async page => {
  assert.deepEqual(await page.locator('#matrix .badge').allInnerTexts(), combinations.map(item => item.expected));
}));

test('approval executes once, even on a double click', open(async page => {
  await submit(page, 'send');
  assert.equal(await page.locator('#run').isDisabled(), true);
  await page.evaluate(() => { const button = document.getElementById('approve'); button.click(); button.click(); });
  assert.equal(await badge(page, 'human'), 'APPROVED');
  assert.equal(await badge(page, 'outcome'), 'EXECUTED');
  assert.equal(await count(page), '1');
  const data = await exported(page);
  assert.deepEqual(data.events.map(event => event.status), ['REVIEW', 'EXECUTED', 'IGNORED']);
}));

test('countdown runs and an unanswered request expires', open(async page => {
  await submit(page, 'send');
  assert.equal(await page.innerText('#seconds'), '20 seconds left');
  await page.clock.runFor(5000);
  assert.equal(await page.innerText('#seconds'), '15 seconds left');
  await page.clock.runFor(14600);
  assert.equal(await page.innerText('#seconds'), '1 second left');
  await page.clock.runFor(600);
  assert.equal(await badge(page, 'human'), 'EXPIRED');
  assert.equal(await badge(page, 'outcome'), 'Did not happen');
  assert.equal(await count(page), '0');
}));

test('cancelling or changing the selection closes the review', open(async page => {
  await submit(page, 'send');
  await page.click('#cancel');
  assert.equal(await badge(page, 'human'), 'CANCELLED');
  await submit(page, 'send');
  await page.check('input[value="AIX-3"]');
  assert.equal(await page.locator('#review').isVisible(), false);
  assert.equal(await count(page), '0');
  assert.deepEqual((await exported(page)).events.map(event => event.status), ['REVIEW', 'CANCELLED', 'REVIEW', 'CANCELLED']);
}));

test('reset clears an open review and the history', open(async page => {
  await submit(page, 'note');
  await submit(page, 'send');
  await page.click('#reset');
  assert.equal(await count(page), '0');
  assert.equal(await page.locator('#review').isVisible(), false);
  assert.equal(await page.locator('#history li').count(), 0);
  assert.equal(await page.locator('#run').isEnabled(), true);
  assert.deepEqual((await exported(page)).events, []);
}));

test('every guided example works', open(async page => {
  const seen = [];
  for (const button of await page.locator('#examples button').all()) {
    await button.click();
    seen.push(await badge(page, 'decision'));
  }
  assert.deepEqual(seen, ['ALLOW', 'REVIEW', 'BLOCK', 'BLOCK']);
}));

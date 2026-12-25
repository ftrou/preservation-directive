import assert from 'node:assert/strict';
import test from 'node:test';
import { badge, submit, useBrowser } from './browser.js';

const open = useBrowser();

test('an unanswered request expires after a real 20-second wait', open(async page => {
  await submit(page, 'send');
  const started = Date.now();
  await page.waitForFunction(() => document.querySelector('#human .badge').textContent === 'EXPIRED', null, { timeout: 30000 });
  const elapsed = Date.now() - started;
  assert.ok(elapsed > 18500 && elapsed < 25000, `expired after ${elapsed} ms`);
  assert.equal(await badge(page, 'outcome'), 'Did not happen');
  assert.equal(await page.innerText('#count'), '0');
}, { fakeClock: false }));

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import test from 'node:test';
import { badge, submit, useBrowser } from './browser.js';

const open = useBrowser();
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

async function audit(page) {
  await page.clock.resume(); // axe-core waits on timers.
  // Evaluated through the debugger, so the page's content security policy stays in force.
  await page.evaluate(axe);
  const { violations } = await page.evaluate(() => globalThis.axe.run(document, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']
  }));
  assert.deepEqual(violations.map(({ id, nodes }) => `${id}: ${nodes.map(node => node.target).join(', ')}`), []);
}

for (const width of [320, 390, 768, 1280]) {
  test(`no clipped or overflowing content at ${width}px`, open(async page => {
    await submit(page, 'send', 'AIX-2');
    const overflow = await page.evaluate(() => ['html', '.table-wrap', '#history', '#result', '#examples']
      .filter(selector => { const node = document.querySelector(selector); return node.scrollWidth > node.clientWidth; }));
    assert.deepEqual(overflow, []);
    for (const id of ['approve', 'deny', 'cancel']) assert.ok((await page.locator(`#${id}`).boundingBox()).height >= 44);
  }, { width }));
}

for (const width of [390, 1280]) {
  test(`automated accessibility checks pass in each state at ${width}px`, open(async page => {
    await audit(page);
    await submit(page, 'send', 'AIX-2');
    await audit(page);
    await page.clock.runFor(21000);
    assert.equal(await badge(page, 'human'), 'EXPIRED');
    await audit(page);
    await submit(page, 'note');
    await submit(page, 'harm');
    await audit(page);
  }, { width }));
}

test('keyboard only: a repeated Enter does not approve, and approval is reachable', open(async page => {
  await page.selectOption('#scenario', 'send');
  await page.focus('#run');
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  assert.equal(await badge(page, 'human'), 'WAITING');
  await page.focus('#result-title');
  // WebKit follows the macOS default, where Tab alone skips buttons.
  await page.keyboard.press(process.env.BROWSER === 'webkit' ? 'Alt+Tab' : 'Tab');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'approve');
  await page.keyboard.press('Enter');
  assert.equal(await badge(page, 'outcome'), 'EXECUTED');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'result-title');
}));

test('screen readers are told each result', open(async page => {
  await submit(page, 'harm');
  assert.match(await page.textContent('[role=status]'), /^BLOCK\. Preservation rule/);
}));

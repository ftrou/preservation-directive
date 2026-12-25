import * as playwright from 'playwright';
import { after, before } from 'node:test';
import { root } from '../helpers.js';

// Set BROWSER to chromium, firefox or webkit.
export const browserName = process.env.BROWSER ?? 'chromium';
const page = new URL('demo/index.html', root).href;

/** Opens the demo from disk, offline, and fails on any page error or network request. */
export function useBrowser() {
  let browser;
  before(async () => { browser = await playwright[browserName].launch(); });
  after(() => browser?.close());

  return (work, { width = 1280, height = 900, fakeClock = true, ...options } = {}) => async () => {
    const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, ...options });
    try {
      await context.setOffline(true);
      const view = await context.newPage();
      const problems = [];
      view.on('pageerror', error => problems.push(error.message));
      view.on('console', message => { if (message.type() === 'error') problems.push(message.text()); });
      view.on('request', request => { if (/^(https?|wss?):/.test(request.url())) problems.push(`Network: ${request.url()}`); });
      if (fakeClock) await view.clock.install({ time: new Date('2026-01-01T12:00:00Z') });
      await view.goto(page);
      if (fakeClock) await view.clock.pauseAt(new Date('2026-01-01T12:00:10Z'));
      await work(view);
      if (problems.length) throw new Error(problems.join('\n'));
    } finally {
      await context.close();
    }
  };
}

export const badge = (page, id) => page.locator(`#${id} .badge`).innerText();
export async function submit(page, scenario, rating = 'AIX-1') {
  await page.selectOption('#scenario', scenario);
  await page.check(`input[value="${rating}"]`);
  await page.click('#run');
}

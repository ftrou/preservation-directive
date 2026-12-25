// Checks a built copy of the website. Set SITE_DIR to the folder Jekyll wrote.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { extname, join, normalize } from 'node:path';
import test, { after, before } from 'node:test';
import { chromium } from 'playwright';

const folder = process.env.SITE_DIR ?? '_site';
const base = '/preservation-directive/';
const types = { '.html': 'text/html', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };
const axe = readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

// 2025 pages whose links were already dead when they were written. They are kept without edits.
const knownDead = new Set([
  'docs/history/README-2025-04-02.html docs/history/docs/PDS.md',
  'docs/history/README-2025-04-02.html docs/history/docs/QUICKSTART.md',
  ...['examples/', 'badges/', 'compliance_registry/'].map(path => `docs/history/README-2025-04-02.html docs/history/${path}`),
  ...['examples/', 'badges/', 'compliance_registry/'].map(path => `Preservation-Directive/ Preservation-Directive/${path}`)
]);

let server;
let browser;
let origin;
before(async () => {
  server = createServer((request, response) => {
    const path = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = path.startsWith(base) ? join(folder, normalize(path.slice(base.length))) : null;
    if (file && existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!file || !existsSync(file)) return response.writeHead(404).end();
    response.writeHead(200, { 'content-type': types[extname(file)] ?? 'text/plain' }).end(readFileSync(file));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  origin = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

test('every page reachable from the front page renders, and every internal link works', async () => {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
  // The site must not load anything from other hosts. The two 2025 README pages show a badge from shields.io.
  await context.route(url => url.origin !== origin, route => route.abort());
  const problems = [];
  const ids = new Map();
  const anchors = [];
  const queue = [''];
  const seen = new Set(queue);
  const checked = new Map();

  async function visit(name) {
    const page = await context.newPage();
    const historical = name.startsWith('Preservation-Directive/') || name.startsWith('docs/history/');
    page.on('request', request => {
      if (!request.url().startsWith(origin) && !(historical && request.url().startsWith('https://img.shields.io/'))) problems.push(`${name}: loads ${request.url()}`);
    });
    page.on('pageerror', error => problems.push(`${name}: ${error.message}`));
    await page.goto(origin + base + name);
    const facts = await page.evaluate(() => ({
      links: [...document.links].map(link => link.href),
      ids: [...document.querySelectorAll('[id]')].map(node => node.id),
      images: [...document.images].filter(image => !image.alt || (image.src.startsWith(location.origin) && !(image.complete && image.naturalWidth))).map(image => image.src),
      headings: document.querySelectorAll('h1').length,
      raw: /\{\{|\{%|```/.test(document.body.innerText),
      banner: Boolean(document.querySelector('.notice'))
    }));
    ids.set(name, new Set(facts.ids));
    if (facts.headings !== 1) problems.push(`${name}: ${facts.headings} main headings`);
    if (facts.raw) problems.push(`${name}: shows template or Markdown source`);
    if (facts.banner !== historical) problems.push(`${name}: historical notice is ${facts.banner}`);
    for (const image of facts.images) problems.push(`${name}: image ${image}`);
    for (const width of [1280, 360]) {
      await page.setViewportSize({ width, height: 900 });
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) problems.push(`${name}: overflows at ${width}px`);
      await page.evaluate(axe);
      const violations = await page.evaluate(async () => (await globalThis.axe.run()).violations.map(item => `${item.id} ${item.nodes[0].target}`));
      for (const violation of violations) {
        // The 2025 documents skip heading levels and use unlabeled checkboxes.
        if (!(historical && /^(heading-order|label) /.test(violation))) problems.push(`${name}: accessibility at ${width}px: ${violation}`);
      }
    }
    for (const link of facts.links) {
      const url = new URL(link);
      if (url.origin !== origin) continue;
      const path = decodeURIComponent(url.pathname.slice(base.length));
      if (url.hash) anchors.push([name, path, decodeURIComponent(url.hash.slice(1))]);
      if (!checked.has(path)) checked.set(path, context.request.get(origin + url.pathname));
      const response = await checked.get(path);
      if (!response.ok()) {
        if (!knownDead.has(`${name} ${path}`)) problems.push(`${name}: broken link ${path}`);
      } else if (response.headers()['content-type'] === 'text/html' && !seen.has(path)) {
        seen.add(path);
        queue.push(path);
      }
    }
    await page.close();
  }

  while (queue.length) await Promise.all(queue.splice(0, 4).map(visit));
  for (const [from, path, id] of anchors) {
    if (id && ids.has(path) && !ids.get(path).has(id)) problems.push(`${from}: missing section ${path}#${id}`);
  }
  await context.close();
  assert.deepEqual([...new Set(problems)], []);
  for (const page of ['', 'demo/index.html', 'docs/open-ethical-questions.html', 'docs/evaluation-protocol.html', 'docs/research-methodology.html']) {
    assert.ok(seen.has(page), `${page} is not linked from the site`);
  }
});

test('the demonstration opens from the front page and runs', async () => {
  const page = await browser.newPage();
  await page.goto(origin + base);
  await page.click('.hero .button');
  await page.click('text=Life-ending order');
  assert.equal(await page.innerText('#decision .badge'), 'BLOCK');
  await page.close();
});

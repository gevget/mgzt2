const assert = require('node:assert/strict');
const { resolve, join } = require('node:path');
const { mkdtemp, writeFile } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { chromium } = require(resolve(process.env.MGZT_QA_MODULES ?? 'node_modules', 'playwright'));
const serve = require('./static-server.cjs');

async function main() {
  const extension = await mkdtemp(join(tmpdir(), 'mgzt-zoom-'));
  await writeFile(join(extension, 'manifest.json'), JSON.stringify({
    manifest_version: 3, name: 'Local editorial zoom check', version: '1.0',
    background: { service_worker: 'worker.js' }, host_permissions: ['http://127.0.0.1/*'],
  }));
  await writeFile(join(extension, 'worker.js'), 'chrome.runtime.onInstalled.addListener(() => {});');
  const server = await serve(0);
  const localURL = 'http://127.0.0.1:' + server.address().port + '/';
  let context;
  try {
    context = await chromium.launchPersistentContext('', {
      channel: 'chromium', headless: true, viewport: { width: 1440, height: 900 },
      reducedMotion: 'reduce',
      args: ['--disable-extensions-except=' + extension, '--load-extension=' + extension],
    });
    const worker = context.serviceWorkers()[0] ?? await context.waitForEvent('serviceworker');
    const page = context.pages()[0];
    for (const route of ['index.html', 'catalog.html', 'article.html']) {
      const url = localURL + route;
      await page.goto(url);
      const zoom = await worker.evaluate(async url => {
        const [tab] = await chrome.tabs.query({ url });
        await chrome.tabs.setZoom(tab.id, 2);
        return chrome.tabs.getZoom(tab.id);
      }, url);
      assert.equal(zoom, 2);
      await page.waitForFunction(() => window.innerWidth === 720);
      const extraSpacing = '* { line-height: 1.5 !important; letter-spacing: .12em !important; word-spacing: .16em !important; } p { margin-bottom: 2em !important; }';
      for (const spaced of [false, true]) {
        if (spaced) await page.addStyleTag({ content: extraSpacing });
        const layout = await page.evaluate(() => ({
          viewport: innerWidth, content: document.documentElement.scrollWidth,
          lead: getComputedStyle(document.querySelector('.lead')).fontSize,
        }));
        assert.ok(layout.content <= layout.viewport, route + ' overflow at 200% zoom');
        assert.equal(layout.lead, '18px');
      }
      console.log(route, 'browser zoom', zoom * 100 + '%', '720 CSS px, text spacing verified');
    }
  } finally {
    await context?.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

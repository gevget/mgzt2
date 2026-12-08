const { resolve } = require('node:path');
const { readFile, writeFile } = require('node:fs/promises');
const { chromium } = require(resolve(process.env.MGZT_QA_MODULES ?? 'node_modules', 'playwright'));
const serve = require('./static-server.cjs');

async function main() {
  const server = await serve(0);
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', error => console.error(error));
    for (const name of ['index', 'catalog', 'article']) {
      const file = resolve(__dirname, '..', name + '.html');
      await page.goto('http://127.0.0.1:' + server.address().port + '/' + name + '.html');
      await page.locator('#page-content h1').waitFor({ state: 'attached' });
      const snapshots = await page.evaluate(() => {
        const sections = { header: '#site-header', content: '#page-content', footer: '#contacts' };
        return Object.fromEntries(Object.entries(sections).map(([name, selector]) => {
          const clone = document.querySelector(selector).cloneNode(true);
          if (name === 'header') {
            clone.querySelectorAll('[data-clock]').forEach(time => {
              time.removeAttribute('datetime');
              time.textContent = 'Дата и время Москвы';
            });
          }
          if (name === 'content' && document.body.dataset.page === 'catalog') {
            clone.querySelectorAll('a[href^="article.html"]').forEach(link => {
              const href = new URL(link.href);
              href.searchParams.delete('from');
              link.href = 'article.html' + href.search;
            });
          }
          clone.querySelectorAll('details').forEach(details => details.removeAttribute('open'));
          if (name === 'content' && document.body.dataset.page === 'article') clone.querySelector('details').open = true;
          return [name, [...clone.children].map(element => element.outerHTML).join('\n    ')];
        }));
      });
      let html = await readFile(file, 'utf8');
      for (const [section, markup] of Object.entries(snapshots)) {
        const start = '<!-- snapshot:' + section + ' -->';
        const end = '<!-- /snapshot:' + section + ' -->';
        html = html.replace(new RegExp(start + '[\\s\\S]*?' + end), () => start + '\n    ' + markup + '\n    ' + end);
      }
      await writeFile(file, html, 'utf8');
      console.log('Static snapshot: ' + name);
    }
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

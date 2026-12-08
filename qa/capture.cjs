const { resolve } = require('node:path');
const { mkdir } = require('node:fs/promises');
const { chromium } = require(resolve(process.env.MGZT_QA_MODULES ?? 'node_modules', 'playwright'));
const serve = require('./static-server.cjs');

const baseline = { home: 'index.html', catalog: 'catalog.html', longread: 'article.html' };
const variants = {
  'catalog-grid': 'catalog.html?view=grid',
  'catalog-filters': 'catalog.html?type=article&tag=cardiology',
  'catalog-empty': 'catalog.html?q=несуществующаярубрика',
  'article-news': 'article.html?id=laboratory-work',
};
const sizes = { 320: 780, 390: 844, 768: 1024, 1024: 850, 1280: 850, 1440: 900, 1920: 1080 };

async function main() {
  const server = await serve(0);
  const browser = await chromium.launch();
  const destination = resolve(__dirname, 'screenshots');
  try {
    await mkdir(destination, { recursive: true });
    const page = await browser.newPage({ reducedMotion: 'reduce', locale: 'ru-RU' });
    page.on('pageerror', error => console.error(error));
    for (const [width, height] of Object.entries(sizes)) {
      if (process.argv[2] && !process.argv[2].split(',').includes(width)) continue;
      await page.setViewportSize({ width: Number(width), height });
      const mainWidths = ['390', '1440'].includes(width);
      for (const [name, path] of Object.entries(mainWidths ? { ...baseline, ...variants } : baseline)) {
        await page.goto('http://127.0.0.1:' + server.address().port + '/' + path);
        await page.locator('#page-content h1').waitFor({ state: 'attached' });
        await page.evaluate(async () => {
          await document.fonts.ready;
          await Promise.all([...document.images].filter(img => img.getBoundingClientRect().top < innerHeight)
            .map(img => img.decode().catch(() => {})));
        });
        if (name === 'catalog-filters') {
          await page.locator(width === '390' ? '.filter-open' : '[data-filter-field="0"]').click();
        }
        await page.screenshot({ path: resolve(destination, name + '-' + width + '.png') });
        if (mainWidths) {
          await page.evaluate(async () => {
            const images = [...document.querySelectorAll('main img, footer img')];
            images.forEach(img => { img.loading = 'eager'; });
            await Promise.all(images.map(img => img.decode().catch(() => {})));
            await document.fonts.ready;
          });
          await page.screenshot({ path: resolve(destination, name + '-' + width + '-full.png'), fullPage: true });
        }
        console.log(name, width);
      }
    }
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

const assert = require('node:assert/strict');
const { existsSync } = require('node:fs');
const { resolve } = require('node:path');
const tools = resolve(process.env.MGZT_QA_MODULES ?? 'node_modules');
const { chromium, firefox, webkit } = require(resolve(tools, 'playwright'));
const serve = require('./static-server.cjs');
require('../js/data.js');
const data = globalThis.MedGazetaData;
const slug = new Map(data.publications.map(record => [record.id, record]));
const sizes = [[320, 780], [390, 844], [768, 1024], [1024, 850], [1280, 850], [1440, 900], [1920, 1080]];
const baseline = ['index.html', 'catalog.html', 'article.html'];
const media = id => data.media[id];

async function layout(page, width, height, baseURL) {
  await page.setViewportSize({ width, height });
  for (const route of baseline) {
    await page.goto(baseURL + route, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await page.locator('h1').count(), 1, route);
    const geometry = await page.evaluate(() => {
      const image = document.querySelector('.hero-image')?.getBoundingClientRect();
      const copy = document.querySelector('.hero-copy')?.getBoundingClientRect();
      return {
        width: document.documentElement.scrollWidth,
        px: getComputedStyle(document.querySelector('.lead')).fontSize,
        reading: document.querySelector('.article-body')?.getBoundingClientRect().width,
        longText: document.querySelector('.article-body > p') ? getComputedStyle(document.querySelector('.article-body > p')).fontSize : null,
        photos: [...document.querySelectorAll('main img[data-photo]')].every(img => img.alt.length > 0),
        heroOverlap: image && image.right > copy.left + 1 && image.bottom > copy.top + 1,
      };
    });
    assert.ok(geometry.width <= width + 1, route + ' overflow at ' + width + ': ' + geometry.width);
    assert.equal(geometry.px, '18px');
    assert.ok(geometry.photos);
    assert.ok(!geometry.heroOverlap, 'Hero image overlaps text at ' + width);
    if (geometry.longText) assert.equal(geometry.longText, '18px');
    if (geometry.reading && width >= 1200) assert.ok(geometry.reading >= 680 && geometry.reading <= 720);
    assert.equal(await page.locator('.skip-link').getAttribute('href'), '#main');
  }
  console.log('Layout', width + '×' + height, '×3 pages');
}

async function functional(page, baseURL) {
  const goto = path => page.goto(baseURL + path);
  const links = () => page.locator('.results [data-publication]').evaluateAll(items => items.map(item => item.dataset.publication));
  const assertResults = async expected => assert.deepEqual(await links(), expected);
  const resultCount = async size => assert.match(await page.locator('.result-count').textContent(), new RegExp('^' + size + ' '));
  const chips = page.locator('.chip');
  const menu = page.locator('.mast-menu');
  const filter = page.locator('.filter-open');
  const assertFocus = async locator => assert.ok(await locator.evaluate(el => document.activeElement === el));

  await goto('index.html');
  assert.equal(await page.locator('.home-section').count(), 7);
  assert.equal(await page.locator('#ad-top').count(), 1);
  assert.ok(await page.locator('#site-header').isVisible());
  assert.ok(await page.locator('#contacts').isVisible());
  await page.keyboard.press('Tab');
  await assertFocus(page.locator('.skip-link'));
  await page.keyboard.press('Enter');
  await assertFocus(page.locator('#main'));
  const next = page.getByRole('button', { name: 'Следующий слайд' });
  for (const id of [...data.editorial.slider.slice(1), data.editorial.slider[0]]) {
    await next.click();
    assert.equal(await page.locator('.feature-title').textContent(), slug.get(id).title);
    assert.equal(await page.locator('.hero-link').getAttribute('href'), 'article.html?id=' + id);
    assert.equal(await page.locator('.hero-image img').getAttribute('data-photo'), String(slug.get(id).coverId));
    await assertFocus(next);
  }
  await next.press('ArrowLeft');
  assert.equal(await page.locator('.feature-title').textContent(), slug.get(data.editorial.slider.at(-1)).title);
  await page.locator('.slide-dot').first().press('Enter');
  assert.equal(await page.locator('.slide-dot[aria-current]').count(), 1);
  await page.locator('.hero-copy .tag').click();
  assert.match(page.url(), /tag=practice/);
  assert.ok((await links()).every(id => slug.get(id).tags.includes('practice')));
  console.log('F02, F04–F06: masthead, carousel, tags and target links');

  await goto('index.html');
  await page.getByRole('button', { name: 'Поиск', exact: true }).click();
  await page.locator('#global-search').fill('цифровые');
  await page.locator('#global-search').press('Enter');
  assert.equal(new URL(page.url()).searchParams.get('q'), 'цифровые');
  assert.ok((await links()).includes('clinic-digital'));
  await goto('catalog.html?type=article&tag=cardiology');
  await assertResults(['cardiology-reading']);
  await page.locator('[data-filter-field="0"]').click();
  await page.locator('[name=tag][value=education]').check();
  await page.getByRole('button', { name: 'Применить' }).click();
  assert.equal(await chips.count(), 2);
  assert.ok((await links()).includes('editorial-reading'));
  await page.getByRole('button', { name: 'Убрать фильтр Кардиология' }).click();
  assert.ok(!(await links()).includes('cardiology-reading'));
  await goto('catalog.html?type=article&tag=science&tag=cardiology&author=science-demo&q=публикацию&from=2026-12-01&to=2026-12-05');
  await assertResults(['evidence-context']);
  await goto('catalog.html?q=%20%20О%20ЧЕМ%20');
  assert.ok((await links()).includes('pharmacy-review'));
  await goto('catalog.html?q=%20%20');
  await resultCount(24);
  await goto('catalog.html?from=2026-12-08&to=2026-11-30&tag=неизвестно');
  await resultCount(24);
  assert.equal(new URL(page.url()).search, '');
  assert.match(await page.locator('.catalog-notice').textContent(), /Период сброшен/);
  await goto('catalog.html?from=2026-02-31');
  assert.equal(new URL(page.url()).search, '');
  await page.locator('[data-filter-field="2"]').click();
  await page.locator('#filter-from').fill('2026-12-08');
  await page.locator('#filter-to').fill('2026-11-30');
  await page.getByRole('button', { name: 'Применить' }).click();
  assert.ok(await page.locator('#filter-date-error').isVisible());
  await page.keyboard.press('Escape');
  await assertFocus(page.locator('[data-filter-field="2"]'));
  console.log('F03, F07–F11: search, author, type, tag OR, intersection, dates');

  await goto('catalog.html');
  const latest = (await links())[0];
  await page.locator('#catalog-sort').selectOption('oldest');
  assert.equal((await links())[0], 'digital-editorial');
  await page.locator('#catalog-sort').selectOption('title');
  assert.equal(await page.locator('.date-divider').count(), 0);
  await page.locator('#catalog-sort').selectOption('newest');
  assert.equal((await links())[0], latest);
  const list = await links();
  await page.getByRole('button', { name: 'Сетка', exact: true }).click();
  await assertResults(list);
  assert.equal(new URL(page.url()).searchParams.get('view'), 'grid');
  await page.locator('#load-more').click();
  assert.equal((await links()).length, 24);
  assert.ok(await page.locator('#load-more').isHidden());
  assert.equal(new URL(page.url()).searchParams.get('limit'), '24');
  const savedURL = page.url();
  const copy = await page.context().newPage();
  await copy.goto(savedURL);
  assert.deepEqual(await copy.locator('.results [data-publication]').evaluateAll(items => items.map(item => item.dataset.publication)), await links());
  await copy.close();
  const selected = page.locator('.results .publication-link').nth(16);
  await selected.scrollIntoViewIfNeeded();
  const y = await page.evaluate(() => scrollY);
  await selected.click();
  const returnLink = page.getByRole('link', { name: 'К результатам' });
  assert.match(await returnLink.getAttribute('href'), /^catalog\.html\?view=grid&limit=24$/);
  await returnLink.click();
  await page.waitForFunction(expected => Math.abs(scrollY - expected) < 70, y);
  assert.equal(page.url(), savedURL);
  await selected.click();
  await page.goBack();
  await page.waitForFunction(expected => Math.abs(scrollY - expected) < 70, y);
  assert.equal(page.url(), savedURL);
  await goto('catalog.html?q=несуществующаярубрика');
  assert.ok(await page.getByText('По вашему запросу ничего не найдено').isVisible());
  await page.getByRole('button', { name: 'Сбросить фильтры', exact: true }).click();
  await resultCount(24);
  console.log('F12–F17: sorting, view, limit, empty, new tab, Back and return-link scroll');

  for (const record of data.publications) {
    await goto('article.html?id=' + record.id);
    assert.equal(await page.locator('h1').textContent(), record.title);
    assert.ok(await page.locator('.article-body > p').count() >= 3);
    assert.equal(await page.locator('.article-cover img').getAttribute('data-photo'), String(record.coverId));
    assert.equal(await page.locator('.article-tags .tag').count(), record.tags.length);
    assert.ok(await page.locator('.related-grid .card').count() >= 3);
    assert.equal(await page.locator('.related-grid [data-publication="' + record.id + '"]').count(), 0);
  }
  for (const id of ['', 'missing-article', '%3Cimg%20src=x%20onerror=alert(1)%3E']) {
    await goto('article.html?id=' + id);
    assert.equal(await page.locator('h1').textContent(), 'Материал не найден');
  }
  await goto('article.html?from=https%3A%2F%2Fexample.test%2F');
  assert.equal(await page.locator('.back-link').getAttribute('href'), 'catalog.html');
  assert.equal(await page.locator('h1').textContent(), slug.get(data.editorial.defaultArticle).title);
  const initialProgress = await page.locator('.read-progress span').evaluate(el => el.style.transform);
  assert.equal(initialProgress, 'scaleX(0)');
  await page.locator('.toc a[href="#source"]').click();
  assert.match(page.url(), /#source$/);
  await page.waitForFunction(() => document.querySelector('.toc a[href="#source"]').getAttribute('aria-current') === 'location');
  await page.evaluate(() => window.scrollTo(0, document.querySelector('.article-body').getBoundingClientRect().bottom + scrollY - innerHeight + 70));
  await page.waitForFunction(() => document.querySelector('.read-progress span').style.transform === 'scaleX(1)');
  const cover = page.locator('.article-cover .image-expand');
  await cover.click();
  assert.ok(await page.locator('#photo-dialog').isVisible());
  await page.keyboard.press('Escape');
  await assertFocus(cover);
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: {
      writeText: async value => { window.copiedForTest = value; },
    } });
  });
  const share = page.locator('.article-byline .share-button');
  await share.click();
  assert.equal(await page.evaluate(() => window.copiedForTest), baseURL + 'article.html?id=' + data.editorial.defaultArticle);
  await page.evaluate(() => Object.defineProperty(navigator, 'clipboard', { value: undefined }));
  await share.click();
  assert.ok(await page.locator('#share-dialog').isVisible());
  assert.match(await page.locator('#share-url').inputValue(), /article\.html\?id=editorial-reading$/);
  await page.keyboard.press('Escape');
  await assertFocus(share);
  console.log('F18–F22: all 24 IDs, invalid ID, outline, progress, zoom, share, tags and related');

  await page.setViewportSize({ width: 390, height: 844 });
  await goto('index.html');
  await menu.press('Enter');
  assert.ok(await page.locator('#site-menu').isVisible());
  await page.keyboard.press('Escape');
  await assertFocus(menu);
  await menu.click();
  await page.locator('#site-menu').getByRole('link', { name: 'Архив новостей' }).click();
  await resultCount(14);
  await filter.click();
  await page.locator('[name=tag][value=cardiology]').check();
  await page.getByRole('button', { name: 'Отмена', exact: true }).click();
  await resultCount(14);
  await assertFocus(filter);
  await filter.click();
  assert.equal(await page.locator('[name=tag][value=cardiology]').isChecked(), false);
  await page.locator('[name=tag][value=cardiology]').check();
  await page.getByRole('button', { name: 'Применить' }).click();
  await assertResults(['cardiology-team']);
  await menu.click();
  await page.locator('#site-menu').getByRole('button', { name: 'Подписка' }).click();
  assert.ok(await page.locator('#site-info').isVisible());
  assert.equal(await page.locator('#site-info input').count(), 0);
  await page.keyboard.press('Escape');
  await assertFocus(menu);
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const name of ['login', 'archive', 'contests', 'authors', 'privacy', 'terms', 'doc-order']) {
    await goto('index.html');
    await page.locator('[data-panel="' + name + '"]:visible').first().click();
    assert.ok(await page.locator('#site-info').isVisible());
    await page.keyboard.press('Escape');
  }
  console.log('F23–F24: mobile drawer, staged filters, Escape, return focus and future panels');

  await goto('catalog.html?q=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E');
  assert.ok(await page.getByText('По вашему запросу ничего не найдено').isVisible());
  assert.equal(await page.locator('img[src="x"]').count(), 0);
  await page.evaluate(() => {
    const img = document.querySelector('.collection img[data-photo]');
    img.dispatchEvent(new Event('error'));
  });
  assert.equal(await page.locator('img[data-fallback]').first().getAttribute('src'), 'media/photo-unavailable.svg');
  console.log('F26–F27: missing media and safe URL/query handling');
}

async function main() {
  const server = await serve(0);
  const baseURL = 'http://127.0.0.1:' + server.address().port + '/';
  const browser = await chromium.launch();
  const issues = [];
  try {
    assert.equal(data.publications.length, 24);
    assert.equal(slug.size, 24);
    assert.equal(new Set(data.publications.map(item => item.coverId)).size, 24);
    for (const item of data.publications) {
      assert.ok(item.tags.length && item.tags.every(id => data.tags[id]) && media(item.coverId));
      assert.ok(existsSync(resolve(__dirname, '..', media(item.coverId).src)));
    }
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce', locale: 'ru-RU' });
    const page = await context.newPage();
    page.on('pageerror', error => issues.push(error.message));
    page.on('response', response => {
      if (response.status() >= 400) issues.push('HTTP ' + response.status() + ' ' + response.url());
    });
    page.on('request', request => {
      if (!request.url().startsWith(baseURL)) issues.push('External request ' + request.url());
    });
    for (const [width, height] of sizes) await layout(page, width, height, baseURL);
    await page.setViewportSize({ width: 1440, height: 900 });
    await functional(page, baseURL);
    await page.close();

    const off = await browser.newPage({ javaScriptEnabled: false });
    for (const name of baseline) {
      await off.goto(baseURL + name);
      assert.equal(await off.locator('h1').count(), 1);
      assert.ok(await off.locator('.noscript-message').isVisible());
      assert.ok(await off.getByRole('link', { name: 'К содержанию' }).count());
      assert.ok(!(await off.locator('main img').first().evaluate(img => img.complete && !img.naturalWidth)));
    }
    await off.close();
    assert.deepEqual(issues, []);
    console.log('F01, F25, F28: static routes, no JS fallback, no 404 or external runtime, local fonts');

    const a11y = await browser.newPage();
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await a11y.setViewportSize(viewport);
      for (const name of baseline) {
        await a11y.goto(baseURL + name);
        await a11y.addScriptTag({ path: resolve(tools, 'axe-core/axe.min.js') });
        const violations = await a11y.evaluate(async () => (await axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations);
        assert.deepEqual(violations.map(item => [item.id, item.nodes.map(node => node.target)]), []);
      }
    }
    await a11y.close();
    console.log('axe WCAG checks: desktop/mobile ×3, zero reported violations');

    for (const [name, engine, channel] of [
      ['Firefox', firefox], ['WebKit', webkit], ['Edge', chromium, 'msedge'], ['Chrome', chromium, 'chrome'],
    ]) {
      let other;
      try {
        other = await engine.launch(channel ? { channel } : {});
        const page = await other.newPage();
        await layout(page, 390, 844, baseURL);
        await layout(page, 1440, 900, baseURL);
        console.log('Cross-browser smoke:', name, other.version());
      } finally {
        await other?.close();
      }
    }
    console.log('Chromium', browser.version());
  } finally {
    await browser.close();
    server.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

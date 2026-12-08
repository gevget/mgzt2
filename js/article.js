(()=>{
  'use strict';
  if (!globalThis.MedGazeta) return;
  const { get, el, data, byId, link, arrowLink, icon, button, card, collection, photo, tagLink, meta,
    sectionHead, breadcrumbs, articleURL, safeCatalog, externalURL, session, byNewest,
    dialog, openDialog, markNav } = MedGazeta;
  const root = get('#page-content');
  const params = new URLSearchParams(location.search);
  const id = params.has('id') ? params.get('id') : data.editorial.defaultArticle;
  const record = /^[a-z0-9-]+$/.test(id) ? byId.get(id) : null;
  const from = safeCatalog(params.get('from'));
  if (!record) {
    document.title = 'Материал не найден — Медицинская газета';
    root.replaceChildren(el('div', { class: 'article-error' }, breadcrumbs([['Главная', 'index.html'], ['Материал не найден']]),
      el('h1', { class: 'page-title' }, 'Материал не найден'),
      el('p', { class: 'lead' }, 'Проверьте адрес или выберите публикацию в каталоге.'),
      link(from ?? 'catalog.html', 'Открыть каталог', 'button button--lime')));
    return;
  }
  const format = { news: 'Новость', article: 'Статья', longread: 'Лонгрид' }[record.type];
  const type = record.type === 'news' ? 'news' : 'article';
  markNav(type);
  document.title = `${record.title} — Медицинская газета`;
  get('meta[name="description"]').content = record.deck;
  get('meta[property="og:title"]').content = record.title;
  get('meta[property="og:description"]').content = record.deck;
  get('meta[property="og:image"]').content = data.media[record.coverId]?.src ?? 'media/photo-unavailable.svg';

  const words = record.blocks.flatMap(({ type: block, text, items }) => block === 'p' ? [text] : items ?? [])
    .join(' ').trim().split(/\s+/).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  const canonical = new URL(articleURL(record.id), location.href).href;
  const status = el('span', { class: 'share-status visually-hidden', role: 'status' });
  const share = () => button([icon('share'), 'Поделиться'], 'button share-button requires-js', { 'data-share': '' });
  const returnLink = link(from ?? 'catalog.html', [icon('left'), from ? 'К результатам' : 'В каталог'], 'text-link back-link');
  if (from) {
    returnLink.addEventListener('click', () => session('mgzt:return', from));
  }

  const top = el('div', { class: 'article-top' },
    breadcrumbs([['Главная', 'index.html'], [type === 'news' ? 'Новости' : 'Статьи', `catalog.html?type=${type}`], [record.title]]),
    returnLink);
  const header = el('header', { class: 'article-head' },
    el('div', { class: 'feature-label' }, tagLink(record.tags[0]),
      el('span', { class: 'kicker' }, format), el('span', { class: 'micro demo-indicator' }, 'Демонстрационный материал')),
    el('h1', { class: 'article-title' }, record.title),
    el('p', { class: 'lead' }, record.deck),
    el('div', { class: 'article-byline' },
      meta(record, { withTime: record.type === 'news' }), el('span', { class: 'micro read-time' }, `${minutes} мин чтения`), share()));

  const zoomDialog = dialog('photo-dialog', 'Фотография', [], 'photo-dialog');
  function mediaFigure(assetId, caption, cover = false) {
    const asset = data.media[assetId];
    const wide = cover && record.type === 'longread';
    const img = photo(assetId, {
      eager: cover, dimensions: wide ? [1600, 900] : [1280, 853],
      sizes: wide ? '(max-width: 767px) 100vw, 1280px' : '(max-width: 767px) 100vw, 890px',
    });
    const text = el('figcaption', { class: 'micro' }, caption ? `${caption} ` : '',
      'Иллюстративное фото', asset ? el('span', {}, ' · ', link(asset.source, `${asset.credit} / Pexels`)) : '');
    const zoom = button(icon('expand'), 'icon-button image-expand requires-js', { 'aria-label': 'Увеличить фотографию' });
    zoom.addEventListener('click', () => {
      const zoomed = photo(assetId, { sizes: '90vw' });
      zoomed.loading = 'eager';
      zoomDialog.querySelector('.dialog-content').replaceChildren(el('figure', {}, zoomed, text.cloneNode(true)));
      openDialog(zoomDialog, zoom);
    });
    if (asset) img.addEventListener('error', () => {
      zoom.hidden = true;
      text.replaceChildren('Редакционная иллюстрация · фотография недоступна');
    }, { once: true });
    return el('figure', { class: `figure${cover ? ' article-cover' : ''}` },
      el('div', { class: 'figure-image' }, img, asset ? zoom : null), text);
  }

  const blockRenderers = {
    p: block => el('p', {}, block.text),
    h2: block => el('h2', { id: block.id, tabindex: '-1' }, block.text),
    figure: block => mediaFigure(block.id, block.text),
    takeaways: block => el('aside', { class: 'takeaways', 'aria-label': 'Коротко о главном' },
      el('div', { class: 'kicker' }, 'Коротко о главном'),
      el('ul', {}, block.items.map(text => el('li', {}, text)))),
    table: block => el('div', { class: 'reading-table', tabindex: '0', role: 'region', 'aria-label': block.caption },
      el('table', {}, el('caption', {}, block.caption),
        el('thead', {}, el('tr', {}, block.headers.map(header => el('th', { scope: 'col' }, header)))),
        el('tbody', {}, block.rows.map(row => el('tr', {}, row.map(cell => el('td', {}, cell))))))),
  };
  const body = el('div', { class: `article-body article-body--${record.type}`, id: 'article-body' },
    record.blocks.map(block => blockRenderers[block.type]?.(block)));
  const headings = [...body.querySelectorAll('h2')];
  const tocLinks = headings.map(heading => link(`#${heading.id}`, heading.textContent));
  const toc = headings.length >= 3 ? el('aside', { class: 'toc' },
    el('details', {}, el('summary', {}, 'Содержание'),
      el('nav', { 'aria-label': 'Оглавление статьи' }, el('ol', {}, tocLinks.map(item => el('li', {}, item)))))) : null;
  const sources = record.sources.flatMap(source => {
    const url = externalURL(source.url);
    return url ? [el('li', {}, link(url, source.label))] : [];
  });
  const after = el('div', { class: 'article-after' },
    el('section', { class: 'article-sources', 'aria-labelledby': 'sources-title' },
      el('h2', { id: 'sources-title' }, 'Источники'),
      el('p', {}, 'Демонстрационный редакционный текст.'),
      sources.length ? el('ul', {}, sources) : null),
    el('div', { class: 'article-tags', 'aria-label': 'Темы материала' }, record.tags.map(tag => tagLink(tag))),
    el('div', { class: 'article-end-actions' }, share(), status));

  const reading = el('div', { class: `reading-layout${toc ? ' reading-layout--toc' : ''}` },
    toc, el('div', { class: 'reading-main' }, body, after),
    toc ? el('aside', { class: 'reading-actions requires-js', 'aria-label': 'Действия с материалом' }, share()) : null);
  const relevance = candidate => candidate.tags.filter(tag => record.tags.includes(tag)).length;
  const related = data.publications.filter(candidate => candidate.id !== id).sort((a, b) =>
    relevance(b) - relevance(a) || Number(b.type === record.type) - Number(a.type === record.type) || byNewest(a, b)).slice(0, 3);
  const exclude = [id, ...related.map(item => item.id)];
  const relatedSection = el('section', { class: 'related-section', 'aria-labelledby': 'related-title' },
    sectionHead('По теме', `catalog.html?tag=${record.tags[0]}`, 'Все материалы по теме', 'related-title'),
    el('div', { class: 'related-grid' }, related.map(item => card(item, { variant: 'related', deck: false }))));
  root.replaceChildren(top,
    el('article', { class: `reading reading--${record.type}` }, header, mediaFigure(record.coverId, '', true), reading),
    relatedSection,
    el('div', { class: 'article-collections' },
      type !== 'news' ? collection('choice', { exclude }) : null,
      collection('trends', { exclude }), type === 'news' ? MedGazeta.advert('article') : null));
  document.body.append(zoomDialog);

  const shareInput = el('input', { id: 'share-url', type: 'url', readonly: '', value: canonical });
  const shareDialog = dialog('share-dialog', 'Ссылка на материал',
    [el('label', { for: shareInput.id }, 'Скопируйте адрес'), shareInput]);
  document.body.append(shareDialog);
  root.addEventListener('click', async event => {
    const trigger = event.target.closest('[data-share]');
    if (!trigger) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: record.title, url: canonical });
        status.textContent = 'Ссылка отправлена.';
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(canonical);
      status.textContent = 'Ссылка скопирована.';
      const label = trigger.lastChild;
      label.textContent = 'Скопировано';
      clearTimeout(trigger.feedbackTimer);
      trigger.feedbackTimer = setTimeout(() => { label.textContent = 'Поделиться'; }, 2400);
    } catch {
      openDialog(shareDialog, trigger);
      shareInput.focus();
      shareInput.select();
      status.textContent = 'Адрес выделен для ручного копирования.';
    }
  });

  if (toc) {
    const wide = matchMedia('(min-width: 768px)');
    const details = toc.querySelector('details');
    const sync = () => { details.open = wide.matches; };
    sync();
    wide.addEventListener('change', sync);
    function updateCurrent() {
      const current = headings.findLast(heading => heading.getBoundingClientRect().top <= 130) ?? headings[0];
      tocLinks.forEach(item => {
        if (item.hash === `#${current.id}`) item.setAttribute('aria-current', 'location');
        else item.removeAttribute('aria-current');
      });
    }
    let observer;
    function observeHeadings() {
      observer?.disconnect();
      observer = new IntersectionObserver(updateCurrent, { rootMargin: `0px 0px -${Math.max(0, innerHeight - 130)}px 0px` });
      headings.forEach(heading => observer.observe(heading));
    }
    observeHeadings();
    window.addEventListener('resize', observeHeadings);
    window.addEventListener('hashchange', () => requestAnimationFrame(updateCurrent));
    details.addEventListener('click', event => {
      if (!wide.matches && event.target.closest('a')) details.open = false;
    });
  }

  if (record.type === 'longread') {
    const bar = el('div', { class: 'read-progress', 'aria-hidden': 'true' });
    const fill = el('span', {});
    bar.append(fill);
    document.body.append(bar);
    let frame = 0;
    function updateProgress() {
      frame = 0;
      const rect = body.getBoundingClientRect();
      const distance = Math.max(1, rect.height - innerHeight + 40);
      const progress = rect.top >= 40 ? 0 : Math.min(1, (40 - rect.top) / distance);
      fill.style.transform = `scaleX(${progress})`;
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(updateProgress); };
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    new ResizeObserver(schedule).observe(body);
    updateProgress();
  }

  if (location.hash) {
    requestAnimationFrame(() => document.getElementById(location.hash.slice(1))?.scrollIntoView());
  }
})();

(()=>{
  'use strict';
  const data = globalThis.MedGazetaData;
  if (!Array.isArray(data?.publications) || !data.publications.length) {
    const notice = document.createElement('p');
    const home = document.createElement('a');
    notice.className = 'noscript-message';
    notice.setAttribute('role', 'status');
    home.href = 'index.html';
    home.textContent = 'Перейти на главную';
    notice.append('Не удалось загрузить данные. Попробуйте обновить страницу. ', home);
    document.getElementById('main').prepend(notice);
    return;
  }
  const byId = new Map(data.publications.map(record => [record.id, record]));
  const moscow = { timeZone: 'Europe/Moscow' };
  const dateFormat = new Intl.DateTimeFormat('ru-RU', { ...moscow, day: 'numeric', month: 'long', year: 'numeric' });
  const hourFormat = new Intl.DateTimeFormat('ru-RU', { ...moscow, hour: '2-digit', minute: '2-digit' });
  const dateParts = new Intl.DateTimeFormat('en-CA', { ...moscow, day: '2-digit', month: '2-digit', year: 'numeric' });
  const collator = new Intl.Collator('ru');
  const get = selector => document.querySelector(selector);
  const own = (dictionary, key) => Object.hasOwn(dictionary, key);

  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    for (const [name, value] of Object.entries(attrs ?? {})) {
      if (value !== null && value !== undefined) node.setAttribute(name, String(value));
    }
    node.append(...children.flat().filter(child => child !== null && child !== undefined));
    return node;
  }

  function icon(name) {
    if (name === 'search') return el('img', { class: 'icon', src: 'public/icons/search.svg', alt: '', width: 20, height: 20 });
    const paths = {
      menu: 'M3 6h18M3 12h18M3 18h18',
      close: 'M6 6l12 12M18 6 6 18',
      left: 'M20 12H4m7-7-7 7 7 7',
      right: 'M4 12h16m-7-7 7 7-7 7',
      upRight: 'M5 19 19 5M8 5h11v11',
      weather: 'M5 17h13a4 4 0 0 0 0-8h-1A6 6 0 0 0 6 9a4 4 0 0 0-1 8z',
      filters: 'M3 7h18M3 17h18M8 4v6m8 4v6',
      list: 'M4 5h16M4 12h16M4 19h16',
      grid: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
      share: 'M12 16V3m-5 5 5-5 5 5M5 13v8h14v-8',
      document: 'M6 3h8l4 4v14H6zM14 3v5h5M9 12h6m-6 4h6',
      expand: 'M8 4H4v4m12-4h4v4M4 16v4h4m12-4v4h-4',
    };
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    const path = document.createElementNS(ns, 'path');
    for (const [key, value] of Object.entries({
      class: 'icon', viewBox: '0 0 24 24', width: '20', height: '20', fill: 'none',
      stroke: 'currentColor', 'stroke-width': '1.65', 'stroke-linecap': 'round',
      'stroke-linejoin': 'round', 'aria-hidden': 'true',
    })) svg.setAttribute(key, value);
    path.setAttribute('d', paths[name]);
    svg.append(path);
    return svg;
  }

  const link = (href, label, cls, attrs) => el('a', { href, class: cls, ...attrs }, label);
  const button = (label, cls, attrs) => el('button', { type: 'button', class: cls, ...attrs }, label);
  const arrowLink = (url, label, cls = 'text-link') => link(url, [label, icon('upRight')], cls);
  const panelButton = (label, panel, cls = 'text-button') => button(label, `${cls} requires-js`, { 'data-panel': panel });
  const tagLink = (tag, cls = 'tag') => link(`catalog.html?tag=${tag}`, data.tags[tag], cls);
  const authorLink = id => link(`catalog.html?author=${id}`, data.authors[id], 'author');
  const shortDate = value => dateFormat.format(new Date(value)).replace(/ \d{4}\s*г\.$/u, '');
  const dayKey = value => {
    const parts = Object.fromEntries(dateParts.formatToParts(new Date(value)).map(({ type, value }) => [type, value]));
    return `${parts.year}-${parts.month}-${parts.day}`;
  };
  const time = (stamp, withTime = false) => el('time', { datetime: stamp },
    shortDate(stamp) + (withTime ? `, ${hourFormat.format(new Date(stamp))}` : ''));
  const byNewest = (a, b) => Date.parse(b.publishedAt) - Date.parse(a.publishedAt) || collator.compare(a.id, b.id);

  function articleURL(id, from) {
    const params = new URLSearchParams({ id });
    if (from) params.set('from', from);
    return `article.html?${params}`;
  }

  function externalURL(value) {
    try {
      const url = new URL(value);
      return ['https:', 'http:'].includes(url.protocol) ? url.href : null;
    } catch {
      return null;
    }
  }

  function searchText(value) {
    return value.normalize('NFC').toLocaleLowerCase('ru-RU').replaceAll('ё', 'е');
  }

  function validDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value ?? '')) return '';
    const date = new Date(`${value}T00:00:00Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : '';
  }

  function readCatalog(params) {
    const allowed = (key, values, fallback) => values.includes(params.get(key)) ? params.get(key) : fallback;
    const allTags = [...new Set(params.getAll('tag'))];
    const rawAuthor = params.get('author');
    const from = validDate(params.get('from'));
    const to = validDate(params.get('to'));
    const dateError = Boolean(from && to && from > to);
    const rawLimit = Number(params.get('limit'));
    return {
      type: allowed('type', ['all', 'news', 'article'], 'all'),
      tags: allTags.filter(tag => own(data.tags, tag)),
      unknownTag: allTags.some(tag => !own(data.tags, tag)),
      author: own(data.authors, rawAuthor) ? rawAuthor : '',
      from: dateError ? '' : from,
      to: dateError ? '' : to,
      dateError,
      q: (params.get('q') ?? '').trim().slice(0, 200),
      sort: allowed('sort', ['newest', 'oldest', 'title'], 'newest'),
      view: allowed('view', ['list', 'grid'], 'list'),
      limit: rawLimit > 0 && rawLimit % 12 === 0 ? Math.min(rawLimit, 12 * Math.ceil(data.publications.length / 12)) : 12,
    };
  }

  function catalogURL(state) {
    const params = new URLSearchParams();
    if (state.type !== 'all') params.set('type', state.type);
    state.tags.forEach(tag => params.append('tag', tag));
    for (const key of ['author', 'from', 'to', 'q']) {
      if (state[key]) params.set(key, state[key]);
    }
    if (state.sort !== 'newest') params.set('sort', state.sort);
    if (state.view !== 'list') params.set('view', state.view);
    if (state.limit > 12) params.set('limit', state.limit);
    return params.size ? `catalog.html?${params}` : 'catalog.html';
  }

  function safeCatalog(value) {
    if (!/^catalog\.html(?:\?[^#]*)?$/.test(value ?? '') || value.includes('\\')) return null;
    const [, query = ''] = value.split(/\?(.*)/s);
    return catalogURL(readCatalog(new URLSearchParams(query)));
  }

  function session(key, value) {
    try {
      if (value === undefined) return sessionStorage.getItem(key);
      sessionStorage.setItem(key, value);
    } catch {
      return null;
    }
  }

  function fallbackPhoto(img) {
    img.removeAttribute('srcset');
    img.src = 'media/photo-unavailable.svg';
    img.alt = 'Редакционная иллюстрация. Фотография недоступна.';
    img.dataset.fallback = 'true';
  }

  function photo(id, { sizes = '100vw', eager = false, dimensions = [640, 427] } = {}) {
    const asset = data.media[id];
    const img = el('img', {
      alt: asset?.alt ?? 'Редакционная иллюстрация. Фотография недоступна.',
      width: dimensions[0], height: dimensions[1], class: 'editorial-photo',
      loading: eager ? 'eager' : 'lazy', decoding: 'async',
      fetchpriority: eager ? 'high' : null,
      src: asset?.src ?? 'media/photo-unavailable.svg', srcset: asset?.srcset, sizes,
      'data-photo': id,
    });
    img.style.objectPosition = asset?.focalPoint ?? 'center';
    return img;
  }

  function meta(record, { author = true, withTime = false } = {}) {
    return el('div', { class: 'meta' }, time(record.publishedAt, withTime), author ? authorLink(record.authorId) : null);
  }

  function card(record, { variant = 'standard', level = 3, from = '', deck = true, author = true } = {}) {
    const url = articleURL(record.id, from);
    const compact = variant === 'compact';
    const sizes = {
      compact: '128px', feed: '(max-width: 359px) 100vw, (max-width: 767px) 112px, 160px',
      strip: '(max-width: 767px) 32vw, 200px', feature: '(max-width: 767px) 100vw, (max-width: 1199px) 90vw, 660px',
      standard: '(max-width: 767px) 100vw, 350px', related: '(max-width: 767px) 90vw, 320px',
    };
    return el('article', { class: `card card--${variant}`, 'data-publication': record.id },
      el('div', { class: 'card-copy' },
        tagLink(record.tags[0]),
        el(`h${level}`, { class: 'card-title' }, link(url, record.title, 'publication-link')),
        !compact && deck ? el('p', { class: 'deck' }, record.deck) : null,
        meta(record, { author: !compact && author, withTime: record.type === 'news' })),
      link(url, photo(record.coverId, { sizes: sizes[variant] }), 'card-image', {
        tabindex: '-1', 'aria-label': record.title,
      }));
  }

  function sectionHead(title, href, label, id) {
    return el('div', { class: 'section-head' }, el('h2', { id }, title), href ? arrowLink(href, label) : null);
  }

  function advert(placement = 'side') {
    return el('aside', { class: `advert advert--${placement}`, 'aria-label': 'Рекламное место' },
      el('span', { class: 'kicker' }, 'Реклама'),
      el('span', { class: 'micro' }, 'Демонстрационное место'));
  }

  function collection(kind, { exclude = [], limit, ad = false, headingLevel = 2, from = '' } = {}) {
    const title = kind === 'choice' ? 'Выбор редакции' : 'Тренды';
    const entries = data.editorial[kind].filter(id => !exclude.includes(id)).slice(0, limit ?? data.editorial[kind].length);
    if (!entries.length) return null;
    return el('aside', { class: `collection collection--${kind}`, 'aria-label': title },
      el(`h${headingLevel}`, { class: 'rail-title' }, title),
      ...entries.map((id, index) => card(byId.get(id), { variant: index === 0 ? 'standard' : 'compact', level: headingLevel + 1, deck: false, author: false, from })),
      ad ? advert() : null);
  }

  function breadcrumbs(items) {
    return el('nav', { class: 'breadcrumbs', 'aria-label': 'Хлебные крошки' },
      el('ol', {}, items.map(([name, url]) => el('li', {}, url ? link(url, name) : el('span', { 'aria-current': 'page' }, name)))));
  }

  document.addEventListener('error', event => {
    const img = event.target;
    if (img instanceof HTMLImageElement && img.matches('[data-photo]') && !img.dataset.fallback) fallbackPhoto(img);
  }, true);
  document.querySelectorAll('img[data-photo]').forEach(img => {
    if (img.complete && !img.naturalWidth) fallbackPhoto(img);
  });

  globalThis.MedGazeta = {
    data, byId, el, get, icon, link, arrowLink, button, panelButton, tagLink, authorLink,
    time, hourFormat, dateFormat, dayKey, byNewest, collator, articleURL, externalURL,
    searchText, validDate, readCatalog, catalogURL, safeCatalog, session, photo, meta,
    card, sectionHead, collection, advert, breadcrumbs,
  };
})();

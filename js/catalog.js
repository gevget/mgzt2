(()=>{
  'use strict';
  if (!globalThis.MedGazeta) return;
  const { data, get, el, link, icon, button, card, collection, breadcrumbs, searchText, validDate,
    dayKey, shortDate, byNewest, collator, readCatalog, catalogURL, session, dialog, openDialog, markNav } = MedGazeta;
  const typeNames = { all: 'Все', news: 'Новости', article: 'Статьи' };
  const pageTitles = { all: 'Все материалы', news: 'Новости', article: 'Статьи' };
  const sortNames = { newest: 'Сначала новые', oldest: 'Сначала ранние', title: 'По заголовку' };
  const indexed = data.publications.map(record => ({
    record, day: dayKey(record.publishedAt),
    text: searchText([record.title, record.deck, data.authors[record.authorId],
      ...record.tags.map(tag => data.tags[tag]),
      ...record.blocks.flatMap(block => [block.text, block.caption, ...(block.items ?? []), ...(block.rows ?? []).flat()]),
    ].join(' ')),
  }));
  history.scrollRestoration = 'manual';

  const root = get('#page-content');
  const intro = el('div', { class: 'catalog-intro' });
  const types = el('nav', { class: 'type-tabs', 'aria-label': 'Тип материала' });
  const query = el('input', { id: 'catalog-query', type: 'search', name: 'q', maxlength: 200, placeholder: 'Поиск по материалам' });
  const search = el('form', { class: 'catalog-search requires-js', role: 'search' },
    el('label', { for: 'catalog-query', class: 'visually-hidden' }, 'Поиск по каталогу'), query,
    el('button', { type: 'submit', class: 'icon-button', 'aria-label': 'Найти в каталоге' }, icon('search')));
  const filters = button([icon('filters'), el('span', {}, 'Фильтры')], 'button filter-open requires-js', { 'aria-haspopup': 'dialog' });
  const filtersText = filters.querySelector('span');
  const filterShortcuts = ['Темы', 'Автор', 'Период'].map((name, index) => button(name, 'button filter-shortcut requires-js', {
    'aria-haspopup': 'dialog', 'data-filter-field': index,
  }));
  const sort = el('select', { id: 'catalog-sort' }, Object.entries(sortNames).map(([id, name]) => el('option', { value: id }, name)));
  const sortGroup = el('div', { class: 'sort-field requires-js' }, el('label', { class: 'visually-hidden', for: 'catalog-sort' }, 'Сортировка'), sort);
  const views = ['list', 'grid'].map(id => button([icon(id), el('span', {}, id === 'list' ? 'Лента' : 'Сетка')], 'view-button', {
    'aria-label': id === 'list' ? 'Лента' : 'Сетка', 'data-view': id, 'aria-pressed': 'false',
  }));
  const viewGroup = el('div', { class: 'view-switch requires-js', role: 'group', 'aria-label': 'Композиция каталога' }, views);
  const toolbar = el('div', { class: 'catalog-toolbar' }, search, filters, ...filterShortcuts, sortGroup);
  const status = el('p', { class: 'result-count micro', role: 'status' });
  const notice = el('p', { class: 'catalog-notice', role: 'status', hidden: '' });
  const chips = el('div', { class: 'chips requires-js' });
  const metaBar = el('div', { class: 'results-meta' }, status, viewGroup, chips);
  const output = el('div', { class: 'results', id: 'results' });
  const load = button('Показать ещё', 'button button--lime requires-js', { id: 'load-more' });
  const end = el('p', { class: 'micro', id: 'all-shown' }, 'Все материалы показаны');
  const center = el('section', { class: 'editorial-main', 'aria-label': 'Результаты каталога' },
    output, el('div', { class: 'load-row' }, load, end));
  const columns = el('div', { class: 'editorial-columns catalog-columns' }, center);
  root.replaceChildren(intro, types, toolbar, notice, metaBar, columns);

  const tagInputs = Object.entries(data.tags).map(([id, name]) => el('label', { class: 'check' },
    el('input', { type: 'checkbox', name: 'tag', value: id }), name));
  const author = el('select', { id: 'filter-author', name: 'author' }, el('option', { value: '' }, 'Все авторы'),
    Object.entries(data.authors).map(([id, name]) => el('option', { value: id }, name)));
  const start = el('input', { id: 'filter-from', name: 'from', type: 'date' });
  const finish = el('input', { id: 'filter-to', name: 'to', type: 'date' });
  const dateError = el('p', { class: 'field-error', id: 'filter-date-error', role: 'alert', hidden: '' },
    'Дата начала должна быть раньше даты окончания или совпадать с ней.');
  start.setAttribute('aria-describedby', dateError.id);
  finish.setAttribute('aria-describedby', dateError.id);
  const filterReset = button('Сбросить', 'button button--outline');
  const filterForm = el('form', { id: 'filter-form' },
    el('fieldset', {}, el('legend', {}, 'Темы'), el('div', { class: 'filter-tags' }, tagInputs)),
    el('div', { class: 'field' }, el('label', { for: author.id }, 'Автор'), author),
    el('fieldset', {}, el('legend', {}, 'Период публикации'),
      el('div', { class: 'date-fields' },
        el('div', { class: 'field' }, el('label', { for: start.id }, 'От'), start),
        el('div', { class: 'field' }, el('label', { for: finish.id }, 'До'), finish)), dateError),
    el('div', { class: 'dialog-actions' }, el('button', { type: 'submit', class: 'button button--lime' }, 'Применить'),
      filterReset, button('Отмена', 'text-button', { 'data-close': '' })));
  const filterDialog = dialog('catalog-filters', 'Фильтры', filterForm, 'filter-dialog');
  document.body.append(filterDialog);

  let state = readCatalog(new URLSearchParams(location.search));
  let renderedKey = '';
  const countText = count => {
    const form = new Intl.PluralRules('ru').select(count);
    return `${count} ${({ one: 'материал', few: 'материала', many: 'материалов', other: 'материала' })[form]}`;
  };

  function readResults() {
    const words = searchText(state.q).split(/\s+/).filter(Boolean);
    return indexed.filter(({ record, day, text }) =>
      (state.type === 'all' || (state.type === 'news' ? record.type === 'news' : record.type !== 'news')) &&
      (!state.tags.length || state.tags.some(tag => record.tags.includes(tag))) &&
      (!state.author || record.authorId === state.author) &&
      (!state.from || day >= state.from) && (!state.to || day <= state.to) &&
      words.every(word => text.includes(word))).map(({ record }) => record).sort((a, b) => {
        if (state.sort === 'title') return collator.compare(a.title, b.title) || collator.compare(a.id, b.id);
        if (state.sort === 'oldest') return Date.parse(a.publishedAt) - Date.parse(b.publishedAt) || collator.compare(a.id, b.id);
        return byNewest(a, b);
      });
  }

  function go(next, method = 'pushState') {
    state = { ...state, dateError: false, unknownTag: false, ...next };
    update(method);
  }

  function clear() {
    go(readCatalog(new URLSearchParams()));
    query.focus({ preventScroll: true });
  }

  function update(method) {
    const records = readResults();
    state.limit = Math.min(state.limit, 12 * Math.max(1, Math.ceil(records.length / 12)));
    renderedKey = catalogURL(state);
    if (renderedKey !== location.pathname.split('/').pop() + location.search) history[method](null, '', renderedKey);
    render(records);
  }

  function renderChips() {
    const entries = [
      ...state.tags.map(tag => [data.tags[tag], { tags: state.tags.filter(item => item !== tag) }]),
      ...(state.author ? [[data.authors[state.author], { author: '' }]] : []),
      ...(state.from || state.to ? [[`${state.from || '…'} — ${state.to || '…'}`, { from: '', to: '' }]] : []),
      ...(state.q ? [[`«${state.q}»`, { q: '' }]] : []),
    ];
    chips.replaceChildren(...entries.map(([label, patch]) => {
      const control = button([el('span', {}, label), icon('close')], 'chip', { 'aria-label': `Убрать фильтр ${label}` });
      control.addEventListener('click', () => {
        go({ ...patch, limit: 12 });
        (chips.querySelector('button') ?? (filters.offsetWidth ? filters : filterShortcuts[0])).focus({ preventScroll: true });
      });
      return control;
    }));
    if (entries.length || state.type !== 'all' || state.sort !== 'newest' || state.view !== 'list' || state.limit !== 12) {
      const reset = button('Сбросить всё', 'text-button reset-results');
      reset.addEventListener('click', clear);
      chips.append(reset);
    }
    const count = state.tags.length + Number(Boolean(state.author)) + Number(Boolean(state.from || state.to));
    filtersText.textContent = count ? `Фильтры (${count})` : 'Фильтры';
  }

  function render(records) {
    const heading = state.tags.length === 1 && state.type === 'all' ? data.tags[state.tags[0]] : pageTitles[state.type];
    const crumb = state.type === 'news' ? 'Архив новостей' : pageTitles[state.type];
    intro.replaceChildren(
      breadcrumbs([['Главная', 'index.html'], [crumb]]),
      el('h1', { class: 'page-title' }, heading),
      el('p', { class: 'lead' }, 'Новости, статьи и лонгриды о медицине и здравоохранении.'));
    document.title = `${heading} — Медицинская газета`;
    types.replaceChildren(...Object.entries(typeNames).map(([type, name]) => link(
      catalogURL({ ...state, type, limit: 12 }), name, 'type-tab',
      { 'data-type': type, 'aria-current': state.type === type ? 'page' : null },
    )));
    query.value = state.q;
    sort.value = state.sort;
    views.forEach(control => control.setAttribute('aria-pressed', String(control.dataset.view === state.view)));
    markNav(state.type);
    notice.hidden = !state.unknownTag && !state.dateError;
    notice.textContent = [
      state.unknownTag ? 'Тема из ссылки отсутствует в каталоге. Остальные параметры применены.' : '',
      state.dateError ? 'В ссылке дата начала позже даты окончания. Период сброшен.' : '',
    ].filter(Boolean).join(' ');
    status.textContent = countText(records.length);
    renderChips();

    output.className = `results results--${state.view}`;
    columns.dataset.view = state.view;
    const visible = records.slice(0, state.limit);
    let previousDay = '';
    const items = [];
    for (const record of visible) {
      const day = dayKey(record.publishedAt);
      if (state.view === 'list' && state.sort !== 'title' && day !== previousDay) {
        items.push(el('h2', { class: 'date-divider' }, MedGazeta.time(record.publishedAt)));
      }
      previousDay = day;
      items.push(card(record, {
        variant: state.view === 'list' ? 'feed' : 'standard',
        level: state.view === 'list' && state.sort !== 'title' ? 3 : 2,
        from: renderedKey,
      }));
    }
    if (!items.length) {
      const reset = button('Сбросить фильтры', 'button button--lime requires-js');
      reset.addEventListener('click', clear);
      items.push(el('div', { class: 'empty-state' }, el('h2', {}, 'По вашему запросу ничего не найдено'),
        el('p', {}, 'Измените запрос или уберите часть фильтров.'), reset));
    }
    output.replaceChildren(...items);
    load.hidden = visible.length >= records.length;
    end.hidden = !records.length || !load.hidden;
    columns.querySelectorAll('.collection').forEach(item => item.remove());
    columns.append(collection('choice', { from: renderedKey }), collection('trends', { ad: true, from: renderedKey }));
  }

  types.addEventListener('click', event => {
    const tab = event.target.closest('[data-type]');
    if (!tab || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || tab.dataset.type === state.type) return;
    event.preventDefault();
    go({ type: tab.dataset.type, limit: 12 });
    types.querySelector('[aria-current]').focus({ preventScroll: true });
  });
  search.addEventListener('submit', event => {
    event.preventDefault();
    go({ q: query.value.trim().slice(0, 200), limit: 12 });
  });
  sort.addEventListener('change', () => go({ sort: sort.value, limit: 12 }));
  views.forEach(control => control.addEventListener('click', () => {
    if (state.view !== control.dataset.view) go({ view: control.dataset.view });
  }));
  load.addEventListener('click', () => {
    const oldLimit = state.limit;
    go({ limit: oldLimit + 12 }, 'replaceState');
    output.querySelectorAll('.publication-link')[oldLimit]?.focus();
  });

  function fillDraft(draft) {
    filterForm.querySelectorAll('[name="tag"]').forEach(input => { input.checked = draft.tags.includes(input.value); });
    author.value = draft.author;
    start.value = draft.from;
    finish.value = draft.to;
    dateError.hidden = true;
    start.removeAttribute('aria-invalid');
    finish.removeAttribute('aria-invalid');
  }

  [filters, ...filterShortcuts].forEach(control => control.addEventListener('click', () => {
    fillDraft(state);
    openDialog(filterDialog, control);
    [filterForm.querySelector('input'), author, start][Number(control.dataset.filterField ?? 0)].focus();
  }));
  filterReset.addEventListener('click', () => fillDraft({ tags: [], author: '', from: '', to: '' }));
  filterForm.addEventListener('submit', event => {
    event.preventDefault();
    const from = validDate(start.value);
    const to = validDate(finish.value);
    if (from && to && from > to) {
      dateError.hidden = false;
      start.setAttribute('aria-invalid', 'true');
      finish.setAttribute('aria-invalid', 'true');
      start.focus();
      return;
    }
    const tags = [...filterForm.querySelectorAll('[name="tag"]:checked')].map(input => input.value);
    go({ tags, author: author.value, from, to, limit: 12 });
    filterDialog.close();
  });

  function save() {
    session(`mgzt:scroll:${renderedKey}`, String(scrollY));
  }
  async function restore() {
    const position = Number(session(`mgzt:scroll:${renderedKey}`) ?? 0);
    if (position <= 0) return;
    const key = renderedKey;
    await document.fonts.ready;
    requestAnimationFrame(() => { if (key === renderedKey) scrollTo(0, position); });
  }

  root.addEventListener('click', event => {
    if (event.target.closest('a[href^="article.html"]')) save();
  });
  window.addEventListener('pagehide', save);
  update('replaceState');
  const requestedReturn = session('mgzt:return') === renderedKey;
  if (requestedReturn) session('mgzt:return', '');
  if (requestedReturn || performance.getEntriesByType('navigation')[0]?.type === 'back_forward') {
    if (document.readyState === 'complete') restore();
    else window.addEventListener('load', restore, { once: true });
  }
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  window.addEventListener('popstate', () => {
    state = readCatalog(new URLSearchParams(location.search));
    update('replaceState');
    restore();
  });
})();

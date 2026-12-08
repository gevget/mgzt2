(()=>{
  'use strict';
  if (!globalThis.MedGazeta) return;
  const { data, el, get, icon, link, button, panelButton, dateFormat, hourFormat } = MedGazeta;
  const page = document.body.dataset.page;
  const nav = [
    ['Газета', 'index.html#latest-issue'],
    ['Подписка', null, 'subscription'],
    ['Архив новостей', 'catalog.html?type=news'],
    ['Статьи', 'catalog.html?type=article'],
    ['Правотека', 'index.html#law-library'],
    ['Конкурсы', null, 'contests'],
    ['Наши авторы', null, 'authors'],
    ['Контакты', 'index.html#contacts'],
  ];
  const panels = {
    subscription: ['Подписка', 'В подписке предусмотрен доступ на 1, 6 и 12 месяцев и покупка отдельного номера. Условия и оформление появятся на следующем этапе.'],
    login: ['Войти', 'Личный кабинет, регистрация и восстановление доступа появятся на следующем этапе.'],
    contests: ['Конкурсы', 'Здесь появятся условия, сроки и документы редакционных конкурсов.'],
    authors: ['Наши авторы', 'Профили авторов появятся после согласования. Сейчас в каталоге можно найти материалы демонстрационной редакции и обзорных групп.'],
    archive: ['Архив номеров', 'Каталог выпусков, PDF и покупка отдельного номера появятся на следующем этапе.'],
    law: ['Нормативные документы', 'В Правотеке будут карточки нормативных документов со ссылками на официальные источники и файлами. Сейчас доступны демонстрационные образцы.'],
    clinical: ['Клинические рекомендации', 'В будущем разделе появятся согласованные документы и ссылки на их официальные источники.'],
    feedback: ['Обратная связь', 'Каналы обратной связи появятся после согласования с редакцией.'],
    privacy: ['Политика обработки персональных данных', 'Редакция разместит утверждённую политику перед запуском регистрации.'],
    terms: ['Пользовательское соглашение', 'Редакция опубликует согласованный документ перед запуском личного кабинета.'],
    about: ['О газете', 'Демонстрационный выпуск показывает редакционную модель профессионального издания. Утверждённая история и сведения о редакции появятся в следующей версии.'],
  };
  for (const doc of data.documents) {
    panels[`doc-${doc.id}`] = [doc.title, `${doc.description} Номер, дата и ведомство будут добавлены после согласования.`];
  }

  const logo = () => el('img', { src: 'media/masthead.webp', alt: 'Медицинская газета', width: 660, height: 214 });
  function navLinks() {
    return nav.map(([name, url, panel]) => url ? link(url, name, null, { 'data-nav': url }) : panelButton(name, panel));
  }

  function searchForm(id) {
    return el('form', { class: 'header-search', role: 'search', action: 'catalog.html', method: 'get' },
      el('label', { for: id, class: 'visually-hidden' }, 'Поиск по материалам'),
      el('input', { id, name: 'q', type: 'search', placeholder: 'Поиск по материалам', maxlength: 200 }),
      el('button', { class: 'icon-button', type: 'submit', 'aria-label': 'Найти материалы' }, icon('search')));
  }

  function header() {
    return [
      el('div', { class: 'top-rule' }),
      el('div', { class: 'container masthead' },
        el('div', { class: 'mast-info' },
          el('time', { class: 'mast-date', 'data-clock': '' }, 'Дата и время Москвы'),
          el('span', { class: 'mast-weather' }, icon('weather'), 'Погода недоступна')),
        button(icon('menu'), 'icon-button mast-menu requires-js', { 'aria-label': 'Меню', 'aria-haspopup': 'dialog', 'data-open': 'site-menu' }),
        link('index.html', logo(), 'mast-logo', { 'aria-label': 'Медицинская газета — главная' }),
        el('div', { class: 'mast-actions' },
          button([icon('search'), el('span', {}, 'Поиск')], 'icon-button mast-search requires-js', { 'aria-label': 'Поиск', 'aria-haspopup': 'dialog', 'data-open': 'site-search' }),
          panelButton('Войти', 'login', 'mast-login'),
          link('index.html#latest-issue', 'Подписка', 'button button--lime mast-subscribe', { 'data-panel': 'subscription' }))),
      el('nav', { class: 'container mast-nav', 'aria-label': 'Главное меню' }, navLinks()),
      el('noscript', {}, el('nav', { class: 'container nojs-nav', 'aria-label': 'Навигация без JavaScript' },
        link('catalog.html?type=news', 'Архив новостей'), link('catalog.html?type=article', 'Статьи'), link('index.html#contacts', 'Контакты'))),
    ];
  }

  function footer() {
    const group = (title, items) => el('div', { class: 'footer-group' }, el('h2', {}, title), ...items);
    return el('div', { class: 'container' },
      el('div', { class: 'footer-grid' },
        el('div', { class: 'footer-brand' }, link('index.html', logo()), el('p', {}, 'Профессиональное медицинское издание.')),
        group('Карта сайта', [
          link('index.html', 'Главная'), link('index.html#latest-issue', 'Газета'), link('catalog.html?type=news', 'Архив новостей'),
          link('catalog.html?type=article', 'Статьи'), link('index.html#law-library', 'Правотека'),
          panelButton('Клинические рекомендации', 'clinical'), panelButton('Конкурсы', 'contests'),
          panelButton('Наши авторы', 'authors'),
        ]),
        group('Читателям', [
          panelButton('Подписка', 'subscription'), panelButton('Архив номеров', 'archive'), link('index.html#contacts', 'Контакты'),
          panelButton('Обратная связь', 'feedback'),
          el('p', { class: 'footer-note' }, 'Контакты и реквизиты редакции появятся после согласования.'),
        ]),
        group('Документы', [panelButton('Политика обработки данных', 'privacy'), panelButton('Пользовательское соглашение', 'terms')])),
      el('div', { class: 'footer-base' },
        el('span', {}, '© ', el('span', { 'data-year': '' }, '2026'), ' Медицинская газета'),
        el('span', {}, 'Демонстрационный прототип')));
  }

  function dialog(id, title, content, cls = '') {
    return el('dialog', { class: `dialog ${cls}`, id, 'aria-labelledby': `${id}-title` },
      el('div', { class: 'dialog-top' }, el('h2', { id: `${id}-title` }, title),
        button(icon('close'), 'icon-button', { 'aria-label': 'Закрыть', 'data-close': '' })),
      el('div', { class: 'dialog-content' }, content));
  }

  function openDialog(node, trigger) {
    if (node.open) return;
    if (trigger instanceof HTMLElement) {
      node.addEventListener('close', () => {
        if (trigger.isConnected) trigger.focus({ preventScroll: true });
      }, { once: true });
    }
    node.showModal();
  }
  function markNav(type) {
    const current = type === 'news' ? 'catalog.html?type=news' : type === 'article' ? 'catalog.html?type=article' : '';
    document.querySelectorAll('[data-nav]').forEach(item => {
      if (item.dataset.nav === current) item.setAttribute('aria-current', 'page');
      else item.removeAttribute('aria-current');
    });
  }

  const headerRoot = get('#site-header');
  const footerRoot = get('#contacts');
  if (!headerRoot.querySelector('.masthead')) headerRoot.replaceChildren(...header());
  if (!footerRoot.querySelector('.footer-grid')) footerRoot.replaceChildren(footer());

  const clockRow = el('div', { class: 'menu-clock micro' },
    el('time', { 'data-clock': '' }), el('span', {}, 'Москва · Погода недоступна'));
  const menu = dialog('site-menu', 'Меню',
    [el('nav', { class: 'drawer-nav', 'aria-label': 'Мобильное меню' }, ...navLinks(), panelButton('Войти', 'login')), clockRow], 'drawer');
  const search = dialog('site-search', 'Поиск', searchForm('global-search'));
  search.querySelector('input').setAttribute('autofocus', '');
  const info = dialog('site-info', 'Раздел', []);
  document.body.append(menu, search, info);

  function clock() {
    const now = new Date();
    document.querySelectorAll('[data-clock]').forEach(item => {
      item.dateTime = now.toISOString();
      item.textContent = `${dateFormat.format(now).replace(/ \d{4}\s*г\.$/u, '')} · ${hourFormat.format(now)} МСК`;
    });
  }
  clock();
  setInterval(clock, 15000);
  document.querySelectorAll('[data-year]').forEach(item => {
    item.textContent = new Intl.DateTimeFormat('ru-RU', { year: 'numeric', timeZone: 'Europe/Moscow' }).format(new Date());
  });

  document.addEventListener('click', event => {
    const control = event.target.closest('button, a');
    if (!control) {
      if (event.target instanceof HTMLDialogElement && event.target.classList.contains('dialog')) event.target.close();
      return;
    }
    if (control.hasAttribute('data-close')) control.closest('dialog').close();
    if (control.dataset.open) openDialog(document.getElementById(control.dataset.open), control);
    if (control.dataset.panel) {
      const panel = panels[control.dataset.panel];
      if (!panel) return;
      event.preventDefault();
      const parent = control.closest('dialog');
      const trigger = parent === menu ? get('.mast-menu') : control;
      if (parent) parent.close();
      get('#site-info-title').textContent = panel[0];
      info.querySelector('.dialog-content').replaceChildren(
        el('p', { class: 'kicker' }, 'В разработке'),
        el('p', {}, panel[1]),
        el('p', {}, 'Сейчас доступны главная, каталог и чтение материалов.'),
        link('catalog.html', 'Открыть каталог', 'button button--lime'));
      openDialog(info, trigger);
    } else if (control.closest('.drawer-nav') && control.tagName === 'A') {
      menu.close();
    }
  });

  document.documentElement.classList.add('js');
  Object.assign(MedGazeta, { dialog, openDialog, markNav, page });
})();

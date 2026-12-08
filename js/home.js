(()=>{
  'use strict';
  if (!globalThis.MedGazeta) return;
  const { data, byId, get, el, link, arrowLink, panelButton, button, icon, photo, tagLink, meta, card,
    articleURL, sectionHead, collection, advert, byNewest } = MedGazeta;
  const { editorial } = data;
  const wrap = (id, label, cls, ...children) => el('section', { id, class: `home-section ${cls}`, 'aria-labelledby': label }, ...children);
  const title = (id, name, url, action) => sectionHead(name, url, action, id);
  const lead = id => card(byId.get(id), { variant: 'feature', level: 3 });

  const previous = button(icon('left'), 'icon-button carousel-button', { 'aria-label': 'Предыдущий слайд' });
  const next = button(icon('right'), 'icon-button carousel-button', { 'aria-label': 'Следующий слайд' });
  const count = el('span', { class: 'slide-count', 'aria-hidden': 'true' });
  const dots = editorial.slider.map((id, index) => button(el('span', {}), 'slide-dot', {
    'aria-label': `Слайд ${index + 1} из ${editorial.slider.length}: ${byId.get(id).title}`,
  }));
  const slides = el('div', { class: 'hero-slide', id: 'hero-slide' });
  const announcement = el('p', { class: 'visually-hidden', role: 'status' });
  const carousel = el('section', { id: 'featured', class: 'feature', 'aria-label': 'В центре внимания', 'aria-roledescription': 'Карусель' },
    slides,
    el('div', { class: 'slide-controls requires-js' }, count, el('div', { class: 'slide-dots' }, dots),
      el('div', { class: 'slide-arrows' }, previous, next)),
    announcement);
  const typeLabel = { news: 'Новость', article: 'Статья', longread: 'Лонгрид' };
  let active = 0;

  function show(index, announce = true) {
    active = (index + editorial.slider.length) % editorial.slider.length;
    const record = byId.get(editorial.slider[active]);
    const url = articleURL(record.id);
    slides.replaceChildren(
      link(url, photo(record.coverId, {
        eager: !announce, sizes: '(max-width: 899px) 100vw, (max-width: 1439px) 56vw, 840px',
        dimensions: [1600, 1000],
      }), 'hero-image', { tabindex: '-1', 'aria-label': record.title }),
      el('div', { class: 'hero-copy' },
        el('div', { class: 'feature-label' }, tagLink(record.tags[0]), el('span', { class: 'kicker' }, typeLabel[record.type])),
        el('h2', { class: 'feature-title' }, record.title),
        el('p', { class: 'lead' }, record.deck),
        meta(record, { withTime: record.type === 'news' }),
        arrowLink(url, 'Читать материал', 'hero-link text-link')));
    count.textContent = `${String(active + 1).padStart(2, '0')} / 04`;
    dots.forEach((dot, position) => {
      if (position === active) dot.setAttribute('aria-current', 'true');
      else dot.removeAttribute('aria-current');
    });
    if (announce) announcement.textContent = `Слайд ${active + 1} из ${editorial.slider.length}. ${record.title}`;
  }
  previous.addEventListener('click', () => show(active - 1));
  next.addEventListener('click', () => show(active + 1));
  dots.forEach((dot, index) => dot.addEventListener('click', () => show(index)));
  carousel.addEventListener('keydown', event => {
    if (!event.target.closest('.slide-controls') || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(active + (event.key === 'ArrowLeft' ? -1 : 1));
  });
  show(0, false);

  const latest = data.publications.filter(item => item.type === 'news').sort(byNewest).slice(0, 6);
  const news = wrap('news', 'news-title', 'news-section',
    title('news-title', 'Главные новости', 'catalog.html?type=news', 'Все новости'),
    el('div', { class: 'editorial-columns' },
      el('div', { class: 'editorial-main' }, lead(editorial.main),
        el('div', { class: 'secondary' }, editorial.secondary.slice(0, 2).map(id => card(byId.get(id), { deck: false })),
          card(byId.get(editorial.secondary[2]), { variant: 'compact' })),
        el('section', { class: 'latest-feed', 'aria-labelledby': 'latest-title' },
          el('h3', { id: 'latest-title', class: 'rail-title' }, 'Последние новости'),
          latest.map(record => card(record, { variant: 'compact', level: 4 })),
          arrowLink('catalog.html?type=news', 'Открыть ленту'))),
      collection('choice', { headingLevel: 3 }), collection('trends', { ad: true, headingLevel: 3 })));

  const articles = wrap('articles', 'articles-title', '',
    title('articles-title', 'Статьи', 'catalog.html?type=article', 'Все статьи'),
    el('div', { class: 'magazine' }, lead(editorial.articles[0]),
      el('div', { class: 'magazine-list' }, editorial.articles.slice(1).map(id => card(byId.get(id), { variant: 'strip' })))));
  const about = wrap('about', 'about-title', 'about',
    el('div', { class: 'about-copy' },
      el('h2', { id: 'about-title' }, 'Слово о газете'),
      el('p', {}, '«Медицинская газета» — профессиональное издание о работе медицинского сообщества, науке и организации здравоохранения.'),
      el('p', {}, 'В цифровом выпуске короткие новости соседствуют с разбором источников и длинными текстами для вдумчивого чтения.'),
      panelButton('О газете', 'about', 'text-button text-link')),
    photo(18287623, { sizes: '(max-width: 767px) 100vw, 55vw' }));

  const law = wrap('law-library', 'law-title', '',
    title('law-title', 'Правотека'),
    el('div', { class: 'law-layout' },
      el('div', { class: 'law-records' }, data.documents.map(doc => el('article', { class: 'law-record' },
        icon('document'), el('div', {}, el('p', { class: 'kicker' }, `${doc.type} · Образец`),
          el('h3', {}, doc.title), el('p', {}, doc.description),
          el('p', { class: 'micro' }, 'Номер, дата и ведомство уточняются')),
        button(icon('upRight'), 'icon-button law-open requires-js', { 'data-panel': `doc-${doc.id}`, 'aria-label': `Описание документа: ${doc.title}` })))),
      el('aside', { class: 'law-note' },
        el('h3', {}, 'Нормативные документы'),
        el('p', {}, 'В Правотеке будут приказы, разъяснения и ссылки на официальные источники.'),
        panelButton('О разделе', 'law', 'text-button text-link'))));

  const technology = wrap('technology', 'technology-title', '',
    title('technology-title', 'Новые технологии', 'catalog.html?tag=digital-medicine', 'Все материалы'),
    el('div', { class: 'tech-grid' }, lead(editorial.technology[0]),
      editorial.technology.slice(1).map(id => card(byId.get(id)))));
  const { issue } = data;
  const issueSection = wrap('latest-issue', 'issue-title', 'issue',
    el('div', { class: 'issue-visual' },
      el('div', { class: 'issue-paper' },
        el('img', { src: 'media/masthead.webp', alt: '', width: 660, height: 214, loading: 'lazy' }),
        photo(issue.coverId, { sizes: '220px' }),
        el('span', { class: 'issue-label' }, issue.label))),
    el('div', { class: 'issue-copy' },
      el('p', { class: 'kicker' }, 'Печатная газета'),
      el('h2', { id: 'issue-title' }, issue.title), el('p', {}, issue.description),
      el('div', { class: 'issue-actions' }, panelButton('Подписаться', 'subscription', 'button button--lime'),
        panelButton('Архив номеров', 'archive', 'button button--outline'))));
  const quotes = wrap('quotes', 'quotes-title', '',
    title('quotes-title', 'Цитаты'),
    el('div', { class: 'quotes-grid' }, data.quotes.map(quote =>
      el('figure', { class: 'quote' }, el('blockquote', {}, el('p', {}, `«${quote.text}»`)),
        el('figcaption', { class: 'micro' },
          el('img', { src: `media/${quote.portrait}`, alt: '', width: 56, height: 56, loading: 'lazy' }),
          el('div', {}, el('strong', {}, 'Демонстрационная цитата'),
            el('span', {}, 'Имя и должность — после согласования')))))));

  get('#page-content').replaceChildren(
    el('h1', { class: 'visually-hidden' }, 'Медицинская газета'),
    carousel, news, el('div', { id: 'ad-top', class: 'ad-band' }, advert('wide')),
    articles, about, law, technology, issueSection, quotes);
})();

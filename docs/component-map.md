# NewsKit → Медицинская газета

Паттерны адаптированы к нативной разметке. Слой foundations описывает бренд, нейтрали, интервалы и размеры. Typography presets отвечают за роли текста. Component defaults задаются общими классами, например `.button`, `.tag`, `.card`. [Темизация NewsKit](https://www.newskit.co.uk/theme/theming/overview/) · [Токены](https://www.newskit.co.uk/theme/foundations/design-tokens/) · [Typography presets](https://www.newskit.co.uk/theme/presets/typography-presets/)

| Паттерн | HTML-эквивалент и решение V2 |
|---|---|
| [Grid](https://www.newskit.co.uk/components/grid/) / [Stack](https://www.newskit.co.uk/components/stack/) / [Block](https://www.newskit.co.uk/components/block/) | `layout.css`, `.container`, CSS Grid с 4/8/12 колонками, композиции по шаблонам. |
| [Headline](https://www.newskit.co.uk/components/headline/) / [Link](https://www.newskit.co.uk/components/link/) | Семантические заголовки, Inter Tight для дисплейных ролей, ссылки с видимым фокусом. |
| [Card](https://www.newskit.co.uk/components/card/) / [Card Composable](https://www.newskit.co.uk/components/card-composable/) / [Image](https://www.newskit.co.uk/components/image/) | `card()` в `js/core.js`, варианты feature, standard, compact, feed, strip, related. Один таб-стоп у заголовка, независимые ссылки на тему и автора. Фото в отдельной области с известными пропорциями. |
| [Tag](https://www.newskit.co.uk/components/tag/) | `.tag` ведёт к выдаче по теме. Удаляемый фильтр представлен кнопкой с названием действия. |
| [Button](https://www.newskit.co.uk/components/button/) | `.button` и `.icon-button` используют яркий акцент, контур и видимый фокус. Карусель применяет те же кнопки и короткое live-объявление. |
| [Tabs](https://www.newskit.co.uk/components/tabs/) | В каталоге переключатели типа ведут по URL. Активную ссылку отмечает `aria-current`. |
| [Text Field](https://www.newskit.co.uk/components/text-field/) / [Select](https://www.newskit.co.uk/components/select/) / [Checkbox](https://www.newskit.co.uk/components/checkbox/) | Нативные поля, подписи, группы и состояние ошибки. Поиск применяется по Enter или кнопке. Даты и темы сохраняются при применении. |
| [Drawer](https://www.newskit.co.uk/components/drawer/) / [Modal](https://www.newskit.co.uk/components/modal/) | `dialog.showModal()` для меню, поиска, фильтров, информационных панелей и фотографий. Есть кнопка закрытия, Escape и возврат фокуса. |
| [Divider](https://www.newskit.co.uk/components/divider/) / [Breadcrumbs](https://www.newskit.co.uk/components/breadcrumbs/) | Горизонтальные и вертикальные линии, ориентиры каталога и публикации, `nav > ol`. |

Публичная архитектура Figma Kit сверена по описаниям Web Components, Theme Library и связям с foundations в Design Overview и Design Quickstart. Подключение к внутреннему файлу NK-Web Components вернуло отказ доступа Figma MCP. Публичная страница Community не открылась через доступный веб-инструмент. Компонентный маппинг опирается на проверяемую документацию NewsKit. [Design Overview](https://www.newskit.co.uk/getting-started/design/design-overview/) · [Design Quickstart](https://www.newskit.co.uk/getting-started/design/design-quickstart/) · [Community Kit](https://www.figma.com/community/file/1225806088244139801)

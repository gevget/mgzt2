# Запуск «Медицинской газеты 2.0»

Из корня проекта запустите любой статический HTTP-сервер. Например, при установленном Node.js:

```powershell
node qa/static-server.cjs
```

Откройте [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Если порт занят, передайте другой номер, например `node qa/static-server.cjs 8081`. При установленном Python подойдёт и `python -m http.server 8080`.

| Страница | Локальный адрес |
|---|---|
| Главная | [index.html](http://127.0.0.1:8080/index.html) |
| Каталог | [catalog.html](http://127.0.0.1:8080/catalog.html) |
| Статьи о кардиологии | [catalog.html?type=article&tag=cardiology](http://127.0.0.1:8080/catalog.html?type=article&tag=cardiology) |
| Лонгрид | [article.html](http://127.0.0.1:8080/article.html) |
| Новость | [article.html?id=laboratory-work](http://127.0.0.1:8080/article.html?id=laboratory-work) |

Для статического хостинга достаточно трёх HTML-файлов и папок `css/`, `js/`, `fonts/`, `media/`, `public/icons/`. Все ресурсы подключены относительными путями. Редакционные данные лежат в `js/data.js`. Изменения корпуса требуют повторной генерации начальной HTML-разметки для режима с отключённым JavaScript.

## Повторная проверка

Playwright и axe-core нужны для QA. Эти инструменты можно установить во временную папку.

```powershell
$qaTools = Join-Path $env:TEMP 'mgzt-qa-tools'
npm install --prefix $qaTools --no-audit --no-fund playwright axe-core
node (Join-Path $qaTools 'node_modules/playwright/cli.js') install chromium firefox webkit
$env:MGZT_QA_MODULES = Join-Path $qaTools 'node_modules'
node qa/snapshots.cjs
node qa/check.cjs
node qa/zoom.cjs
node qa/capture.cjs
```

Кроссбраузерная часть также использует установленные Chrome и Edge. Скриншоты находятся в [qa/screenshots](../qa/screenshots). Результаты и ограничения описаны в [отчёте](implementation-report.md).

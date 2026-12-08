# Медицинская газета 2.0 — Digital Editorial

Статический прототип профессионального медицинского издания с 24 демонстрационными публикациями.

- [Главная](https://gevget.github.io/mgzt2/)
- [Каталог](https://gevget.github.io/mgzt2/catalog.html)
- [Лонгрид](https://gevget.github.io/mgzt2/article.html)

## Запуск локально

Запустите из корня репозитория любой статический HTTP-сервер. Например, `node qa/static-server.cjs` или `python -m http.server 8080`. Откройте [http://127.0.0.1:8080/](http://127.0.0.1:8080/). Страницы работают на HTML, CSS и Vanilla JavaScript, а изображения и шрифты хранятся локально.

GitHub Actions публикует сайт при обновлении ветки `main`.

[Инструкция запуска и повторной проверки](docs/README.md) · [Отчёт и скриншоты](docs/implementation-report.md) · [Медиаманифест](docs/asset-manifest.md)

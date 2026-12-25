# ByAzen для Tauri

## Запуск

Конфигурация tauri.conf.json включает всю папку web. Точка входа на Windows — src/main.rs. Окно загружает web/index.html. Порядок обычных скриптов важен. Сначала загружаются мост и утилиты, затем фабрики модулей, затем renderer.js, renderer-extra.js и desktop.js. Фабрики получают объект dependencies с геттерами общего состояния. Внутри фабрик обращайтесь к нему при вызове функций, чтобы не читать переменные до инициализации.

## Где менять функции

| Область | Файлы |
|---|---|
| Окно, трей, системные сочетания | src/main.rs, src/desktop.rs, src/keys.rs |
| Команды WebView и сохранение настроек | web/bridge.js, src/ipc.rs, src/storage.rs |
| Вход, Яндекс Музыка, каталог и поток | src/auth.rs, src/music.rs, src/catalog.rs, src/stream.rs |
| Рекомендации и статистика | web/modules/api |
| Очередь, эквалайзер, кроссфейд и аудиовыход | web/modules/audio, web/output-worklet.js, src/output.rs |
| Тексты | src/lyrics.rs, web/modules/lyrics |
| Навигация, настройки, темы и сочетания | web/modules/ui, web/modules/theme, web/modules/hotkeys |
| Полноэкранный плеер и Three.js | web/modules/visualizer3d, web/assets/vinyl |
| Общие функции | web/modules/utils |
| Стили | web/styles, порядок импорта задан в web/styles.css и web/desktop.css |

## Проверки из корня проекта

В Windows с настроенными Rust GNU и Node.js выполните команды ниже. Node.js нужен для тестов фронтенда. Скрипт сборки сам запускает тесты Rust.

~~~powershell
node tools/web-test.cjs
node tools/audio-output-test.cjs
node tools/radio-test.cjs
node tools/mix-rotation-test.cjs
node tools/stats-test.cjs
cargo check --release --locked
./build.ps1 -Release
~~~

Для проверки окна запустите tools/qa.ps1 в отдельном процессе PowerShell после сборки. Скрипт использует тестовый профиль byazen-test во временном каталоге. Часть проверок обращается к музыкальным сервисам. Для проверки входа в основной аккаунт нужен отдельный ручной сеанс.

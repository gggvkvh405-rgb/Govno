<p align="center">
  <img src="web/assets/logo.png" width="96" alt="ByAzen">
</p>

## ByAzen 3.0.0 — ребрендинг meoWWave

Проект полностью переименован в **ByAzen** на базе кода meoWWave 3.0.0 (Rust + Tauri).

- **Новое имя везде:** окно, трей, установщик, `ByAzen.exe`, `ByAzen-Setup-3.0.0.exe`, `ByAzen-Tauri-3.0.0.zip`, папка загрузок `ByAzen`, идентификатор приложения `fun.byazen.tauri.preview`, крейт `byazen-tauri`.
- **Новая чёрно-белая иконка:** чёрный скруглённый квадрат, белая буква «A» и бары звуковой волны (`icon.ico`, `web/assets/logo.png`, векторный исходник — `assets/icon.svg`). Регенерация: `python3 tools/make-icon.py`.
- **Свой репозиторий релизов:** проверка и установка обновлений теперь смотрят в [gggvkvh405-rgb/Govno](https://github.com/gggvkvh405-rgb/Govno/releases), а не в исходный meoWWave.
- **Удалён счётчик активности:** постоянный UUID устройства больше не отправляется на сторонний сервер при запуске.
- Внутренние идентификаторы IPC и хранилища переименованы (`byazen:…`, `window.byazen`, ключи вида `ByAzen:…`), поэтому сохранённые данные старого приложения не переносятся автоматически.

Скачай **[установщик EXE](https://github.com/gggvkvh405-rgb/Govno/releases/download/v3.0.0/ByAzen-Setup-3.0.0.exe)** или распакуй **[ZIP](https://github.com/gggvkvh405-rgb/Govno/releases/download/v3.0.0/ByAzen-Tauri-3.0.0.zip)** целиком и запусти `ByAzen.exe`. Нужны Windows x64 и [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/).

Сборка без цифровой подписи.

[Все версии](https://github.com/gggvkvh405-rgb/Govno/releases) · [Сообщить об ошибке](https://github.com/gggvkvh405-rgb/Govno/issues/new)

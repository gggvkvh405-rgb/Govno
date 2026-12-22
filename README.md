<p align="center">
<img src="assets/icons/icon.png" width="140" alt="ByAzen" />
</p>

<h1 align="center">ByAzen</h1>

<p align="center">
<b>SoundCloud на компьютере. Каким он должен быть.</b><br>
Без рекламы. Без капчи. Бесплатно на Windows, macOS и Linux.
</p>

<p align="center">
<a href="https://github.com/gggvkvh405-rgb/Govno/releases">Скачать ByAzen</a>
</p>

---

ByAzen — десктопный клиент для SoundCloud: музыка, лайки, плейлисты,
чаты, комнаты «Слушать вместе», темы оформления, мини-плеер и трей —
в нативном окне, без браузера.

## Возможности

- Библиотека, поиск по SoundCloud и локальный каталог, офлайн-загрузки
- Волна-подборки, подкасты, видео в плеере и «Моменты»
- Чаты и комнаты совместного прослушивания
- Темы оформления и живые обои, собственный CSS
- Мини-плеер, горячие клавиши, статус в Discord и OBS
- Эквалайзер, тексты песен в такт, кроссфейд и нормализация громкости
- Голосовой ассистент, итоги прослушиваний, рекап и статистика

Интерфейс переведён на 10 языков. Учётная запись и музыка — те же,
что в SoundCloud: вход выполняется на стороне SoundCloud.

## Сборка из исходников

Нужны Node 22+ с pnpm 10+ и Rust (см. `rust-toolchain.toml`):

```bash
(cd ui && pnpm install --frozen-lockfile && pnpm build)
cargo build --release -p scd-shell-native --locked
```

Для Linux также понадобятся системные зависимости WebKitGTK и ALSA
(полный список и команды проверки — в [docs/technical.md](docs/technical.md)).

## Прочее

- Вопросы и баги: [GitHub issues](https://github.com/gggvkvh405-rgb/Govno/issues)
- Лицензия: MIT, см. [LICENSE](LICENSE)

ByAzen — независимый проект и не аффилирован с SoundCloud. Основан на
открытом коде SoundCloud-Desktop (MIT); бренд, иконки и идентификаторы
приложения заменены на собственные.

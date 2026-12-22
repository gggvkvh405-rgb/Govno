"""Рисует логотип и значок ByAzen (нужен Pillow: pip install pillow). Запуск: python assets/make_icon.py

Дизайн — строго чёрно-белый:
- значок: чёрный скруглённый квадрат, белая надпись «ByAzen», буква A инвертирована
  (чёрная буква на белой плашке) — это и есть фирменный знак;
- в самых мелких размерах (16–32 px, панель задач, Проводник) слово не прочитать — там «B.»;
- логотип (assets/logo.png) — чёрный квадрат без скругления с надписью «ByAzen.»;
- заодно пересобираются картинки сайта: docs/img/icon.png, docs/img/logo.png и docs/img/banner.jpg.

Шрифт по умолчанию — фирменный Unbounded из static/fonts (лежит в репозитории, поэтому
картинка получится одинаковой на любой машине). Путь к своему шрифту можно передать
первым аргументом: python assets/make_icon.py C:\\Windows\\Fonts\\GOTHICB.TTF
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

HERE = Path(__file__).parent
ROOT = HERE.parent
BLACK = (0, 0, 0, 255)
WHITE = (255, 255, 255, 255)
GREY = (160, 160, 160, 255)

FONT_CANDIDATES = [
    ROOT / "static" / "fonts" / "Unbounded-Variable.ttf",   # фирменный шрифт из репозитория
    Path(r"C:\Windows\Fonts\GOTHICB.TTF"),                   # Century Gothic Bold (Windows)
    Path("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"),
    Path(r"C:\Windows\Fonts\arialbd.ttf"),                   # Arial Bold (Windows)
]


def load_font(size: int) -> ImageFont.FreeTypeFont:
    candidates = [Path(sys.argv[1])] if len(sys.argv) > 1 else []
    candidates += FONT_CANDIDATES
    for path in candidates:
        if path.exists():
            font = ImageFont.truetype(str(path), size)
            try:   # у Unbounded вес — ось вариативного шрифта
                font.set_variation_by_axes([800])
            except Exception:
                pass
            return font
    raise SystemExit("Не нашёл шрифт: положите Unbounded-Variable.ttf в static/fonts или укажите путь аргументом")


def fit_font(draw: ImageDraw.ImageDraw, text: str, target_w: int, target_h: int | None = None) -> ImageFont.FreeTypeFont:
    """Подбирает размер шрифта, чтобы надпись заняла target_w (и не выше target_h)."""
    size = max(8, target_w // 6)
    for _ in range(6):
        font = load_font(size)
        l, t, r, b = draw.textbbox((0, 0), text, font=font)
        w, h = r - l, b - t
        scale = target_w / w
        if target_h:
            scale = min(scale, target_h / h)
        new_size = max(8, int(size * scale * 0.98))
        if new_size == size:
            break
        size = new_size
    return load_font(size)


def draw_word(draw: ImageDraw.ImageDraw, text: str, cx: float, cy: float, font, fill=WHITE, chip_index: int | None = None) -> None:
    """Надпись ровно по центру (cx, cy) — по видимым очертаниям букв.
    chip_index — индекс буквы, которую рисуют наоборот: чёрной на белой плашке.
    Слово при этом собирается из трёх кусков («By» + A + «zen») с зазорами вокруг
    плашки, иначе соседние буквы залезали бы на плашку и рвались на её краях."""
    l, t, r, b = draw.textbbox((0, 0), text, font=font)
    y = cy - (b - t) / 2 - t
    if chip_index is None or not (0 <= chip_index < len(text)):
        draw.text((cx - (r - l) / 2 - l, y), text, font=font, fill=fill)
        return
    prefix, letter, suffix = text[:chip_index], text[chip_index], text[chip_index + 1:]
    la, ta, ra, ba = draw.textbbox((0, 0), letter, font=font)
    pad_x, pad_y = (ra - la) * 0.10, (ba - ta) * 0.10
    gap = pad_x * 1.4
    chip_w = (ra - la) + pad_x * 2
    total = draw.textlength(prefix, font=font) + gap + chip_w + gap + draw.textlength(suffix, font=font)
    x = cx - total / 2
    draw.text((x, y), prefix, font=font, fill=fill)
    chip_x = x + draw.textlength(prefix, font=font) + gap
    radius = min(chip_w, (ba - ta) + pad_y * 2) * 0.24
    draw.rounded_rectangle(
        [chip_x, y + ta - pad_y, chip_x + chip_w, y + ba + pad_y],
        radius=radius, fill=WHITE)
    draw.text((chip_x + pad_x - la, y), letter, font=font, fill=BLACK)
    draw.text((chip_x + chip_w + gap, y), suffix, font=font, fill=fill)


def square_icon(size: int, text: str, width_share: float, radius_frac: float, chip: bool) -> Image.Image:
    """Чёрный (со скруглением radius_frac — доля стороны) квадрат и белая надпись по центру."""
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=size * radius_frac, fill=BLACK)
    font = fit_font(d, text, int(size * width_share), int(size * 0.55))
    draw_word(d, text, size / 2, size / 2, font, chip_index=text.index("A") if chip and "A" in text else None)
    return img


def wide_logo(width: int, height: int, background=None) -> Image.Image:
    """Логотип на прозрачном фоне (или чёрном): «ByAzen.» белым, A — инверсией."""
    img = Image.new("RGBA", (width, height), background if background else (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    font = fit_font(d, "ByAzen.", int(width * 0.92), int(height * 0.72))
    draw_word(d, "ByAzen.", width / 2, height / 2, font, chip_index=2)
    return img


def banner(width: int = 1600, height: int = 800) -> Image.Image:
    """Баннер для README и сайта: чёрный фон, белая надпись ByAzen., слоган и значок справа."""
    img = Image.new("RGB", (width, height), (10, 10, 10))
    d = ImageDraw.Draw(img)
    # Тонкие серые полосы эквалайзера снизу — монохромная «волна», без цвета.
    for i in range(48):
        h = [45, 85, 30, 115, 60, 150, 75, 40][i % 8]
        x = i * (width // 48)
        shade = 38 + (i % 5) * 7
        d.rounded_rectangle([x + 8, height - h, x + 24, height], radius=8, fill=(shade, shade, shade))

    # Значок справа (с мягкой серой тенью) — тот же, что в установщике и на панели задач.
    icon = square_icon(1024, "ByAzen", 0.76, 0.22, chip=True).resize((500, 500), Image.LANCZOS)
    shadow = Image.new("RGBA", (560, 560), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle([30, 30, 529, 529], radius=110, fill=(0, 0, 0, 180))
    img.paste(shadow.filter(ImageFilter.GaussianBlur(24)), (width - 640, 150), shadow.filter(ImageFilter.GaussianBlur(24)))
    img.paste(icon, (width - 620, 150), icon)

    # Надпись и слоган слева.
    font = fit_font(d, "ByAzen.", 720, 200)
    draw_word(d, "ByAzen.", 110 + 360, 300, font, chip_index=2)
    sub = fit_font(d, "Музыка с YouTube и SoundCloud.", 700, 70)
    d.text((118, 430), "Музыка с YouTube и SoundCloud.", font=sub, fill=WHITE)
    sub2 = fit_font(d, "Без рекламы и аккаунтов.", 560, 70)
    d.text((118, 500), "Без рекламы и аккаунтов.", font=sub2, fill=GREY)

    # Плашки-платформы, как в прежнем банере, но чёрно-белые: белая «1.0» + контурные Windows/Android.
    # Текст в плашках — по центру, а не по верхнему краю.
    y = 610
    x = 118
    for label, filled in (("1.0", True), ("Windows", False), ("Android", False)):
        f = fit_font(d, label, 220, 42)
        tw = int(d.textlength(label, font=f)) + 54
        if filled:
            d.rounded_rectangle([x, y, x + tw, y + 58], radius=29, fill=WHITE)
            color = BLACK
        else:
            d.rounded_rectangle([x, y, x + tw, y + 58], radius=29, outline=GREY, width=3)
            color = WHITE
        draw_word(d, label, x + tw / 2, y + 29, f, fill=color)
        x += tw + 18
    return img


# Логотип — полностью чёрный квадрат без скругления, «ByAzen.» по центру.
logo = square_icon(1024, "ByAzen.", 0.80, 0.0, chip=True)
logo.convert("RGB").save(HERE / "logo.png")

# Значок: рисуем крупно и уменьшаем (так края гладкие); мелкие размеры — отдельным рисунком «B.»
big = square_icon(1024, "ByAzen", 0.78, 0.22, chip=True)
small = square_icon(1024, "B.", 0.62, 0.22, chip=False)
sizes = [16, 24, 32, 48, 64, 128, 256]
frames = [(small if s <= 32 else big).resize((s, s), Image.LANCZOS) for s in sizes]
frames[-1].save(HERE / "byazen.ico", sizes=[(s, s) for s in sizes], append_images=frames[:-1])
frames[-1].save(HERE / "byazen.png")

# Картинки сайта (docs/): значок для браузера, широкий логотип для шапки и баннер.
docs_img = ROOT / "docs" / "img"
if docs_img.is_dir():
    big.resize((192, 192), Image.LANCZOS).save(docs_img / "icon.png")
    wide_logo(1200, 300).save(docs_img / "logo.png")
    banner().save(docs_img / "banner.jpg", quality=90)

print("готово: assets/logo.png, assets/byazen.ico, assets/byazen.png (+ docs/img/icon.png, logo.png, banner.jpg)")

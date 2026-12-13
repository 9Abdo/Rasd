from __future__ import annotations

import base64
import struct
from html import escape
from pathlib import Path


ROOT = Path(__file__).resolve().parent
SCREENS = [
    ("01 · LoginPage", "تسجيل الدخول", "screens/login.png"),
    ("02 · UploadPage", "رفع بيانات المشتركين", "screens/upload.png"),
    ("03 · ModelPage", "أداء النموذج وتفسيره", "screens/model.png"),
    ("04 · ResultsPage", "نتائج التحليل", "screens/results.png"),
]


def png_size(path: Path) -> tuple[int, int]:
    with path.open("rb") as stream:
        header = stream.read(24)
    if header[:8] != b"\x89PNG\r\n\x1a\n":
        raise ValueError(f"Expected a PNG image: {path}")
    return struct.unpack(">II", header[16:24])


def image_element(path: Path, x: int, y: int, max_width: int) -> str:
    width, height = png_size(path)
    scale = min(max_width / width, 1)
    display_width = width * scale
    display_height = height * scale
    payload = base64.b64encode(path.read_bytes()).decode("ascii")
    return (
        f'<image x="{x}" y="{y}" width="{display_width:.2f}" '
        f'height="{display_height:.2f}" preserveAspectRatio="xMidYMid meet" '
        f'href="data:image/png;base64,{payload}"/>'
    )


def text(x: int, y: int, value: str, size: int = 24, weight: int = 400) -> str:
    return (
        f'<text x="{x}" y="{y}" font-family="Tajawal, Arial, sans-serif" '
        f'font-size="{size}" font-weight="{weight}" fill="#292333">'
        f'{escape(value)}</text>'
    )


def rounded_box(x: int, y: int, width: int, height: int, label: str, path: str) -> str:
    return (
        f'<rect x="{x}" y="{y}" width="{width}" height="{height}" rx="14" '
        f'fill="#FFFFFF" stroke="#DDD2E8" stroke-width="2"/>'
        f'{text(x + 18, y + 34, label, 22, 700)}'
        f'<text x="{x + 18}" y="{y + 63}" font-family="Plus Jakarta Sans, Arial, sans-serif" '
        f'font-size="15" fill="#706879">{escape(path)}</text>'
    )


def main() -> None:
    width, height = 3000, 2480
    parts = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">',
        '<rect width="100%" height="100%" fill="#F8F6FA"/>',
        text(80, 72, "RASD · واجهات المشروع ومسار الاستخدام", 42, 700),
        text(80, 112, "لوحة استيراد قابلة للتعديل في Figma — لقطات الواجهات الأصلية بلا إعادة تصميم", 22),
    ]

    positions = [(60, 155), (1530, 155), (60, 915), (1530, 915)]
    card_width = 1410
    image_width = 1360
    for (name, description, relative_path), (x, y) in zip(SCREENS, positions):
        image_path = ROOT / relative_path
        image_width_actual, image_height_actual = png_size(image_path)
        scaled_height = image_height_actual * min(image_width / image_width_actual, 1)
        card_height = int(scaled_height + 100)
        parts.append(
            f'<rect x="{x}" y="{y}" width="{card_width}" height="{card_height}" rx="18" '
            'fill="#FFFFFF" stroke="#DDD2E8" stroke-width="2"/>'
        )
        parts.append(text(x + 24, y + 38, name, 23, 700))
        parts.append(text(x + card_width - 26, y + 38, description, 21, 400))
        parts.append(image_element(image_path, x + 24, y + 62, image_width))

    flow_y = 1665
    parts.extend(
        [
            text(80, flow_y, "User Flow — المسارات الفعلية في router.tsx", 30, 700),
            text(80, flow_y + 36, "المسار الأساسي", 20, 700),
        ]
    )
    primary = [
        ("تسجيل الدخول", "/login"),
        ("رفع الملف", "/"),
        ("فحص الملف", "/check"),
        ("النتائج", "/results/:id"),
    ]
    flow_xs = [80, 790, 1500, 2210]
    for index, ((label, path), x) in enumerate(zip(primary, flow_xs)):
        parts.append(rounded_box(x, flow_y + 58, 620, 90, label, path))
        if index < len(primary) - 1:
            arrow_x = x + 636
            parts.append(
                f'<path d="M {arrow_x} {flow_y + 103} h 54" fill="none" '
                'stroke="#5B2C91" stroke-width="3" marker-end="url(#arrow)"/>'
            )

    parts.extend(
        [
            text(80, flow_y + 205, "صفحات مرتبطة بالنتائج والتنقل الجانبي", 20, 700),
            rounded_box(80, flow_y + 225, 430, 90, "محاكاة العتبة", "/results/:id/simulate"),
            rounded_box(540, flow_y + 225, 430, 90, "استوديو الحملات", "/campaign"),
            rounded_box(1000, flow_y + 225, 430, 90, "التحليلات", "/analyses"),
            rounded_box(1460, flow_y + 225, 430, 90, "سجل الحملات", "/campaigns"),
            rounded_box(1920, flow_y + 225, 430, 90, "أداء النموذج", "/model"),
            rounded_box(2380, flow_y + 225, 430, 90, "الإعدادات", "/settings"),
        ]
    )

    token_y = flow_y + 370
    parts.extend([text(80, token_y, "Design tokens · من Tailwind وإعدادات الواجهة", 25, 700)])
    tokens = [
        ("Primary", "#5B2C91"),
        ("Primary hover", "#492273"),
        ("Container", "#F1E8F8"),
        ("Accent", "#8E44AD"),
        ("Outline", "#DDD2E8"),
        ("Text", "#292333"),
    ]
    token_x = 80
    for label, color in tokens:
        parts.extend(
            [
                f'<rect x="{token_x}" y="{token_y + 25}" width="62" height="62" rx="12" '
                f'fill="{color}" stroke="#DDD2E8" stroke-width="1"/>',
                text(token_x + 78, token_y + 51, label, 17, 700),
                f'<text x="{token_x + 78}" y="{token_y + 75}" '
                f'font-family="Plus Jakarta Sans, Arial, sans-serif" font-size="15" '
                f'fill="#706879">{color}</text>',
            ]
        )
        token_x += 455

    parts.extend(
        [
            text(80, token_y + 145, "RTL: Tajawal · LTR: Plus Jakarta Sans · خلفية الواجهة: #FFFFFF", 18),
            text(
                80,
                token_y + 184,
                "تنبيه: الصور المتاحة 4 فقط؛ الصفحات الست الأخرى موجودة في الشيفرة ولا تتوفر لها لقطات أصلية هنا.",
                18,
                700,
            ),
            '<defs><marker id="arrow" markerWidth="10" markerHeight="10" refX="8" refY="5" '
            'orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="#5B2C91"/></marker></defs>',
            "</svg>",
        ]
    )

    (ROOT / "RASD_Figma_Import_Board.svg").write_text(
        "\n".join(parts), encoding="utf-8"
    )


if __name__ == "__main__":
    main()

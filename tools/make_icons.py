# 앱 아이콘 PNG 생성 (개발용, 앱 실행에는 필요 없음)
# 원본: icons/src/bass-lab-icon.png (사용자 제공, 2026-12-06 · 네이비 바탕 프레시전 베이스)
# 실행: python3 tools/make_icons.py
from PIL import Image
import os

HERE = os.path.dirname(__file__)
OUT = os.path.join(HERE, "..", "icons")
SRC = Image.open(os.path.join(OUT, "src", "bass-lab-icon.png")).convert("RGB")
BG = SRC.getpixel((5, 5))   # 바깥 테두리의 짙은 네이비


def icon(size):
    return SRC.resize((size, size), Image.LANCZOS)


def maskable(size):
    # 안드로이드 둥근 마스크용: 가운데 80% 안에 그림이 들어가게 바탕색으로 여백
    im = Image.new("RGB", (size, size), BG)
    inner = int(size * 0.8)
    im.paste(SRC.resize((inner, inner), Image.LANCZOS), ((size - inner) // 2,) * 2)
    return im


icon(180).save(os.path.join(OUT, "apple-touch-icon.png"))
icon(192).save(os.path.join(OUT, "icon-192.png"))
icon(512).save(os.path.join(OUT, "icon-512.png"))
maskable(512).save(os.path.join(OUT, "icon-maskable-512.png"))
icon(64).save(os.path.join(OUT, "favicon-64.png"))
print("ok")

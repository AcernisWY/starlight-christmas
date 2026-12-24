"""Optional: refresh the small built-in illustrations after changing the originals."""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent
TARGET = ROOT / 'assets' / 'compact'

def resize(path, edge, quality):
    with Image.open(ROOT / path) as image:
        image.thumbnail((edge, edge), Image.Resampling.LANCZOS)
        # This translucent texture sits under the animated tree with a CSS blur.
        if path == 'assets/frost.webp':
            image.putalpha(image.getchannel('A').point(lambda n: round(n / 17) * 17))
        image.save(TARGET / Path(path).name, 'WEBP', method=6, quality=quality)

if __name__ == '__main__':
    TARGET.mkdir(exist_ok=True)
    resize('assets/solstice.webp', 1120, 76)
    resize('assets/frost.webp', 288, 70)
    resize('assets/presents.webp', 440, 78)
    for i in range(1, 9):
        resize('demo/%02d.webp' % i, 256, 72)

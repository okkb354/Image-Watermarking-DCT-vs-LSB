"""
prepare_assets.py
=================
Creates the watermark logo and the cover-image set used by the experiment.

NOTE FOR THE GROUP:
  Replace these with YOUR OWN cover images and YOUR OWN watermark before the
  final submission (the brief requires each group to use its own assets).
  Just drop your images into images/cover/ as 512x512 PNGs and your binary
  logo into images/watermark/logo.png (white shape on black, 32x32).
"""

import os
import numpy as np
import cv2
from skimage import data

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COVER_DIR = os.path.join(ROOT, "images", "cover")
WM_DIR = os.path.join(ROOT, "images", "watermark")
os.makedirs(COVER_DIR, exist_ok=True)
os.makedirs(WM_DIR, exist_ok=True)


def make_watermark(size=32):
    """A simple, recognisable 32x32 binary logo: the letters 'WM' + border."""
    img = np.zeros((size, size), dtype=np.uint8)
    cv2.putText(img, "WM", (1, size - 9), cv2.FONT_HERSHEY_SIMPLEX,
                0.45, 255, 1, cv2.LINE_AA)
    cv2.rectangle(img, (1, 1), (size - 2, size - 2), 255, 1)
    img = (img > 127).astype(np.uint8) * 255
    cv2.imwrite(os.path.join(WM_DIR, "logo.png"), img)
    return img


def make_covers():
    """Three standard photographic test images, standardised to 512x512 BGR."""
    sources = {"astronaut": data.astronaut(),
               "coffee": data.coffee(),
               "chelsea": data.chelsea()}
    for name, rgb in sources.items():
        bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
        bgr = cv2.resize(bgr, (512, 512), interpolation=cv2.INTER_AREA)
        cv2.imwrite(os.path.join(COVER_DIR, f"{name}.png"), bgr)


if __name__ == "__main__":
    make_watermark()
    make_covers()
    print("Watermark and cover images written.")
    print("Covers:", sorted(os.listdir(COVER_DIR)))

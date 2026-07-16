"""
attacks.py
==========
Five image-processing attacks applied identically to the watermarked output of
both methods. Each function takes a BGR uint8 image and returns a BGR uint8
image of the SAME size (so the watermark extractor sees a consistent geometry).
"""

import numpy as np
import cv2


def jpeg_compression(img, quality=50):
    """Lossy JPEG re-compression -- the classic robustness test."""
    ok, enc = cv2.imencode(".jpg", img, [int(cv2.IMWRITE_JPEG_QUALITY), quality])
    return cv2.imdecode(enc, cv2.IMREAD_COLOR)


def gaussian_noise(img, sigma=10.0, seed=0):
    """Additive white Gaussian noise (sigma on the 0-255 scale)."""
    rng = np.random.default_rng(seed)
    noisy = img.astype(np.float32) + rng.normal(0, sigma, img.shape)
    return np.clip(noisy, 0, 255).astype(np.uint8)


def resize_attack(img, scale=0.5):
    """Down-scale then up-scale back to the original size (resampling loss)."""
    h, w = img.shape[:2]
    small = cv2.resize(img, (max(1, int(w * scale)), max(1, int(h * scale))),
                       interpolation=cv2.INTER_AREA)
    return cv2.resize(small, (w, h), interpolation=cv2.INTER_LINEAR)


def gaussian_blur(img, ksize=5, sigma=1.5):
    """Low-pass Gaussian blur (attenuates high-frequency content)."""
    return cv2.GaussianBlur(img, (ksize, ksize), sigma)


def cropping(img, keep=0.75):
    """
    Crop away the outer border (data loss). The centre `keep` fraction is kept
    and the removed border is zeroed so the image size is unchanged.
    """
    h, w = img.shape[:2]
    out = np.zeros_like(img)
    ch, cw = int(h * keep), int(w * keep)
    y0, x0 = (h - ch) // 2, (w - cw) // 2
    out[y0:y0 + ch, x0:x0 + cw] = img[y0:y0 + ch, x0:x0 + cw]
    return out


ATTACKS = {
    "JPEG (Q=50)":      lambda im: jpeg_compression(im, quality=50),
    "Gaussian noise":   lambda im: gaussian_noise(im, sigma=10.0),
    "Resize (50%)":     lambda im: resize_attack(im, scale=0.5),
    "Gaussian blur":    lambda im: gaussian_blur(im, ksize=3, sigma=0.8),
    "Cropping (25%)":   lambda im: cropping(im, keep=0.75),
}

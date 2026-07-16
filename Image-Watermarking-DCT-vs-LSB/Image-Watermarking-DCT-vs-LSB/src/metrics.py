"""
metrics.py
==========
Evaluation measures used in the comparison.

Imperceptibility (cover vs watermarked image)
    PSNR  - Peak Signal-to-Noise Ratio (dB). Higher = less visible distortion.
    SSIM  - Structural Similarity Index (0..1). Higher = more similar.

Robustness (original watermark vs extracted watermark)
    BER   - Bit Error Rate (fraction of wrong bits). Lower = better.
    ACC   - Extraction accuracy = 1 - BER (percentage of correct bits).
    NC    - Normalised Correlation (0..1). 1 = identical watermark.
"""

import numpy as np
from skimage.metrics import structural_similarity as _ssim


def psnr(a, b):
    a = a.astype(np.float64)
    b = b.astype(np.float64)
    mse = np.mean((a - b) ** 2)
    if mse == 0:
        return float("inf")
    return 10.0 * np.log10((255.0 ** 2) / mse)


def ssim(a, b):
    # channel_axis=-1 for colour images (skimage >= 0.19)
    return float(_ssim(a, b, channel_axis=-1))


def ber(orig_bits, ext_bits):
    orig_bits = np.asarray(orig_bits).ravel()
    ext_bits = np.asarray(ext_bits).ravel()
    return float(np.mean(orig_bits != ext_bits))


def accuracy(orig_bits, ext_bits):
    return 1.0 - ber(orig_bits, ext_bits)


def nc(orig_bits, ext_bits):
    """
    Normalised correlation between two 0/1 watermarks, mapped to {-1,+1}
    so that an all-wrong watermark scores ~0 and an identical one scores 1.
    """
    o = np.asarray(orig_bits).ravel().astype(np.float64) * 2 - 1
    e = np.asarray(ext_bits).ravel().astype(np.float64) * 2 - 1
    denom = np.sqrt(np.sum(o ** 2) * np.sum(e ** 2))
    if denom == 0:
        return 0.0
    return float(np.sum(o * e) / denom)

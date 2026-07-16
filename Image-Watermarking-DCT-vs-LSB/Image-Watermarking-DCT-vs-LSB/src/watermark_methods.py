"""
watermark_methods.py
=====================
Implements the two watermarking schemes compared in this project:

  1. BaselineLSB   - spatial-domain Least Significant Bit embedding (blue channel).
  2. ImprovedDCT   - block-DCT (transform-domain) embedding on the luminance (Y)
                     channel, with THREE justified enhancements:
                       (a) transform-domain / luminance embedding  -> robustness
                       (b) keyed pseudo-random block selection      -> security
                       (c) redundant embedding + majority voting    -> robustness

Both methods are *blind* in the sense that extraction does not need the original
cover image; the improved method additionally needs the secret integer key.

All code here is original and written from scratch using NumPy / OpenCV only.
No existing watermarking / steganography library is used for the embedding logic.
"""

import numpy as np
import cv2


# --------------------------------------------------------------------------- #
# Shared helpers
# --------------------------------------------------------------------------- #
def load_binary_watermark(path):
    """Load a watermark image and return it as a (h, w) array of 0/1 ints."""
    wm = cv2.imread(path, cv2.IMREAD_GRAYSCALE)
    if wm is None:
        raise FileNotFoundError(path)
    return (wm > 127).astype(np.uint8)


def bits_to_image(bits, shape):
    """Reshape a flat 0/1 bit array back into a (h, w) uint8 image (0/255)."""
    return (np.array(bits, dtype=np.uint8).reshape(shape) * 255).astype(np.uint8)


# --------------------------------------------------------------------------- #
# 1. BASELINE: spatial-domain LSB watermarking (blue channel)
# --------------------------------------------------------------------------- #
class BaselineLSB:
    """
    Classic LSB watermarking. The watermark bits are written, in raster order,
    into the least-significant bit of the BLUE channel of the cover image.

    Strengths : trivially simple, perfect recovery when the image is untouched,
                very high imperceptibility (one LSB ~ +/-1 grey level).
    Weakness  : extremely fragile -- almost any processing (compression, noise,
                filtering, resizing) wipes out the LSB plane.
    """

    def __init__(self, channel=2):
        # OpenCV uses BGR order, so channel index 2 == blue.
        self.channel = channel

    def embed(self, cover_bgr, wm_bits):
        wm_bits = np.asarray(wm_bits, dtype=np.uint8).ravel()
        stego = cover_bgr.copy()
        ch = stego[:, :, self.channel].ravel()
        n = wm_bits.size
        if n > ch.size:
            raise ValueError("Watermark too large for cover image.")
        # Clear the LSB then OR-in the watermark bit.
        ch[:n] = (ch[:n] & 0xFE) | wm_bits
        stego[:, :, self.channel] = ch.reshape(stego[:, :, self.channel].shape)
        return stego

    def extract(self, stego_bgr, n_bits):
        ch = stego_bgr[:, :, self.channel].ravel()
        return (ch[:n_bits] & 1).astype(np.uint8)


# --------------------------------------------------------------------------- #
# 2. IMPROVED: block-DCT, keyed, redundant, luminance-channel watermarking
# --------------------------------------------------------------------------- #
class ImprovedDCT:
    """
    Transform-domain watermarking using 8x8 block DCT on the luminance (Y)
    channel, with quantisation-index-modulation (QIM) on a single mid-frequency
    coefficient.

    Enhancements over the baseline
    -------------------------------
    (a) Transform-domain + luminance : the bit is carried by a mid-band DCT
        coefficient of Y, which survives JPEG, noise and mild filtering far
        better than a single spatial LSB.
    (b) Keyed block selection        : a secret integer `key` seeds a PRNG that
        pseudo-randomly permutes the 8x8 blocks, so an attacker who does not
        know the key cannot locate, read or forge the watermark.
    (c) Redundancy + majority vote   : every watermark bit is embedded in
        `redundancy` separate blocks; extraction takes a majority vote, which
        sharply lowers the bit-error-rate after attacks.
    """

    def __init__(self, key=20240601, redundancy=3, q_step=40, coef=(3, 4)):
        self.key = int(key)
        self.redundancy = int(redundancy)        # odd -> no majority-vote ties
        self.q_step = float(q_step)              # QIM quantisation step
        self.coef = coef                         # mid-frequency coefficient (row,col)

    # -- internal: which blocks carry which watermark bit ------------------- #
    def _block_plan(self, n_blocks_h, n_blocks_w, n_bits):
        total = n_blocks_h * n_blocks_w
        needed = n_bits * self.redundancy
        if needed > total:
            raise ValueError(
                f"Need {needed} blocks but image only has {total}. "
                "Use a smaller watermark, lower redundancy or a larger cover.")
        rng = np.random.default_rng(self.key)
        order = rng.permutation(total)[:needed]          # keyed pseudo-random pick
        # bit i -> blocks order[i*R : (i+1)*R]
        return order.reshape(n_bits, self.redundancy)

    @staticmethod
    def _to_y(cover_bgr):
        ycc = cv2.cvtColor(cover_bgr, cv2.COLOR_BGR2YCrCb).astype(np.float32)
        return ycc

    def embed(self, cover_bgr, wm_bits):
        wm_bits = np.asarray(wm_bits, dtype=np.uint8).ravel()
        n_bits = wm_bits.size

        ycc = self._to_y(cover_bgr)
        Y = ycc[:, :, 0]
        H, W = Y.shape
        nbh, nbw = H // 8, W // 8
        plan = self._block_plan(nbh, nbw, n_bits)
        r, c = self.coef

        for bit_idx in range(n_bits):
            bit = int(wm_bits[bit_idx])
            for blk in plan[bit_idx]:
                by, bx = divmod(int(blk), nbw)
                y0, x0 = by * 8, bx * 8
                block = Y[y0:y0 + 8, x0:x0 + 8].copy()
                d = cv2.dct(block)
                # QIM: force quantised level parity to equal the bit.
                level = np.round(d[r, c] / self.q_step)
                if (int(level) & 1) != bit:
                    level += 1.0          # flip parity by stepping one level
                d[r, c] = level * self.q_step
                Y[y0:y0 + 8, x0:x0 + 8] = cv2.idct(d)

        ycc[:, :, 0] = np.clip(Y, 0, 255)
        stego = cv2.cvtColor(ycc.astype(np.uint8), cv2.COLOR_YCrCb2BGR)
        return stego

    def extract(self, stego_bgr, n_bits, shape=None):
        ycc = self._to_y(stego_bgr)
        Y = ycc[:, :, 0]
        H, W = Y.shape
        nbh, nbw = H // 8, W // 8
        plan = self._block_plan(nbh, nbw, n_bits)
        r, c = self.coef

        out = np.zeros(n_bits, dtype=np.uint8)
        for bit_idx in range(n_bits):
            votes = 0
            for blk in plan[bit_idx]:
                by, bx = divmod(int(blk), nbw)
                y0, x0 = by * 8, bx * 8
                block = Y[y0:y0 + 8, x0:x0 + 8]
                d = cv2.dct(block)
                level = int(np.round(d[r, c] / self.q_step))
                votes += (level & 1)
            # majority vote across the redundant copies
            out[bit_idx] = 1 if votes * 2 > self.redundancy else 0
        return out

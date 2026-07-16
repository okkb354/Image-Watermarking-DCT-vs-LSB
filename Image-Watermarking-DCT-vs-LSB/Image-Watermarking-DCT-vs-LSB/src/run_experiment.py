"""
run_experiment.py
=================
End-to-end experiment that compares the baseline (LSB) and improved (keyed DCT)
watermarking methods on the same cover images, the same watermark and the same
set of attacks, then writes all result files used in the report and demo:

    results/watermarked/   - cover vs watermarked images (both methods)
    results/attacked/      - the showcase image under each attack (both methods)
    results/recovered/     - extracted watermark montages (both methods)
    results/plots/         - comparison graphs (NC, BER, imperceptibility)
    results/metrics.csv    - the full numerical table
    results/summary.txt    - human-readable summary printed to console

Run:  python run_experiment.py
"""

import os
import numpy as np
import pandas as pd
import cv2
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

from watermark_methods import BaselineLSB, ImprovedDCT, load_binary_watermark, bits_to_image
from metrics import psnr, ssim, ber, accuracy, nc
from attacks import ATTACKS

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COVER_DIR = os.path.join(ROOT, "images", "cover")
WM_PATH = os.path.join(ROOT, "images", "watermark", "logo.png")
RES = os.path.join(ROOT, "results")
for sub in ["watermarked", "attacked", "recovered", "plots"]:
    os.makedirs(os.path.join(RES, sub), exist_ok=True)

SHOWCASE = "astronaut"     # the image used for the visual figures
COVERS = ["astronaut", "coffee", "chelsea"]


def grid_save(path, panels, titles, cols=None):
    """Save a labelled grid of images (grayscale or BGR) as one figure."""
    n = len(panels)
    cols = cols or n
    rows = int(np.ceil(n / cols))
    plt.figure(figsize=(2.4 * cols, 3.0 * rows))
    for i, (img, t) in enumerate(zip(panels, titles)):
        ax = plt.subplot(rows, cols, i + 1)
        if img.ndim == 2:
            ax.imshow(img, cmap="gray", vmin=0, vmax=255)
        else:
            ax.imshow(cv2.cvtColor(img, cv2.COLOR_BGR2RGB))
        ax.set_title(t, fontsize=9)
        ax.axis("off")
    plt.tight_layout(h_pad=2.5)
    plt.savefig(path, dpi=130, bbox_inches="tight")
    plt.close()


def main():
    wm = load_binary_watermark(WM_PATH)
    wm_bits = wm.ravel()
    wm_shape = wm.shape

    lsb = BaselineLSB()
    dct = ImprovedDCT(q_step=40, coef=(3, 4), redundancy=3, key=20240601)

    rows = []                      # metric records for the CSV
    showcase_assets = {}

    for cover_name in COVERS:
        cover = cv2.imread(os.path.join(COVER_DIR, f"{cover_name}.png"))

        stego_lsb = lsb.embed(cover, wm_bits)
        stego_dct = dct.embed(cover, wm_bits)

        # --- imperceptibility (no attack) ---
        for method, stego in [("Baseline LSB", stego_lsb), ("Improved DCT", stego_dct)]:
            ext = (lsb if method == "Baseline LSB" else dct).extract(stego, wm_bits.size)
            rows.append(dict(image=cover_name, method=method, attack="None (clean)",
                             PSNR=psnr(cover, stego), SSIM=ssim(cover, stego),
                             BER=ber(wm_bits, ext), Accuracy=accuracy(wm_bits, ext),
                             NC=nc(wm_bits, ext)))

        # --- robustness under each attack ---
        for atk_name, atk_fn in ATTACKS.items():
            a_lsb = atk_fn(stego_lsb)
            a_dct = atk_fn(stego_dct)
            e_lsb = lsb.extract(a_lsb, wm_bits.size)
            e_dct = dct.extract(a_dct, wm_bits.size)
            rows.append(dict(image=cover_name, method="Baseline LSB", attack=atk_name,
                             PSNR=np.nan, SSIM=np.nan,
                             BER=ber(wm_bits, e_lsb), Accuracy=accuracy(wm_bits, e_lsb),
                             NC=nc(wm_bits, e_lsb)))
            rows.append(dict(image=cover_name, method="Improved DCT", attack=atk_name,
                             PSNR=np.nan, SSIM=np.nan,
                             BER=ber(wm_bits, e_dct), Accuracy=accuracy(wm_bits, e_dct),
                             NC=nc(wm_bits, e_dct)))

            if cover_name == SHOWCASE:
                showcase_assets[atk_name] = dict(
                    a_lsb=a_lsb, a_dct=a_dct,
                    r_lsb=bits_to_image(e_lsb, wm_shape),
                    r_dct=bits_to_image(e_dct, wm_shape))

        if cover_name == SHOWCASE:
            showcase_assets["_cover"] = cover
            showcase_assets["_stego_lsb"] = stego_lsb
            showcase_assets["_stego_dct"] = stego_dct
            # save the raw watermarked images
            cv2.imwrite(os.path.join(RES, "watermarked", "cover.png"), cover)
            cv2.imwrite(os.path.join(RES, "watermarked", "watermarked_lsb.png"), stego_lsb)
            cv2.imwrite(os.path.join(RES, "watermarked", "watermarked_dct.png"), stego_dct)

    df = pd.DataFrame(rows)
    df = df[["image", "method", "attack", "PSNR", "SSIM", "BER", "Accuracy", "NC"]]
    df.to_csv(os.path.join(RES, "metrics.csv"), index=False)

    # ===================== FIGURES ===================== #
    cv2.imwrite(os.path.join(RES, "watermarked", "watermark_logo.png"),
                cv2.resize(bits_to_image(wm_bits, wm_shape), (160, 160),
                           interpolation=cv2.INTER_NEAREST))

    # Fig 1: cover vs both watermarked
    grid_save(os.path.join(RES, "watermarked", "fig_imperceptibility.png"),
              [showcase_assets["_cover"], showcase_assets["_stego_lsb"], showcase_assets["_stego_dct"]],
              ["Original cover", "Watermarked (Baseline LSB)", "Watermarked (Improved DCT)"], cols=3)

    # Fig 2: attacked showcase images (improved method) + recovered watermarks
    atk_names = list(ATTACKS.keys())
    panels, titles = [], []
    for a in atk_names:
        panels.append(showcase_assets[a]["a_dct"]); titles.append(f"{a}")
    grid_save(os.path.join(RES, "attacked", "fig_attacked_images.png"),
              panels, titles, cols=len(atk_names))

    # Fig 3: recovered watermarks for both methods under all attacks
    panels, titles = [bits_to_image(wm_bits, wm_shape)], ["Original WM"]
    for a in atk_names:
        panels.append(showcase_assets[a]["r_lsb"]); titles.append(f"LSB\n{a}")
    panels.append(bits_to_image(wm_bits, wm_shape)); titles.append("Original WM")
    for a in atk_names:
        panels.append(showcase_assets[a]["r_dct"]); titles.append(f"DCT\n{a}")
    grid_save(os.path.join(RES, "recovered", "fig_recovered_watermarks.png"),
              panels, titles, cols=len(atk_names) + 1)

    # Fig 4 + 5: NC and BER bar charts (averaged over the 3 cover images)
    avg = df.groupby(["method", "attack"], as_index=False)[["NC", "BER"]].mean()
    order = ["None (clean)"] + atk_names
    for metric, fname, ylabel in [("NC", "fig_nc_comparison.png", "Normalised Correlation (higher = better)"),
                                   ("BER", "fig_ber_comparison.png", "Bit Error Rate (lower = better)")]:
        piv = avg.pivot(index="attack", columns="method", values=metric).reindex(order)
        x = np.arange(len(order)); w = 0.38
        plt.figure(figsize=(9, 4.5))
        plt.bar(x - w / 2, piv["Baseline LSB"], w, label="Baseline LSB", color="#c44e52")
        plt.bar(x + w / 2, piv["Improved DCT"], w, label="Improved DCT", color="#4c72b0")
        plt.xticks(x, order, rotation=20, ha="right")
        plt.ylabel(ylabel); plt.title(f"{metric}: Baseline vs Improved (mean of 3 images)")
        plt.legend(); plt.grid(axis="y", alpha=0.3); plt.tight_layout()
        plt.savefig(os.path.join(RES, "plots", fname), dpi=140); plt.close()

    # Fig 6: imperceptibility bars (PSNR / SSIM, clean only)
    clean = df[df.attack == "None (clean)"].groupby("method")[["PSNR", "SSIM"]].mean()
    fig, ax = plt.subplots(1, 2, figsize=(9, 4))
    clean["PSNR"].plot(kind="bar", ax=ax[0], color=["#c44e52", "#4c72b0"])
    ax[0].set_title("PSNR (dB) - higher better"); ax[0].set_ylabel("dB"); ax[0].tick_params(axis="x", rotation=0)
    clean["SSIM"].plot(kind="bar", ax=ax[1], color=["#c44e52", "#4c72b0"])
    ax[1].set_title("SSIM - higher better"); ax[1].set_ylim(0.9, 1.0); ax[1].tick_params(axis="x", rotation=0)
    plt.tight_layout(); plt.savefig(os.path.join(RES, "plots", "fig_imperceptibility_bars.png"), dpi=140); plt.close()

    # ===================== SUMMARY ===================== #
    summary = avg.pivot(index="attack", columns="method", values="NC").reindex(order).round(3)
    lines = ["=== Mean Normalised Correlation (NC) over 3 cover images ===",
             summary.to_string(), "",
             "=== Imperceptibility (clean), mean over 3 images ===",
             clean.round(3).to_string()]
    txt = "\n".join(lines)
    with open(os.path.join(RES, "summary.txt"), "w") as f:
        f.write(txt + "\n")
    print(txt)
    print("\nAll result files written under:", RES)


if __name__ == "__main__":
    main()

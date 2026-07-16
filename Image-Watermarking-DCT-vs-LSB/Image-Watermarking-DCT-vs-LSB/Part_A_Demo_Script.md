# Part A — Face-to-Face Demonstration Script
### Comparative Design and Evaluation of an Image Watermarking Method
**Baseline LSB vs. Improved Keyed-DCT** · Suggested length **8–12 minutes**

> Fill in the bracketed names. Each member must speak. Before you present, run
> `python src/run_experiment.py` so all figures in `results/` are fresh and open
> on screen. Practise once with a timer.

---

## Run-of-show (who shows what, on screen)

| Time | Speaker | On screen | What you do |
|------|---------|-----------|-------------|
| 0:00–1:00 | **[Member 1]** | Title slide / report cover | Introduce the group and the project title; state the objective. |
| 1:00–2:30 | **[Member 1]** | `src/watermark_methods.py` (BaselineLSB) + `images/watermark/logo.png` | Show the cover image and watermark; explain how LSB embedding/extraction works. |
| 2:30–4:30 | **[Member 2]** | `src/watermark_methods.py` (ImprovedDCT) | Explain the three enhancements: DCT/luminance, keyed blocks, redundancy+majority vote. |
| 4:30–5:30 | **[Member 3]** | live run of `run_experiment.py` | Run embedding+extraction for both methods; show it finishing and writing results. |
| 5:30–6:30 | **[Member 3]** | `results/attacked/fig_attacked_images.png` + `src/attacks.py` | Show the five attacks applied to the watermarked image. |
| 6:30–9:00 | **[Member 4]** | `results/recovered/...png`, `plots/fig_nc_comparison.png`, `plots/fig_ber_comparison.png`, `metrics.csv` | Present the comparison: table + graph + recovered-watermark proof. |
| 9:00–10:30 | **[Member 4] / all** | Table 2 in the report | State which method won and why; strengths/limitations. |
| 10:30–11:30 | **all** | — | One sentence each on personal contribution; invite questions. |

---

## What you MUST show (brief checklist — tick each live)

- [ ] All members introduced + project title stated.
- [ ] Baseline method shown and explained (`BaselineLSB` in `watermark_methods.py`).
- [ ] Improved method shown + the enhancement explained (`ImprovedDCT`).
- [ ] Cover image(s) and watermark shown (`images/cover/`, `images/watermark/logo.png`).
- [ ] Embedding **and** extraction demonstrated for **both** methods (run the script).
- [ ] **At least three** attacks applied (we show five) — `fig_attacked_images.png`.
- [ ] Comparison shown with **a graph** (`fig_nc_comparison.png`), **a numerical comparison** (Table 2 / `metrics.csv`), attacked images, and recovered results for both methods.
- [ ] Proof of extraction/recovery for both methods (`fig_recovered_watermarks.png`).
- [ ] Each member's contribution stated.

---

## Talking points (say it in your own words)

**Objective (Member 1).** "Our goal is to hide an invisible ownership mark in an
image and recover it even after the image is processed. We compare a simple
baseline against an improved method under identical conditions."

**Why this baseline (Member 1).** "LSB is the classic, simplest approach, so it's
the natural reference point. It writes the watermark into the lowest bit of the
blue channel — invisible, but, as we'll show, very fragile."

**What the improvement targets (Member 2).** "We target robustness and security.
We move the mark into mid-frequency DCT coefficients of the luminance channel so
it survives compression and noise; a secret key randomises which blocks carry the
mark so an attacker can't find it; and we embed each bit three times and take a
majority vote to fix errors."

**Testing procedure (Member 3).** "Same three images, same 1024-bit logo, same
five attacks for both methods: JPEG, Gaussian noise, resize, blur, crop. We
measure imperceptibility with PSNR and SSIM, and robustness with BER, accuracy
and Normalised Correlation."

**Results & which won (Member 4).** "Both are invisible — PSNR 80 dB for LSB,
41 dB for DCT, both above the visibility threshold. But under attack the baseline
drops to ~50% accuracy — random guessing — while the improved method keeps
NC ≈ 0.99 for JPEG and noise, and stays ahead for resize, blur and crop. So the
improved keyed-DCT method clearly wins."

**Honest limitation (Member 4).** "Resizing and blurring are low-pass attacks
that weaken the exact frequencies we use, so NC there drops to about 0.57. That's
a known limitation; future work would spread each bit across several coefficients."

---

## Likely lecturer questions (be ready)

1. **Why the luminance channel, not blue?** JPEG preserves luminance better and
   it carries most perceptual energy, so the mark survives compression.
2. **What does the key actually protect?** Location of the carrier blocks. Without
   the key an attacker can't read, remove or forge the mark even if they know the
   algorithm (Kerckhoffs's principle).
3. **Why Q = 40?** We swept Q; below ~35 JPEG broke the mark, above 40 quality
   dropped with little robustness gain. Q = 40 is the best trade-off.
4. **Is extraction blind?** Yes — neither method needs the original image; the
   DCT method only needs the secret key.
5. **Why is clean-image BER not exactly zero for DCT?** Rounding when converting
   back to 8-bit YCrCb flips a handful of the 1024 bits (~0.1%); redundancy
   absorbs it in practice.

================================================================
 Image Watermarking Project — Baseline LSB vs Improved Keyed-DCT
================================================================

WHAT THIS IS
------------
A from-scratch Python comparison of two image watermarking methods:
  * Baseline  : spatial-domain LSB (blue channel).
  * Improved  : 8x8 block-DCT on the luminance channel, with a secret key
                for pseudo-random block selection and 3x redundancy + majority
                voting. (No existing watermarking library is used.)

Both are tested on the SAME images, the SAME watermark and the SAME five
attacks (JPEG, Gaussian noise, resize, blur, crop), and compared with
PSNR, SSIM, BER, accuracy and NC.

FOLDER LAYOUT
-------------
  src/
    watermark_methods.py   Baseline LSB + Improved DCT classes.
    attacks.py             The five attacks.
    metrics.py             PSNR, SSIM, BER, accuracy, NC.
    prepare_assets.py      Builds the watermark + cover images.
    run_experiment.py      Runs everything, writes results/.
  images/
    cover/                 512x512 cover images.
    watermark/logo.png     32x32 binary watermark.
  results/
    metrics.csv            Full numerical table (per image + attack).
    summary.txt            Mean NC and imperceptibility summary.
    watermarked/           Cover vs watermarked figures.
    attacked/              Watermarked image under each attack.
    recovered/             Recovered-watermark montage (proof).
    plots/                 NC, BER and imperceptibility bar charts.
  Technical_Report.docx / .pdf   Part B report.
  Part_A_Demo_Script.md          Part A demonstration run-of-show.

HOW TO REPRODUCE
----------------
Requires Python 3 with: numpy, scipy, opencv-python, scikit-image,
matplotlib, pandas.

  cd src
  python prepare_assets.py     # (re)build watermark + cover images
  python run_experiment.py     # runs the full comparison, writes results/

All figures and every number in the report come straight from these scripts.

CONFIGURATION (in run_experiment.py)
-------------------------------------
  ImprovedDCT(q_step=40, coef=(3,4), redundancy=3, key=20240601)
  Change `key` to your own secret integer; the watermark can only be
  extracted with the same key.

FOR THE FINAL SUBMISSION
------------------------
  * Replace images/cover/*.png with YOUR OWN cover images (512x512 PNG).
  * Replace images/watermark/logo.png with YOUR OWN 32x32 binary logo.
  * Re-run run_experiment.py and refresh the report figures.
  * Fill in group/member names in the report and demo script.
  * Make sure every member can explain the code in the live demo.

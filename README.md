# Digital Image Watermarking: Baseline LSB vs. Keyed DCT 🖼️🔐

## Project Overview
This repository contains the Python implementation and technical evaluation of two digital image watermarking methods: a baseline Spatial-Domain Least Significant Bit (LSB) scheme and an improved Keyed Transform-Domain Discrete Cosine Transform (DCT) method. 

The objective of this project was to design, implement, and rigorously compare these algorithms based on three competing properties: imperceptibility, robustness, and capacity. 

## Methodology & Algorithms
The project contrasts a basic LSB substitution technique with a highly robust DCT-based approach. The improved DCT method incorporates three key enhancements:
* **Transform-Domain Luminance Embedding:** The watermark is embedded in the mid-frequency DCT coefficients of the luminance (Y) channel using Quantization Index Modulation (QIM) with a quantization step of Q=40.
* **Keyed Pseudo-Random Selection:** Adhering to Kerckhoffs's principle, a secret integer key generates a pseudo-random permutation of 8x8 blocks, ensuring the watermark cannot be located or forged by unauthorized parties.
* **Redundancy & Majority Voting:** Each watermark bit is redundantly embedded into three different blocks, utilizing a majority-vote decoding mechanism to significantly lower the bit-error rate during extraction[cite: 17].

## Experimental Setup & Attacks
Both methods were subjected to identical testing conditions using standard photographic cover images (512x512) and a 32x32 binary watermark logo[cite: 17]. The robustness of the algorithms was evaluated against five specific signal-processing and geometric attacks:
1. JPEG compression (Quality Factor: 50)[cite: 17].
2. Additive Gaussian noise ($\sigma$ = 10)[cite: 17].
3. Resizing (Downscale to 50%, then upscale)[cite: 17].
4. Gaussian blur (3x3 kernel, $\sigma$ = 0.8)[cite: 17].
5. Cropping (25% outer border removed)[cite: 17].

## Key Results & Technical Evaluation
Performance was quantified using Peak Signal-to-Noise Ratio (PSNR), Structural Similarity Index (SSIM), Bit Error Rate (BER), and Normalised Correlation (NC)[cite: 17].
* **Imperceptibility:** Both methods successfully hid the watermark. The baseline LSB was near-lossless (PSNR $\approx$ 80 dB), while the DCT method maintained strong visual imperceptibility (PSNR $\approx$ 41.15 dB, SSIM $\approx$ 0.970)[cite: 17].
* **Robustness:** The baseline LSB method failed catastrophically under all attacks[cite: 17]. Conversely, the improved DCT method demonstrated near-perfect recovery against JPEG compression (NC 0.995) and Gaussian noise (NC 0.993), and significantly outperformed LSB under resizing, blurring, and cropping[cite: 17].

## Repository Structure
* `/src`: Contains the core Python implementation including `watermark_methods.py`, `attacks.py`, and `metrics.py`[cite: 16].
* `/images`: Cover images and watermark assets[cite: 16].
* `/results`: Generated outputs, attacked images, recovered watermarks, and plotted metric comparisons[cite: 16].
* `Technical_Report.pdf`: The comprehensive academic report detailing the design, execution, and critical evaluation of the experiment[cite: 16, 17].

## Tech Stack
* **Language:** Python 3[cite: 17]
* **Libraries:** NumPy, OpenCV, scikit-image[cite: 17]

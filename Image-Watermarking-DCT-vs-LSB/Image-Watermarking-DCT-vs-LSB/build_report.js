const fs = require("fs");
const path = require("path");
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  ImageRun, AlignmentType, LevelFormat, HeadingLevel, BorderStyle,
  WidthType, ShadingType, PageNumber, Header, Footer, TableOfContents,
  PageBreak
} = require("docx");

const ROOT = "/home/claude/watermarking_project";
const RES = path.join(ROOT, "results");
const img = (p) => fs.readFileSync(p);

// ---------- small helpers ----------
const H1 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun(t)] });
const H2 = (t) => new Paragraph({ heading: HeadingLevel.HEADING_2, children: [new TextRun(t)] });
const P = (t, opts = {}) => new Paragraph({
  spacing: { after: 140, line: 276 }, alignment: AlignmentType.JUSTIFIED,
  children: [new TextRun({ text: t, ...opts })]
});
const bullet = (t) => new Paragraph({
  numbering: { reference: "bullets", level: 0 }, spacing: { after: 60 },
  children: [new TextRun(t)]
});
const num = (t) => new Paragraph({
  numbering: { reference: "nums", level: 0 }, spacing: { after: 60 },
  children: [new TextRun(t)]
});
function figure(file, widthIn, caption, ext = "png") {
  const w = Math.round(widthIn * 914400);
  // keep aspect ratio roughly; we pass explicit transform via emus
  return [
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { before: 120, after: 40 },
      children: [new ImageRun({
        type: ext, data: img(file),
        transformation: { width: Math.round(widthIn * 96), height: Math.round(widthIn * 96 * captionRatio(file)) }
      })]
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER, spacing: { after: 200 },
      children: [new TextRun({ text: caption, italics: true, size: 20 })]
    })
  ];
}
// rough aspect ratios for the figures we embed (height/width)
function captionRatio(file) {
  const r = {
    "fig_imperceptibility.png": 0.34,
    "fig_imperceptibility_bars.png": 0.45,
    "fig_recovered_watermarks.png": 0.40,
    "fig_nc_comparison.png": 0.50,
    "fig_ber_comparison.png": 0.50,
    "fig_attacked_images.png": 0.26,
    "watermark_logo.png": 1.0,
  };
  for (const k in r) if (file.endsWith(k)) return r[k];
  return 0.6;
}

// ---------- results table ----------
const BORD = { style: BorderStyle.SINGLE, size: 1, color: "AAAAAA" };
const BORDERS = { top: BORD, bottom: BORD, left: BORD, right: BORD };
const MARGINS = { top: 60, bottom: 60, left: 110, right: 110 };
function cell(text, { w, head = false, fill } = {}) {
  return new TableCell({
    borders: BORDERS, width: { size: w, type: WidthType.DXA }, margins: MARGINS,
    shading: fill ? { fill, type: ShadingType.CLEAR } : undefined,
    children: [new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [new TextRun({ text: text, bold: head, size: 19 })]
    })]
  });
}
// columns: Attack | LSB NC | DCT NC | LSB BER | DCT BER | LSB Acc | DCT Acc
const COLS = [1860, 1250, 1250, 1250, 1250, 1250, 1250];
const TOTAL = COLS.reduce((a, b) => a + b, 0);
const resultRows = [
  ["None (clean)", "1.000", "0.998", "0.000", "0.001", "100.0%", "99.9%"],
  ["JPEG (Q=50)", "0.056", "0.995", "0.472", "0.003", "52.8%", "99.7%"],
  ["Gaussian noise", "-0.020", "0.993", "0.510", "0.003", "49.0%", "99.7%"],
  ["Resize (50%)", "-0.010", "0.574", "0.505", "0.213", "49.5%", "78.7%"],
  ["Gaussian blur", "0.059", "0.570", "0.471", "0.215", "52.9%", "78.5%"],
  ["Cropping (25%)", "0.574", "0.806", "0.213", "0.097", "78.7%", "90.3%"],
];
function resultsTable() {
  const header = new TableRow({
    tableHeader: true,
    children: [
      cell("Attack", { w: COLS[0], head: true, fill: "D5E8F0" }),
      cell("NC (LSB)", { w: COLS[1], head: true, fill: "F2D7D5" }),
      cell("NC (DCT)", { w: COLS[2], head: true, fill: "D5E8F0" }),
      cell("BER (LSB)", { w: COLS[3], head: true, fill: "F2D7D5" }),
      cell("BER (DCT)", { w: COLS[4], head: true, fill: "D5E8F0" }),
      cell("Acc (LSB)", { w: COLS[5], head: true, fill: "F2D7D5" }),
      cell("Acc (DCT)", { w: COLS[6], head: true, fill: "D5E8F0" }),
    ]
  });
  const rows = resultRows.map(r => new TableRow({
    children: r.map((v, i) => cell(v, { w: COLS[i], fill: i % 2 === 1 ? "FBEEEA" : "EAF2F8" }))
  }));
  return new Table({ width: { size: TOTAL, type: WidthType.DXA }, columnWidths: COLS, rows: [header, ...rows] });
}

// imperceptibility table
const ICOLS = [3120, 3120, 3120];
function impTable() {
  const head = new TableRow({
    tableHeader: true,
    children: [
      cell("Method", { w: ICOLS[0], head: true, fill: "D5E8F0" }),
      cell("PSNR (dB) \u2191", { w: ICOLS[1], head: true, fill: "D5E8F0" }),
      cell("SSIM \u2191", { w: ICOLS[2], head: true, fill: "D5E8F0" }),
    ]
  });
  const data = [["Baseline LSB", "80.04", "1.000"], ["Improved DCT", "41.15", "0.970"]];
  const rows = data.map(r => new TableRow({ children: r.map((v, i) => cell(v, { w: ICOLS[i] })) }));
  return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: ICOLS, rows: [head, ...rows] });
}

// member contribution table
const MCOLS = [2600, 3380, 3380];
function memberTable() {
  const head = new TableRow({
    tableHeader: true,
    children: ["Member", "Student ID", "Main Contribution"].map((t, i) =>
      cell(t, { w: MCOLS[i], head: true, fill: "D5E8F0" }))
  });
  const rows = [
    ["[Member 1 Name]", "[ID]", "Baseline LSB implementation; report Sections 1\u20132"],
    ["[Member 2 Name]", "[ID]", "Improved DCT method; keyed embedding & redundancy"],
    ["[Member 3 Name]", "[ID]", "Attacks, metrics & plotting; Sections 4\u20135"],
    ["[Member 4 Name]", "[ID]", "Evaluation, discussion, references; demo coordination"],
  ];
  const r = rows.map(row => new TableRow({
    children: row.map((v, i) => new TableCell({
      borders: BORDERS, width: { size: MCOLS[i], type: WidthType.DXA }, margins: MARGINS,
      children: [new Paragraph({ children: [new TextRun({ text: v, size: 20 })] })]
    }))
  }));
  return new Table({ width: { size: 9360, type: WidthType.DXA }, columnWidths: MCOLS, rows: [head, ...r] });
}

const references = [
  "Cox, I. J., Miller, M. L., Bloom, J. A., Fridrich, J., & Kalker, T. (2008). Digital Watermarking and Steganography (2nd ed.). Morgan Kaufmann.",
  "Petitcolas, F. A. P., Anderson, R. J., & Kuhn, M. G. (1999). Information hiding \u2013 a survey. Proceedings of the IEEE, 87(7), 1062\u20131078.",
  "Koch, E., & Zhao, J. (1995). Towards robust and hidden image copyright labeling. Proc. IEEE Workshop on Nonlinear Signal and Image Processing, 452\u2013455.",
  "Hsu, C.-T., & Wu, J.-L. (1999). Hidden digital watermarks in images. IEEE Transactions on Image Processing, 8(1), 58\u201368.",
  "Barni, M., Bartolini, F., Cappellini, V., & Piva, A. (1998). A DCT-domain system for robust image watermarking. Signal Processing, 66(3), 357\u2013372.",
  "Chen, B., & Wornell, G. W. (2001). Quantization index modulation: a class of provably good methods for digital watermarking. IEEE Transactions on Information Theory, 47(4), 1423\u20131443.",
  "Wang, Z., Bovik, A. C., Sheikh, H. R., & Simoncelli, E. P. (2004). Image quality assessment: from error visibility to structural similarity. IEEE Transactions on Image Processing, 13(4), 600\u2013612.",
  "Wallace, G. K. (1992). The JPEG still picture compression standard. IEEE Transactions on Consumer Electronics, 38(1), xviii\u2013xxxiv.",
  "Bender, W., Gruhl, D., Morimoto, N., & Lu, A. (1996). Techniques for data hiding. IBM Systems Journal, 35(3.4), 313\u2013336.",
  "Bradski, G. (2000). The OpenCV Library. Dr. Dobb\u2019s Journal of Software Tools.",
  "Harris, C. R., et al. (2020). Array programming with NumPy. Nature, 585, 357\u2013362.",
  "van der Walt, S., et al. (2014). scikit-image: image processing in Python. PeerJ, 2, e453.",
];

// ===================== BUILD =====================
const children = [];

// Title block
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 1200, after: 60 },
  children: [new TextRun({ text: "Comparative Design and Evaluation of an", bold: true, size: 40 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 300 },
  children: [new TextRun({ text: "Image Watermarking Method", bold: true, size: 40 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 120 },
  children: [new TextRun({ text: "Baseline LSB vs. Keyed Transform-Domain (DCT) Watermarking", italics: true, size: 26 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
  children: [new TextRun({ text: "Project 2 (Group) \u2014 Technical Report", size: 24 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 },
  children: [new TextRun({ text: "Group: [Group Name / Number]", size: 24, bold: true })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 },
  children: [new TextRun({ text: "Members: [Member 1], [Member 2], [Member 3], [Member 4]", size: 22 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 80 },
  children: [new TextRun({ text: "Course / Module: [Module Code & Name]", size: 22 })] }));
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { after: 600 },
  children: [new TextRun({ text: "Date: [Submission Date]", size: 22 })] }));
children.push(new Paragraph({ children: [new PageBreak()] }));

// TOC
children.push(new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Table of Contents")] }));
children.push(new TableOfContents("Contents", { hyperlink: true, headingStyleRange: "1-2" }));
children.push(new Paragraph({ children: [new PageBreak()] }));

// 1. Introduction
children.push(H1("1. Introduction"));
children.push(P("Digital images are copied and redistributed online with almost no effort, which makes it difficult for an owner to assert authorship or detect tampering. Digital image watermarking addresses this problem by embedding an imperceptible owner-specific signal directly into the image content, so that the mark travels with the image even after it is shared, edited or re-saved. A watermarking scheme is judged on three competing properties: imperceptibility (the watermarked image must look the same as the original), robustness (the mark must survive ordinary image processing and deliberate attacks), and capacity (how many bits can be carried). Improving one property usually weakens another, so practical schemes seek a sensible balance."));
children.push(P("This project designs, implements and evaluates two watermarking methods entirely in Python and compares them under identical conditions. The first is a spatial-domain Least Significant Bit (LSB) scheme, chosen as the baseline because it is the simplest and most widely taught approach. The second is an improved transform-domain method that embeds the watermark in the Discrete Cosine Transform (DCT) coefficients of the luminance channel, with two additional enhancements: a secret key that pseudo-randomly selects the carrier blocks, and redundant embedding with majority-vote decoding. The objective is to determine, with measured evidence, how much robustness and security the improved method gains, and at what cost to imperceptibility, when both are tested on the same images, the same watermark and the same five attacks."));
children.push(P("The remainder of the report describes the baseline (Section 2) and improved (Section 3) methods, the experimental setup (Section 4), the numerical and visual results (Section 5), a critical discussion (Section 6) and conclusions (Section 7), followed by references and the statement of member contributions."));

// 2. Baseline
children.push(H1("2. Baseline Method: Spatial-Domain LSB"));
children.push(P("The baseline embeds the watermark by overwriting the least significant bit of selected pixels. Because the LSB contributes at most one grey level (1/255) to a pixel value, changing it is essentially invisible to the human eye, which is why LSB substitution is the classic starting point for image data hiding."));
children.push(H2("2.1 Embedding"));
children.push(P("The binary watermark is flattened into a stream of bits in raster order. The cover image is kept in its native BGR form and the blue channel is used as the carrier. For the first N pixels of the blue channel (where N is the number of watermark bits), the LSB is cleared and replaced with the corresponding watermark bit using the bitwise operation pixel = (pixel AND 0xFE) OR bit. All other pixels and the red and green channels are left untouched."));
children.push(H2("2.2 Extraction"));
children.push(P("Extraction is blind and trivial: the receiver reads the LSB of the same first N blue-channel pixels and reshapes the recovered bit stream back into the watermark image. No secret key and no copy of the original image are required, which is convenient but also means anyone can read or overwrite the mark."));
children.push(P("The expected behaviour is near-perfect recovery when the image is untouched, but catastrophic failure under almost any processing, because operations such as compression or filtering completely rewrite the LSB plane. Section 5 confirms this experimentally.", { italics: true }));

// 3. Improved
children.push(H1("3. Improved Method: Keyed Transform-Domain (DCT) Watermarking"));
children.push(P("The improved method moves the watermark out of the fragile spatial LSB plane and into the frequency domain, where it can be tied to perceptually significant content that survives common processing. It combines three justified enhancements."));
children.push(H2("3.1 Enhancement 1 \u2014 Transform-domain, luminance embedding (robustness)"));
children.push(P("The cover is converted from BGR to YCrCb and the watermark is embedded only in the luminance (Y) channel, which carries most of the perceptual energy and is the channel best preserved by JPEG. The Y channel is divided into non-overlapping 8\u00d78 blocks and each carrier block is transformed with the 2-D DCT. A single mid-frequency coefficient at position (3,4) is used: low frequencies would be visible if altered, while high frequencies are the first to be discarded by compression and blurring, so a mid-band coefficient gives the best robustness-versus-visibility trade-off."));
children.push(P("Each bit is embedded by Quantization Index Modulation (QIM). The chosen coefficient is divided by a quantization step Q, rounded to the nearest integer level, and that level is forced to be even to encode a 0 or odd to encode a 1; the coefficient is then reconstructed as level \u00d7 Q before the inverse DCT. A larger Q increases robustness but lowers image quality; Q = 40 was selected after a sweep as the best balance. Extraction simply re-quantizes the coefficient and reads the parity of the level, so it is blind (no original image needed)."));
children.push(H2("3.2 Enhancement 2 \u2014 Keyed pseudo-random block selection (security)"));
children.push(P("A secret integer key seeds a pseudo-random number generator that produces a permutation of all 8\u00d78 block indices. The carrier blocks are drawn from this permutation, so the embedding locations are spread unpredictably across the image and depend entirely on the key. An attacker who does not know the key cannot locate the carrier blocks to read, remove or forge the watermark, even though the algorithm itself is public \u2014 satisfying Kerckhoffs\u2019s principle. The plain LSB baseline offers no such protection."));
children.push(H2("3.3 Enhancement 3 \u2014 Redundancy with majority voting (robustness)"));
children.push(P("Every watermark bit is embedded into three different blocks chosen by the key. During extraction the three recovered bits are combined by majority vote, so a single corrupted block cannot flip the decoded bit. Using an odd redundancy of three guarantees there are never tied votes. This simple error-tolerance step substantially lowers the bit-error rate after noisy or lossy attacks at a modest cost in capacity."));

// 4. Setup
children.push(H1("4. Experimental Setup"));
children.push(P("Both methods were implemented in Python 3 using NumPy and OpenCV for image handling and the DCT, and scikit-image for SSIM. The comparison was deliberately kept fair: identical cover images, an identical watermark and an identical set of attacks were applied to both methods."));
children.push(H2("4.1 Cover images and watermark"));
children.push(bullet("Cover images: three standard photographic test images (astronaut, coffee, chelsea), each standardised to 512\u00d7512 pixels. Results are reported as the mean over all three images."));
children.push(bullet("Watermark: a 32\u00d732 binary logo (1,024 bits) bearing the letters \u201cWM\u201d inside a border."));
children.push(...figure(path.join(RES, "watermarked", "watermark_logo.png"), 1.2, "Figure 1. The 32\u00d732 binary watermark logo (shown enlarged)."));
children.push(P("Note: for the final submission the group will replace these with its own cover images and its own watermark, as required by the brief; the framework is image-agnostic.", { italics: true, size: 20 }));
children.push(H2("4.2 Attacks"));
children.push(P("Five attacks were applied to the watermarked images of both methods:"));
children.push(num("JPEG compression at quality factor 50."));
children.push(num("Additive Gaussian noise (\u03c3 = 10 on the 0\u2013255 scale)."));
children.push(num("Resizing: downscale to 50% then upscale back to the original size."));
children.push(num("Gaussian blur (3\u00d73 kernel, \u03c3 = 0.8)."));
children.push(num("Cropping: the outer 25% border is removed (set to zero)."));
children.push(H2("4.3 Evaluation measures"));
children.push(P("Imperceptibility was measured between each cover and its watermarked version using PSNR (dB, higher is better) and SSIM (0\u20131, higher is better). Robustness was measured between the original and the extracted watermark using the Bit Error Rate (BER, lower is better), extraction accuracy (1 \u2212 BER) and Normalised Correlation (NC, where 1.0 is a perfect match and ~0 indicates no recovered structure)."));

// 5. Results
children.push(H1("5. Results and Comparison"));
children.push(H2("5.1 Imperceptibility"));
children.push(P("With no attack, both methods reproduce the cover image almost exactly. The single-bit LSB change is essentially lossless (PSNR \u2248 80 dB, SSIM = 1.000). The DCT method is slightly more intrusive because it perturbs mid-frequency energy, but at PSNR \u2248 41 dB and SSIM \u2248 0.97 the distortion is still well above the usual invisibility threshold of 40 dB and is not visible to the eye, as Figure 2 shows."));
children.push(impTable());
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40, after: 160 },
  children: [new TextRun({ text: "Table 1. Imperceptibility on the clean watermarked images (mean of 3 images).", italics: true, size: 20 })] }));
children.push(...figure(path.join(RES, "watermarked", "fig_imperceptibility.png"), 6.2, "Figure 2. Original cover and the two watermarked images. The marks are visually imperceptible."));

children.push(H2("5.2 Robustness under attack"));
children.push(P("Table 2 reports the mean robustness over the three images. The contrast is stark. The baseline gives perfect recovery on the clean image but effectively fails under every signal-processing attack: its NC collapses to near zero and its accuracy falls to roughly 50% (i.e. random guessing) for JPEG, noise, resizing and blurring. The improved method retains near-perfect recovery against JPEG (NC 0.995) and Gaussian noise (NC 0.993), and remains clearly the stronger method against resizing, blurring and cropping."));
children.push(resultsTable());
children.push(new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 40, after: 160 },
  children: [new TextRun({ text: "Table 2. Robustness comparison (mean of 3 images). NC: higher is better; BER: lower is better.", italics: true, size: 20 })] }));
children.push(...figure(path.join(RES, "plots", "fig_nc_comparison.png"), 6.0, "Figure 3. Normalised Correlation of the recovered watermark by attack (mean of 3 images)."));
children.push(...figure(path.join(RES, "plots", "fig_ber_comparison.png"), 6.0, "Figure 4. Bit Error Rate of the recovered watermark by attack (mean of 3 images)."));

children.push(H2("5.3 Visual evidence of recovery"));
children.push(P("The numerical findings are confirmed visually in Figure 5. For the baseline (top row), the recovered \u201cWM\u201d logo dissolves into random noise after JPEG, noise, resizing and blurring, and is lost entirely after cropping (the carrier pixels lie in the removed border). For the improved method (bottom row) the logo is recovered cleanly after JPEG and noise, and is still partially legible after cropping; resizing and blurring degrade it the most, in agreement with the NC scores."));
children.push(...figure(path.join(RES, "recovered", "fig_recovered_watermarks.png"), 6.4, "Figure 5. Recovered watermarks. Top: baseline LSB. Bottom: improved DCT. Left: original watermark for reference."));
children.push(...figure(path.join(RES, "attacked", "fig_attacked_images.png"), 6.4, "Figure 6. The watermarked image (improved method) after each of the five attacks."));

// 6. Discussion
children.push(H1("6. Discussion and Evaluation"));
children.push(H2("6.1 Why the results look this way"));
children.push(P("The baseline fails because information stored in the least significant bit has no perceptual significance, so any operation that rewrites pixel values \u2014 quantizing for JPEG, adding noise, resampling or averaging neighbours during blur \u2014 destroys the LSB plane while leaving the visible image intact. The improved method succeeds against JPEG and noise because the watermark is carried by a mid-frequency DCT coefficient with a quantization step (Q = 40) larger than the perturbation these attacks introduce, so the decoded parity is preserved; redundancy and majority voting then clean up the few blocks that are corrupted."));
children.push(H2("6.2 Strengths and limitations"));
children.push(P("Strengths of the improved method: strong robustness to compression and noise, a genuine security guarantee from the secret key, and blind extraction. Its limitations are equally clear and are visible in the data. Resizing and blurring are low-pass operations that attenuate exactly the mid-frequency band the watermark lives in, which is why NC falls to about 0.57 for those two attacks; this is a well-known weakness of single-coefficient DCT schemes rather than a bug. The method is also slightly less imperceptible than the baseline (41 vs 80 dB, still invisible) and more computationally costly because of the block DCTs. The baseline\u2019s only advantages are its simplicity, very high capacity and near-lossless quality, none of which compensate for its complete lack of robustness or security."));
children.push(H2("6.3 Suitability"));
children.push(P("The baseline is suitable only as a fragile watermark \u2014 for example, tamper detection in a controlled pipeline where the image is never re-processed. The improved method is suitable for realistic robust-watermarking use such as copyright marking of images that will be compressed and shared, especially where the secret key matters. For applications dominated by heavy geometric distortion, a future version should spread the bit across several mid-band coefficients or add synchronisation, as noted below."));

// 7. Conclusion
children.push(H1("7. Conclusion"));
children.push(P("This project implemented, from scratch in Python, a baseline spatial-domain LSB watermark and an improved keyed transform-domain (DCT) watermark, and evaluated both on the same three images, the same 1,024-bit logo and the same five attacks using PSNR, SSIM, BER, accuracy and NC. Both methods are visually imperceptible, but their robustness differs enormously. The baseline is destroyed by every signal-processing attack (accuracy ~50%), whereas the improved method recovers the watermark almost perfectly after JPEG compression and Gaussian noise (NC \u2248 0.99) and remains the stronger method under resizing, blurring and cropping. The improved method also adds key-based security that the baseline lacks. We therefore conclude that the improved keyed-DCT method performs better overall, and that its only real weakness \u2014 reduced robustness to low-pass geometric attacks \u2014 is a clear direction for future work (multi-coefficient or spread-spectrum embedding with synchronisation)."));

// 8. References
children.push(H1("8. References"));
references.forEach((r, i) => children.push(new Paragraph({
  numbering: { reference: "refs", level: 0 }, spacing: { after: 80 },
  children: [new TextRun({ text: r, size: 20 })]
})));

// 9. Appendix
children.push(H1("9. Appendix / Member Contribution"));
children.push(P("All group members contributed to the design discussions and the face-to-face demonstration. The table below summarises the main responsibilities (to be completed with the group\u2019s real names and IDs)."));
children.push(memberTable());
children.push(new Paragraph({ spacing: { before: 200 }, children: [new TextRun({ text: "Supporting material in the submitted ZIP:", bold: true })] }));
children.push(bullet("src/ \u2014 watermark_methods.py, attacks.py, metrics.py, prepare_assets.py, run_experiment.py."));
children.push(bullet("results/ \u2014 metrics.csv, watermarked/, attacked/, recovered/, plots/."));
children.push(bullet("README.txt \u2014 how to reproduce all figures and numbers in this report."));

// ---------- document ----------
const doc = new Document({
  styles: {
    default: { document: { run: { font: "Arial", size: 22 } } },
    paragraphStyles: [
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 30, bold: true, font: "Arial", color: "1F3864" },
        paragraph: { spacing: { before: 280, after: 160 }, outlineLevel: 0 } },
      { id: "Heading2", name: "Heading 2", basedOn: "Normal", next: "Normal", quickFormat: true,
        run: { size: 25, bold: true, font: "Arial", color: "2E5496" },
        paragraph: { spacing: { before: 180, after: 100 }, outlineLevel: 1 } },
    ]
  },
  numbering: {
    config: [
      { reference: "bullets", levels: [{ level: 0, format: LevelFormat.BULLET, text: "\u2022", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 280 } } } }] },
      { reference: "nums", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "%1.", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 560, hanging: 280 } } } }] },
      { reference: "refs", levels: [{ level: 0, format: LevelFormat.DECIMAL, text: "[%1]", alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 620, hanging: 360 } } } }] },
    ]
  },
  sections: [{
    properties: { page: { size: { width: 12240, height: 15840 }, margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 } } },
    headers: { default: new Header({ children: [new Paragraph({ alignment: AlignmentType.RIGHT, border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: "2E5496", space: 2 } }, children: [new TextRun({ text: "Image Watermarking \u2014 Baseline vs Improved (DCT)", size: 16, color: "808080" })] })] }) },
    footers: { default: new Footer({ children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: "Page ", size: 16 }), new TextRun({ children: [PageNumber.CURRENT], size: 16 })] })] }) },
    children
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync(path.join(ROOT, "Technical_Report.docx"), buf);
  console.log("Technical_Report.docx written");
});

import path from "path";
import fs from "fs";
import fetch from "node-fetch";
import { saveAsTextFile } from "../services/textService.js";
import { appendToCsv } from "../services/csvService.js";
import { appendToGoogleSheet } from "../services/googleSheetService.js";
import { getPromptByCategory } from "../services/promptService.js"; // ✅ new import
import { createInvoiceRecord } from "../services/invoiceHistoryService.js";

const syncToSheetsEnabled = (body) => {
  const v = body?.syncToGoogleSheets;
  if (v === undefined || v === null || v === "") return true;
  const s = String(v).toLowerCase();
  return s !== "false" && s !== "0" && s !== "off";
};

export const processInstantOCR = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const imagePath = path.resolve(`src/uploads/${req.file.filename}`);
    if (!fs.existsSync(imagePath)) {
      return res.status(404).json({ error: "File not found" });
    }

    console.log("Processing OCR for:", imagePath);

    const imageBuffer = fs.readFileSync(imagePath);
    const imageBase64 = imageBuffer.toString("base64");

    // 🧩 Get category-based prompt
    const category = req.body.category || "default";
    const prompt = getPromptByCategory(category);

    const t0 = Date.now();
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "ministral-3:14b-cloud",
        prompt,
        images: [imageBase64],
        stream: false,
      }),
    });

    const raw = await response.text();
    let data = null;
    if (raw) {
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error(
          `Ollama returned non-JSON (${response.status}): ${raw.slice(0, 200) || response.statusText}`
        );
      }
    }
    if (!response.ok) {
      const detail = data?.error || raw?.slice(0, 200) || response.statusText;
      throw new Error(`Ollama request failed (${response.status}): ${detail}`);
    }
    const extractedText = data?.response?.trim() || "No text found";
    const ocrSeconds = (Date.now() - t0) / 1000;

    // 💾 Save outputs and update Sheet
    const textPath = await saveAsTextFile(req.file.filename, extractedText);
    const { csvPath, csvRow } = await appendToCsv(req.file.filename, extractedText);

    const sheetSync = syncToSheetsEnabled(req.body);
    if (sheetSync) {
      await appendToGoogleSheet({
        filename: req.file.filename,
        text: extractedText,
      });
    }

    const status = sheetSync ? "Synced" : "Extracted";
    const invoiceId = createInvoiceRecord({
      source: "instant",
      category,
      status,
      sheetSynced: sheetSync,
      fileOriginalName: req.file.originalname || req.file.filename,
      storedFile: req.file.filename,
      mimeType: req.file.mimetype || "application/octet-stream",
      ocrSeconds,
      invoiceNumber: null,
      vendorName: null,
      fullText: extractedText,
      csvRow: csvRow,
      preview: extractedText.slice(0, 500),
      invoiceFormJson: null,
    });

    res.status(200).json({
  success: true,
  message: `OCR processing complete (${category})`,
  category,
  file: req.file.filename,
  sheetSynced: sheetSync,
  invoiceId,
  storedFile: req.file.filename,
  mimeType: req.file.mimetype || "application/octet-stream",
  originalName: req.file.originalname || req.file.filename,
  ocrSeconds,

  text: extractedText,                      // frontend: results.text
  preview: extractedText.slice(0, 200),     // frontend: results.preview
  csv: csvRow,                              // frontend: results.csv

  textFile: textPath,
  csvFile: csvPath,
});


  } catch (error) {
    console.error("Instant OCR Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};


// import path from "path";
// import fs from "fs";
// import { convert } from "pdf-poppler";
// import fetch from "node-fetch";
// import { saveAsTextFile } from "../services/textService.js";
// import { appendToCsv } from "../services/csvService.js";
// import { appendToGoogleSheet } from "../services/googleSheetService.js";
// import { getPromptByCategory } from "../services/promptService.js";

// // ─────────────────────────────────────────────
// // HELPER: Detect if uploaded file is a PDF
// // ─────────────────────────────────────────────
// const isPdf = (filename) =>
//   path.extname(filename).toLowerCase() === ".pdf";

// // ─────────────────────────────────────────────
// // HELPER: Convert PDF pages → base64 image array
// //
// // Uses `pdf-poppler` (already in your dependencies) to
// // rasterize each page into a JPEG, then reads each as base64.
// // ─────────────────────────────────────────────
// const pdfToBase64Images = async (pdfPath) => {
//   const tmpDir = `${pdfPath}_pages`;
//   fs.mkdirSync(tmpDir, { recursive: true });

//   try {
//     await convert(pdfPath, {
//       format: "jpeg",
//       out_dir: tmpDir,
//       out_prefix: "page",
//       page: null,        // null = all pages; set e.g. 1 to do only page 1
//       resolution: 150,   // 150 DPI — good balance of quality vs speed for OCR
//     });

//     const pageFiles = fs
//       .readdirSync(tmpDir)
//       .filter((f) => f.endsWith(".jpg") || f.endsWith(".jpeg"))
//       .sort(); // ensure correct page order

//     if (pageFiles.length === 0) {
//       throw new Error("pdf-poppler produced no pages. Check your Poppler installation.");
//     }

//     return pageFiles.map((file) => {
//       const buffer = fs.readFileSync(path.join(tmpDir, file));
//       return buffer.toString("base64");
//     });
//   } finally {
//     // Always clean up temp page images
//     fs.rmSync(tmpDir, { recursive: true, force: true });
//   }
// };

// // ─────────────────────────────────────────────
// // HELPER: Run OCR on a single base64 image
// // ─────────────────────────────────────────────
// const runOcrOnImage = async (base64Image, prompt) => {
//   const response = await fetch("http://localhost:11434/api/generate", {
//     method: "POST",
//     headers: { "Content-Type": "application/json" },
//     body: JSON.stringify({
//       model: "minicpm-v:8b",
//       prompt,
//       images: [base64Image],
//       stream: false,
//     }),
//   });

//   if (!response.ok) {
//     throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
//   }

//   const data = await response.json();
//   return data?.response?.trim() || "";
// };

// // ─────────────────────────────────────────────
// // MAIN CONTROLLER: processInstantOCR
// //
// // Handles both IMAGE and PDF uploads.
// //   • Image → single OCR call (existing behaviour, unchanged)
// //   • PDF   → rasterize pages → OCR each page → join results
// // ─────────────────────────────────────────────
// export const processInstantOCR = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: "No file uploaded" });
//     }

//     const filePath = path.resolve(`src/uploads/${req.file.filename}`);
//     if (!fs.existsSync(filePath)) {
//       return res.status(404).json({ error: "File not found" });
//     }

//     console.log("Processing OCR for:", filePath);

//     const category = req.body.category || "default";
//     const prompt = getPromptByCategory(category);

//     let extractedText = "";

//     if (isPdf(req.file.originalname)) {
//       // ── PDF PATH ──────────────────────────────
//       console.log("PDF detected — converting pages to images...");

//       const pageImages = await pdfToBase64Images(filePath);
//       console.log(`  → ${pageImages.length} page(s) found`);

//       const pageTexts = [];

//       for (let i = 0; i < pageImages.length; i++) {
//         console.log(`  → OCR page ${i + 1}/${pageImages.length}...`);
//         const pageText = await runOcrOnImage(pageImages[i], prompt);
//         if (pageText) {
//           pageTexts.push(`--- Page ${i + 1} ---\n${pageText}`);
//         }
//       }

//       extractedText = pageTexts.join("\n\n") || "No text found";
//     } else {
//       // ── IMAGE PATH (existing behaviour, unchanged) ──
//       const imageBuffer = fs.readFileSync(filePath);
//       const imageBase64 = imageBuffer.toString("base64");
//       extractedText = await runOcrOnImage(imageBase64, prompt);
//       extractedText = extractedText || "No text found";
//     }

//     // ── Save outputs (same for both paths) ──────
//     const textPath = await saveAsTextFile(req.file.filename, extractedText);
//     const { csvPath, csvRow } = await appendToCsv(req.file.filename, extractedText);

//     await appendToGoogleSheet({
//       filename: req.file.filename,
//       text: extractedText,
//     });

//     res.status(200).json({
//       success: true,
//       message: `OCR processing complete (${category})`,
//       category, 
//       file: req.file.filename,
//       fileType: isPdf(req.file.originalname) ? "pdf" : "image",

//       text: extractedText,
//       preview: extractedText.slice(0, 200),
//       csv: csvRow,

//       textFile: textPath,
//       csvFile: csvPath,
//     });
//   } catch (error) {
//     console.error("Instant OCR Error:", error);
//     res.status(500).json({ success: false, error: error.message });
//   }
// };
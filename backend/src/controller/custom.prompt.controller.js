// import path from "path";
// import fs from "fs-extra";
// import fetch from "node-fetch";
// import { saveAsTextFile } from "../services/textService.js";
// import { appendToCsv } from "../services/csvService.js";
// import { appendToGoogleSheet } from "../services/googleSheetService.js";
// import { getPromptByCategory } from "../services/promptService.js";

// const BASE_DIR = path.resolve("src/custom");

// export const processCustomPromptOCR = async (req, res) => {
//   try {
//     if (!req.file) {
//       return res.status(400).json({ error: "No file uploaded" });
//     }

//     const { prompt, category } = req.body;
//     const categoryName = category?.toLowerCase() || "default";

//     // ✅ Create text and CSV directories
//     const textDir = path.join(BASE_DIR, "text");
//     const csvDir = path.join(BASE_DIR, "csv");
//     await fs.ensureDir(textDir);
//     await fs.ensureDir(csvDir);

//     // Uploaded file path
//     const imagePath = path.resolve(`src/uploads/${req.file.filename}`);
//     if (!fs.existsSync(imagePath)) {
//       return res.status(404).json({ error: "File not found" });
//     }

//     console.log(`⚙️ Running Custom Prompt OCR for: ${req.file.originalname} (Category: ${categoryName})`);

//     const imageBuffer = await fs.readFile(imagePath);
//     const imageBase64 = imageBuffer.toString("base64");

//     // 🧠 Combine category-specific prompt + user prompt (if provided)
//     const categoryPrompt = getPromptByCategory(categoryName);
//     const finalPrompt = prompt?.trim()
//       ? `${categoryPrompt}\n\nAdditional User Instruction:\n${prompt.trim()}`
//       : categoryPrompt;

//     console.log("📝 Final Prompt Used:\n", finalPrompt);

//     // 🪄 Send request to MiniCPM-V OCR model
//     const response = await fetch("http://localhost:11434/api/generate", {
//       method: "POST",
//       headers: { "Content-Type": "application/json" },
//       body: JSON.stringify({
//         model: "minicpm-v:8b",
//         prompt: finalPrompt,
//         images: [imageBase64],
//         stream: false,
//       }),
//     });

//     const data = await response.json();
//     const extractedText = data?.response?.trim() || "No text found";

//     // 💾 Save Text and CSV files (using services)
//     const timestamp = Date.now();
//     const textFilePath = await saveAsTextFile(req.file.originalname, extractedText, textDir);
//     const csvFilePath = await appendToCsv(req.file.originalname, extractedText, csvDir);


//     await saveAsTextFile(textFilePath, extractedText);
//     await appendToCsv(csvFilePath, extractedText);

//     // 🧾 Update Google Sheets
//     await appendToGoogleSheet({
//       timestamp: new Date().toISOString(),
//       filename: req.file.originalname,
//       text: extractedText,
//     });

//     // 🧹 Remove temporary upload file
//     await fs.remove(imagePath);

//     res.status(200).json({
//       success: true,
//       message: `Custom Prompt OCR completed (${categoryName})`,
//       category: categoryName,
//       file: req.file.originalname,
//       scheduler: {
//         textFile: textFilePath,
//         csvFile: csvFilePath,
//       },
//     });
//   } catch (error) {
//     console.error("❌ Custom Prompt OCR Error:", error);
//     res.status(500).json({ success: false, error: error.message });
//   }
// };

import path from "path";
import fs from "fs-extra";
import fetch from "node-fetch";
import { saveAsTextFile } from "../services/textService.js";
import { appendToCsv } from "../services/csvService.js";
import { appendToGoogleSheet } from "../services/googleSheetService.js";
import { getPromptByCategory } from "../services/promptService.js";
import { createInvoiceRecord } from "../services/invoiceHistoryService.js";

const BASE_DIR = path.resolve("src/custom");

const syncToSheetsEnabled = (body) => {
  const v = body?.syncToGoogleSheets;
  if (v === undefined || v === null || v === "") return true;
  const s = String(v).toLowerCase();
  return s !== "false" && s !== "0" && s !== "off";
};

export const processCustomPromptOCR = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    const { prompt, category } = req.body;
    const categoryName = category?.toLowerCase() || "default";

    // Prepare save folders
    const textDir = path.join(BASE_DIR, "text");
    const csvDir = path.join(BASE_DIR, "csv");
    await fs.ensureDir(textDir);
    await fs.ensureDir(csvDir);

    // Uploaded file path
    const imagePath = path.resolve(`src/uploads/${req.file.filename}`);
    if (!fs.existsSync(imagePath)) {
      return res.status(404).json({ error: "File not found" });
    }

    console.log(`⚙️ Running Custom Prompt OCR for: ${req.file.originalname}`);

    const imageBuffer = await fs.readFile(imagePath);
    const imageBase64 = imageBuffer.toString("base64");

    // Build final prompt
    // const categoryPrompt = getPromptByCategory(categoryName);
    // const finalPrompt = prompt?.trim()
    //   ? `${categoryPrompt}\n\nAdditional User Instruction:\n${prompt.trim()}`
    //   : categoryPrompt;

    const categoryPrompt = getPromptByCategory(categoryName);
    const finalPrompt = prompt?.trim()
      ? prompt.trim()          // custom prompt typed → use it alone
      : categoryPrompt;        // nothing typed → fall back to category prompt


    console.log("📝 Final Prompt Used:\n", finalPrompt);

    const t0 = Date.now();
    // Send to MiniCPM
    const response = await fetch("http://localhost:11434/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "ministral-3:14b-cloud",
        prompt: finalPrompt,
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

    // Save text + CSV once (correct)
    const textFilePath = await saveAsTextFile(req.file.originalname, extractedText, textDir);
    const { csvPath, csvRow } = await appendToCsv(req.file.originalname, extractedText, csvDir);

    const sheetSync = syncToSheetsEnabled(req.body);
    if (sheetSync) {
      await appendToGoogleSheet({
        timestamp: new Date().toISOString(),
        filename: req.file.originalname,
        text: extractedText,
      });
    }

    const status = sheetSync ? "Synced" : "Extracted";
    const invoiceId = createInvoiceRecord({
      source: "custom",
      category: categoryName,
      status,
      sheetSynced: sheetSync,
      fileOriginalName: req.file.originalname,
      storedFile: null,
      mimeType: req.file.mimetype || null,
      ocrSeconds,
      invoiceNumber: null,
      vendorName: null,
      fullText: extractedText,
      csvRow: csvRow,
      preview: extractedText.slice(0, 500),
      invoiceFormJson: null,
    });

    // Remove uploaded temp file
    await fs.remove(imagePath);
    // Read CSV so we can send content to frontend


    res.status(200).json({
      success: true,
      message: "Custom Prompt OCR completed",
      category: categoryName,
      file: req.file.originalname,
      sheetSynced: sheetSync,
      invoiceId,
      ocrSeconds,
      results: {
        fullText: extractedText,
        preview: extractedText.slice(0, 500),
        textFile: textFilePath,
        csvFile: csvPath,
        csvRow: csvRow,
      },
    });



  } catch (error) {
    console.error("❌ Custom Prompt OCR Error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};

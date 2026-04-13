import path from "path";
import fs from "fs";
import {
  listInvoiceRecords,
  getInvoiceRecordById,
  updateInvoiceRecord,
  deleteInvoiceRecord,
} from "../services/invoiceHistoryService.js";

const UPLOAD_DIR = path.resolve("src/uploads");

export const listInvoices = (req, res) => {
  try {
    const limit = req.query.limit;
    const q = req.query.q;
    const invoices = listInvoiceRecords({ limit, q });
    res.json({ success: true, invoices });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
};

export const getInvoice = (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid id" });
    }
    const inv = getInvoiceRecordById(id);
    if (!inv) return res.status(404).json({ success: false, error: "Not found" });
    res.json({ success: true, invoice: inv });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
};

export const patchInvoice = (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid id" });
    }
    const body = req.body || {};
    const patch = {};
    if (Object.prototype.hasOwnProperty.call(body, "invoiceNumber")) {
      patch.invoiceNumber = body.invoiceNumber;
    }
    if (Object.prototype.hasOwnProperty.call(body, "vendorName")) {
      patch.vendorName = body.vendorName;
    }
    if (Object.prototype.hasOwnProperty.call(body, "invoiceFormJson")) {
      patch.invoiceFormJson = body.invoiceFormJson;
    }
    if (Object.prototype.hasOwnProperty.call(body, "status")) {
      patch.status = body.status;
    }
    const ok = updateInvoiceRecord(id, patch);
    if (!ok) return res.status(404).json({ success: false, error: "Not found" });
    res.json({ success: true, invoice: getInvoiceRecordById(id) });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
};

export const deleteInvoice = (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid id" });
    }
    const inv = getInvoiceRecordById(id);
    if (!inv) return res.status(404).json({ success: false, error: "Not found" });
    if (inv.storedFile) {
      try {
        const safe = path.basename(inv.storedFile);
        const abs = path.join(UPLOAD_DIR, safe);
        const resolvedUpload = path.resolve(UPLOAD_DIR);
        const resolvedFile = path.resolve(abs);
        if (
          (resolvedFile.startsWith(resolvedUpload + path.sep) || resolvedFile === resolvedUpload) &&
          fs.existsSync(resolvedFile)
        ) {
          fs.unlinkSync(resolvedFile);
        }
      } catch {
        /* ignore file cleanup errors */
      }
    }
    deleteInvoiceRecord(id);
    res.json({ success: true });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
};

export const getInvoiceFile = (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: "Invalid id" });
    }
    const inv = getInvoiceRecordById(id);
    if (!inv || !inv.storedFile) {
      return res.status(404).json({ success: false, error: "No file for this invoice" });
    }
    const safe = path.basename(inv.storedFile);
    if (safe !== inv.storedFile || /[^\w.-]/.test(safe)) {
      return res.status(400).json({ success: false, error: "Invalid stored file" });
    }
    const abs = path.join(UPLOAD_DIR, safe);
    const resolvedUpload = path.resolve(UPLOAD_DIR);
    const resolvedFile = path.resolve(abs);
    if (
      !resolvedFile.startsWith(resolvedUpload + path.sep) &&
      resolvedFile !== resolvedUpload
    ) {
      return res.status(400).json({ success: false, error: "Invalid path" });
    }
    if (!fs.existsSync(resolvedFile) || !fs.statSync(resolvedFile).isFile()) {
      return res.status(404).json({ success: false, error: "File missing on disk" });
    }
    const mime =
      inv.mimeType && /^[\w/+.-]+$/.test(inv.mimeType)
        ? inv.mimeType
        : "application/octet-stream";
    res.setHeader("Content-Type", mime);
    res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    res.sendFile(resolvedFile, (err) => {
      if (err && !res.headersSent) {
        res.status(500).json({ success: false, error: err.message || "Failed to send file" });
      }
    });
  } catch (e) {
    res.status(500).json({ success: false, error: e.message });
  }
};

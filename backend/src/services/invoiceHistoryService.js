import db from "../db/sqlite.js";

function mapRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    source: row.source,
    category: row.category,
    status: row.status,
    sheetSynced: Boolean(row.sheet_synced),
    fileOriginalName: row.file_original_name,
    storedFile: row.stored_file,
    mimeType: row.mime_type,
    ocrSeconds: row.ocr_seconds,
    invoiceNumber: row.invoice_number,
    vendorName: row.vendor_name,
    preview: row.preview,
    fullText: row.full_text,
    csvRow: row.csv_row,
    invoiceFormJson: row.invoice_form_json,
  };
}

function mapListRow(row) {
  if (!row) return null;
  return {
    id: row.id,
    createdAt: row.created_at,
    source: row.source,
    category: row.category,
    status: row.status,
    sheetSynced: Boolean(row.sheet_synced),
    fileOriginalName: row.file_original_name,
    storedFile: row.stored_file,
    mimeType: row.mime_type,
    ocrSeconds: row.ocr_seconds,
    invoiceNumber: row.invoice_number,
    vendorName: row.vendor_name,
    preview: row.preview,
    fullText: "",
    csvRow: null,
    invoiceFormJson: row.invoice_form_json,
  };
}

/**
 * @param {object} rec
 * @param {'instant'|'custom'|'scheduler'} rec.source
 */
export function createInvoiceRecord(rec) {
  const created_at = new Date().toISOString();
  const stmt = db.prepare(`
    INSERT INTO invoices (
      created_at, source, category, status, sheet_synced,
      file_original_name, stored_file, mime_type, ocr_seconds,
      invoice_number, vendor_name, full_text, csv_row, preview, invoice_form_json
    ) VALUES (
      @created_at, @source, @category, @status, @sheet_synced,
      @file_original_name, @stored_file, @mime_type, @ocr_seconds,
      @invoice_number, @vendor_name, @full_text, @csv_row, @preview, @invoice_form_json
    )
  `);
  const info = stmt.run({
    created_at,
    source: rec.source,
    category: rec.category ?? null,
    status: rec.status ?? "Extracted",
    sheet_synced: rec.sheetSynced ? 1 : 0,
    file_original_name: rec.fileOriginalName ?? null,
    stored_file: rec.storedFile ?? null,
    mime_type: rec.mimeType ?? null,
    ocr_seconds: rec.ocrSeconds ?? null,
    invoice_number: rec.invoiceNumber ?? null,
    vendor_name: rec.vendorName ?? null,
    full_text: rec.fullText ?? "",
    csv_row: rec.csvRow ?? null,
    preview: rec.preview ?? null,
    invoice_form_json: rec.invoiceFormJson ?? null,
  });
  return Number(info.lastInsertRowid);
}

export function updateInvoiceRecord(id, patch) {
  const row = db.prepare(`SELECT id FROM invoices WHERE id = ?`).get(id);
  if (!row) return false;
  const fields = [];
  const params = { id };
  if (Object.prototype.hasOwnProperty.call(patch, "invoiceNumber")) {
    fields.push("invoice_number = @invoice_number");
    params.invoice_number = patch.invoiceNumber;
  }
  if (Object.prototype.hasOwnProperty.call(patch, "vendorName")) {
    fields.push("vendor_name = @vendor_name");
    params.vendor_name = patch.vendorName;
  }
  if (Object.prototype.hasOwnProperty.call(patch, "invoiceFormJson")) {
    fields.push("invoice_form_json = @invoice_form_json");
    params.invoice_form_json = patch.invoiceFormJson;
  }
  if (Object.prototype.hasOwnProperty.call(patch, "status")) {
    fields.push("status = @status");
    params.status = patch.status;
  }
  if (!fields.length) return true;
  db.prepare(`UPDATE invoices SET ${fields.join(", ")} WHERE id = @id`).run(params);
  return true;
}

const LIST_COLS = `id, created_at, source, category, status, sheet_synced, file_original_name, stored_file, mime_type, ocr_seconds, invoice_number, vendor_name, preview, invoice_form_json`;

export function listInvoiceRecords({ limit = 100, q = "" } = {}) {
  const lim = Math.min(500, Math.max(1, Number(limit) || 100));
  const needle = String(q || "").trim();
  if (needle) {
    const rows = db
      .prepare(
        `SELECT ${LIST_COLS} FROM invoices
         WHERE file_original_name LIKE '%' || @n || '%' COLLATE NOCASE
            OR IFNULL(invoice_number,'') LIKE '%' || @n || '%' COLLATE NOCASE
            OR IFNULL(vendor_name,'') LIKE '%' || @n || '%' COLLATE NOCASE
            OR preview LIKE '%' || @n || '%' COLLATE NOCASE
         ORDER BY id DESC LIMIT @lim`
      )
      .all({ n: needle, lim });
    return rows.map(mapListRow);
  }
  const rows = db.prepare(`SELECT ${LIST_COLS} FROM invoices ORDER BY id DESC LIMIT ?`).all(lim);
  return rows.map(mapListRow);
}

export function getInvoiceRecordById(id) {
  const row = db.prepare(`SELECT * FROM invoices WHERE id = ?`).get(id);
  return mapRow(row);
}

export function deleteInvoiceRecord(id) {
  const info = db.prepare(`DELETE FROM invoices WHERE id = ?`).run(id);
  return info.changes > 0;
}

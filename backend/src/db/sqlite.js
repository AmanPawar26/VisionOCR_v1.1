import fs from "fs";
import path from "path";
import Database from "better-sqlite3";

const dataDir = path.join(process.cwd(), "data");
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.join(dataDir, "intellidoc.sqlite");
const db = new Database(dbPath);

db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS invoices (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT NOT NULL,
    source TEXT NOT NULL,
    category TEXT,
    status TEXT NOT NULL,
    sheet_synced INTEGER NOT NULL DEFAULT 1,
    file_original_name TEXT,
    stored_file TEXT,
    mime_type TEXT,
    ocr_seconds REAL,
    invoice_number TEXT,
    vendor_name TEXT,
    full_text TEXT NOT NULL DEFAULT '',
    csv_row TEXT,
    preview TEXT,
    invoice_form_json TEXT
  );
  CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at DESC);
  CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
`);

export default db;

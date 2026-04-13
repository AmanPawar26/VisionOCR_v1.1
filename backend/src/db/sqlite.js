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
  CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);
  CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
`);

/** Older DB files keep their original CREATE TABLE shape; align columns with current code. */
function migrateInvoicesColumns() {
  const row = db
    .prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name='invoices'`)
    .get();
  if (!row) return;

  const cols = new Set(db.prepare(`PRAGMA table_info(invoices)`).all().map((c) => c.name));
  const add = (name, ddl) => {
    if (cols.has(name)) return;
    db.exec(`ALTER TABLE invoices ADD COLUMN ${name} ${ddl}`);
    cols.add(name);
  };

  add("category", "TEXT");
  add("sheet_synced", "INTEGER NOT NULL DEFAULT 1");
  add("file_original_name", "TEXT");
  add("stored_file", "TEXT");
  add("mime_type", "TEXT");
  add("ocr_seconds", "REAL");
  add("invoice_number", "TEXT");
  add("vendor_name", "TEXT");
  add("full_text", "TEXT NOT NULL DEFAULT ''");
  add("csv_row", "TEXT");
  add("preview", "TEXT");
  add("invoice_form_json", "TEXT");
}

migrateInvoicesColumns();

export default db;

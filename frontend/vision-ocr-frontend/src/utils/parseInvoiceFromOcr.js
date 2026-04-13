const JSON_MARKER = "---INTELLIDOC_JSON---"

function tryParseJsonBlock(text) {
  if (!text || typeof text !== "string") return null
  const idx = text.lastIndexOf(JSON_MARKER)
  if (idx === -1) return null
  const raw = text.slice(idx + JSON_MARKER.length).trim()
  if (!raw) return null
  try {
    return JSON.parse(raw)
  } catch {
    return null
  }
}

/** "Label: value" on same line; value may be empty */
function lineValue(text, patterns) {
  const lines = text.split(/\r?\n/)
  for (const line of lines) {
    const t = line.trim()
    if (!t) continue
    for (const re of patterns) {
      const m = t.match(re)
      if (m && m[1] != null) {
        const v = m[1].trim()
        if (v) return v
      }
    }
  }
  return ""
}

const LABELS = {
  vendorName: [
    /^vendor\s*name\s*:\s*(.+)$/i,
    /^vendor\s*:\s*(.+)$/i,
    /^seller\s*name\s*:\s*(.+)$/i,
    /^from\s*:\s*(.+)$/i,
  ],
  vendorPhone: [/^vendor\s*phone\s*:\s*(.+)$/i, /^phone\s*:\s*(.+)$/i, /^tel(?:ephone)?\s*:\s*(.+)$/i],
  vendorAddress: [/^vendor\s*address\s*:\s*(.+)$/i, /^seller\s*address\s*:\s*(.+)$/i],
  vendorEmail: [/^vendor\s*email\s*:\s*(.+)$/i, /^email\s*:\s*(.+)$/i],
  billedName: [
    /^billed\s*to\s*name\s*:\s*(.+)$/i,
    /^bill\s*to\s*:\s*(.+)$/i,
    /^ship\s*to\s*name\s*:\s*(.+)$/i,
    /^ship\s*to\s*:\s*(.+)$/i,
    /^customer\s*name\s*:\s*(.+)$/i,
  ],
  billedContact: [/^billed\s*to\s*contact\s*:\s*(.+)$/i, /^contact\s*:\s*(.+)$/i],
  billedAddress: [/^billed\s*to\s*address\s*:\s*(.+)$/i, /^ship\s*to\s*address\s*:\s*(.+)$/i],
  invoiceNumber: [/^invoice\s*(?:#|number|no\.?)\s*:\s*(.+)$/i, /^inv\s*[#:]?\s*(.+)$/i],
  invoiceDate: [/^invoice\s*date\s*:\s*(.+)$/i],
  dueDate: [/^due\s*date\s*:\s*(.+)$/i],
  currency: [/^currency\s*:\s*(.+)$/i],
  paymentMethod: [/^payment\s*method\s*:\s*(.+)$/i],
  notes: [/^notes?\s*:\s*(.+)$/i, /^memo\s*:\s*(.+)$/i],
}

function normalizeDateForInput(value) {
  if (!value) return ""
  const v = value.trim()
  const iso = v.match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`
  const dmy = v.match(/^(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})$/)
  if (dmy) {
    let d = Number(dmy[1])
    let m = Number(dmy[2])
    let y = Number(dmy[3])
    if (y < 100) y += 2000
    return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`
  }
  return ""
}

function nextId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function defaultLineItems() {
  return [
    { id: nextId(), description: "", qty: "1", unitPrice: "0" },
    { id: nextId(), description: "", qty: "1", unitPrice: "0" },
  ]
}

function parseTotalsAndLines(text) {
  const out = { taxPct: "", discount: "", shipping: "", lineItems: null }
  const lines = text.split(/\r?\n/)
  const rows = []
  for (const line of lines) {
    const t = line.trim()
    const m = t.match(
      /^Line Item:\s*(.+?)\s*\|\s*Qty:\s*([\d.]+)\s*\|\s*Unit Price:\s*([\d.,]+)/i
    )
    if (m) {
      rows.push({
        id: nextId(),
        description: m[1].trim(),
        qty: m[2],
        unitPrice: m[3].replace(/,/g, ""),
      })
    }
    const tp = t.match(/^Tax Percent:\s*(.+)$/i)
    if (tp) out.taxPct = tp[1].replace(/%/g, "").trim()
    const sub = t.match(/^Subtotal:\s*(.+)$/i)
    if (sub) {
      /* reserved if needed */
    }
    const disc = t.match(/^Discount:\s*(.+)$/i)
    if (disc) out.discount = disc[1].replace(/[$,]/g, "").trim()
    const ship = t.match(/^Shipping:\s*(.+)$/i)
    if (ship) out.shipping = ship[1].replace(/[$,]/g, "").trim()
  }
  if (rows.length) out.lineItems = rows
  return out
}

/** Maps OCR text (+ optional ---INTELLIDOC_JSON--- block) into invoice form state. */
export function buildInvoiceFormFromOcr(rawText, category, seed = {}) {
  const text = (rawText || "").trim()
  const cat = (category || "").toLowerCase()

  const base = {
    vendorName: "",
    vendorPhone: "",
    vendorAddress: "",
    vendorEmail: "",
    billedName: "",
    billedContact: "",
    billedAddress: "",
    invoiceNumber: seed.invoiceNumber || "",
    invoiceDate: "",
    dueDate: "",
    currency: "USD",
    lineItems: defaultLineItems(),
    taxPct: "0",
    discount: "0",
    shipping: "0",
    paymentMethod: "Bank Transfer",
    notes: "",
  }

  if (!text) return base

  if (cat === "real-estate") {
    return { ...base, notes: text }
  }

  const fromJson = tryParseJsonBlock(text)
  if (fromJson && typeof fromJson === "object") {
    const items = Array.isArray(fromJson.lineItems) ? fromJson.lineItems : []
    const lineItems =
      items.length > 0
        ? items.map((row) => ({
            id: nextId(),
            description: String(row.description ?? row.desc ?? "").trim(),
            qty: String(row.quantity ?? row.qty ?? 1),
            unitPrice: String(row.unitPrice ?? row.unit_price ?? 0),
          }))
        : defaultLineItems()

    return {
      ...base,
      vendorName: String(fromJson.vendorName ?? "").trim() || base.vendorName,
      vendorPhone: String(fromJson.vendorPhone ?? "").trim(),
      vendorAddress: String(fromJson.vendorAddress ?? "").trim(),
      vendorEmail: String(fromJson.vendorEmail ?? "").trim(),
      billedName: String(fromJson.billedName ?? fromJson.shipToName ?? "").trim(),
      billedContact: String(fromJson.billedContact ?? "").trim(),
      billedAddress: String(fromJson.billedAddress ?? "").trim(),
      invoiceNumber: String(fromJson.invoiceNumber ?? "").trim() || base.invoiceNumber,
      invoiceDate: normalizeDateForInput(String(fromJson.invoiceDate ?? "")),
      dueDate: normalizeDateForInput(String(fromJson.dueDate ?? "")),
      currency: String(fromJson.currency ?? "USD").trim() || "USD",
      lineItems,
      taxPct: String(fromJson.taxPercent ?? fromJson.taxPct ?? 0),
      discount: String(fromJson.discount ?? 0),
      shipping: String(fromJson.shipping ?? 0),
      paymentMethod: String(fromJson.paymentMethod ?? "").trim() || base.paymentMethod,
      notes:
        String(fromJson.notes ?? "").trim() ||
        text.replace(new RegExp(`${JSON_MARKER}[\\s\\S]*$`), "").trim(),
    }
  }

  const labeled = { ...base }
  for (const key of Object.keys(LABELS)) {
    labeled[key] = lineValue(text, LABELS[key])
  }
  labeled.invoiceDate = normalizeDateForInput(labeled.invoiceDate)
  labeled.dueDate = normalizeDateForInput(labeled.dueDate)
  if (!labeled.invoiceNumber) labeled.invoiceNumber = base.invoiceNumber

  const inline = (re) => {
    const m = text.match(re)
    return m && m[1] ? m[1].trim() : ""
  }
  labeled.billedName =
    labeled.billedName ||
    inline(/ship\s*to\s*name\s*:\s*([^\n]+)/i) ||
    inline(/billed\s*to\s*name\s*:\s*([^\n]+)/i)
  labeled.vendorName = labeled.vendorName || inline(/vendor\s*name\s*:\s*([^\n]+)/i)

  const bodyWithoutJson = text.replace(new RegExp(`${JSON_MARKER}[\\s\\S]*$`), "").trim()
  labeled.notes = bodyWithoutJson || text

  const extra = parseTotalsAndLines(text)
  if (extra.lineItems) labeled.lineItems = extra.lineItems
  if (extra.taxPct) labeled.taxPct = extra.taxPct
  if (extra.discount) labeled.discount = extra.discount
  if (extra.shipping) labeled.shipping = extra.shipping

  return labeled
}

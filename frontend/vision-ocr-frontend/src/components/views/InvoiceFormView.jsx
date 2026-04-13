import { useMemo, useState } from "react"
import "./InvoiceFormView.css"

function nextId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function computeGrand(lineItems, taxPct, discount, shipping) {
  const sub = lineItems.reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0)
  const tax = sub * ((Number(taxPct) || 0) / 100)
  return sub + tax - (Number(discount) || 0) + (Number(shipping) || 0)
}

export function InvoiceFormView({
  form,
  onChangeForm,
  lastOcr,
  autoSync,
  onAutoSyncChange,
  onPreview,
  onBack,
  onClear,
  onSubmit,
}) {
  const [open, setOpen] = useState(() => new Set(["vendor", "billed", "details", "lines"]))

  const toggle = (key) => {
    setOpen((prev) => {
      const n = new Set(prev)
      if (n.has(key)) n.delete(key)
      else n.add(key)
      return n
    })
  }

  const grand = useMemo(
    () => computeGrand(form.lineItems, form.taxPct, form.discount, form.shipping),
    [form.lineItems, form.taxPct, form.discount, form.shipping]
  )

  const updateLine = (id, field, value) => {
    onChangeForm({
      ...form,
      lineItems: form.lineItems.map((r) => (r.id === id ? { ...r, [field]: value } : r)),
    })
  }

  const removeLine = (id) => {
    onChangeForm({
      ...form,
      lineItems: form.lineItems.filter((r) => r.id !== id),
    })
  }

  const addLine = () => {
    onChangeForm({
      ...form,
      lineItems: [
        ...form.lineItems,
        { id: nextId(), description: "", qty: 1, unitPrice: 0 },
      ],
    })
  }

  const Section = ({ id, title, children: ch }) => (
    <div className="ifv-section">
      <button
        type="button"
        className={`ifv-section-head ${open.has(id) ? "open" : ""}`}
        onClick={() => toggle(id)}
      >
        {title}
        <span className="ifv-chevron">›</span>
      </button>
      {open.has(id) && <div className="ifv-section-body">{ch}</div>}
    </div>
  )

  return (
    <div className="ifv-wrap">
      {lastOcr && (
        <div className="ifv-banner">
          <p>
            <strong>OCR extraction complete.</strong> Fields below are ready for review; extracted text is in
            Notes. Please verify values before submitting.
          </p>
          <div className="ifv-banner-actions">
            {lastOcr.seconds != null && (
              <span className="ifv-chip">{lastOcr.seconds.toFixed(1)}s OCR Time</span>
            )}
            <button
              type="button"
              className="id-btn-primary"
              style={{
                padding: "6px 12px",
                fontSize: 12,
                opacity: lastOcr?.invoiceId && lastOcr?.storedFile ? 1 : 0.45,
              }}
              disabled={!lastOcr?.invoiceId || !lastOcr?.storedFile}
              title={
                lastOcr?.invoiceId && lastOcr?.storedFile
                  ? "Open the uploaded file in a new tab"
                  : "Preview needs an instant OCR run with the file still on the server"
              }
              onClick={() => onPreview?.()}
            >
              Preview
            </button>
          </div>
        </div>
      )}

      <div className="ifv-card">
        <Section id="vendor" title="Vendor Information">
          <div className="ifv-grid2">
            <div className="ifv-field">
              <label className="ifv-label">Vendor Name</label>
              <input
                className="ifv-input"
                value={form.vendorName}
                onChange={(e) => onChangeForm({ ...form, vendorName: e.target.value })}
              />
            </div>
            <div className="ifv-field">
              <label className="ifv-label">Vendor Phone</label>
              <input
                className="ifv-input"
                value={form.vendorPhone}
                onChange={(e) => onChangeForm({ ...form, vendorPhone: e.target.value })}
              />
            </div>
            <div className="ifv-field full">
              <label className="ifv-label">Vendor Address</label>
              <textarea
                className="ifv-input"
                rows={2}
                value={form.vendorAddress}
                onChange={(e) => onChangeForm({ ...form, vendorAddress: e.target.value })}
              />
            </div>
            <div className="ifv-field full">
              <label className="ifv-label">Vendor Email</label>
              <input
                className="ifv-input"
                value={form.vendorEmail}
                onChange={(e) => onChangeForm({ ...form, vendorEmail: e.target.value })}
              />
            </div>
          </div>
        </Section>

        <Section id="billed" title="Billed To">
          <div className="ifv-grid2">
            <div className="ifv-field">
              <label className="ifv-label">Billed To Name</label>
              <input
                className="ifv-input"
                value={form.billedName}
                onChange={(e) => onChangeForm({ ...form, billedName: e.target.value })}
              />
            </div>
            <div className="ifv-field">
              <label className="ifv-label">Billed To Contact</label>
              <input
                className={`ifv-input ${!form.billedContact ? "warn" : ""}`}
                placeholder={!form.billedContact ? "Not found in document" : ""}
                value={form.billedContact}
                onChange={(e) => onChangeForm({ ...form, billedContact: e.target.value })}
              />
            </div>
            <div className="ifv-field full">
              <label className="ifv-label">Billed To Address</label>
              <textarea
                className="ifv-input"
                rows={2}
                value={form.billedAddress}
                onChange={(e) => onChangeForm({ ...form, billedAddress: e.target.value })}
              />
            </div>
          </div>
        </Section>

        <Section id="details" title="Invoice Details">
          <div className="ifv-grid2">
            <div className="ifv-field">
              <label className="ifv-label">Invoice Number</label>
              <input
                className="ifv-input"
                value={form.invoiceNumber}
                onChange={(e) => onChangeForm({ ...form, invoiceNumber: e.target.value })}
              />
            </div>
            <div className="ifv-field">
              <label className="ifv-label">Invoice Date</label>
              <input
                type="date"
                className="ifv-input"
                value={form.invoiceDate}
                onChange={(e) => onChangeForm({ ...form, invoiceDate: e.target.value })}
              />
            </div>
            <div className="ifv-field">
              <label className="ifv-label">Due Date</label>
              <input
                type="date"
                className="ifv-input"
                value={form.dueDate}
                onChange={(e) => onChangeForm({ ...form, dueDate: e.target.value })}
              />
            </div>
            <div className="ifv-field">
              <label className="ifv-label">Currency</label>
              <select
                className="ifv-input"
                value={form.currency}
                onChange={(e) => onChangeForm({ ...form, currency: e.target.value })}
              >
                <option value="USD">USD</option>
                <option value="EUR">EUR</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>
        </Section>

        <Section id="lines" title="Line Items">
          <table className="ifv-line-table">
            <thead>
              <tr>
                <th style={{ width: 36 }}>#</th>
                <th>Description</th>
                <th style={{ width: 80 }}>Qty</th>
                <th style={{ width: 100 }}>Unit Price</th>
                <th style={{ width: 100 }}>Total</th>
                <th style={{ width: 40 }} />
              </tr>
            </thead>
            <tbody>
              {form.lineItems.map((row, idx) => {
                const lineTotal = (Number(row.qty) || 0) * (Number(row.unitPrice) || 0)
                return (
                  <tr key={row.id}>
                    <td>{idx + 1}</td>
                    <td>
                      <input
                        value={row.description}
                        onChange={(e) => updateLine(row.id, "description", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        value={row.qty}
                        onChange={(e) => updateLine(row.id, "qty", e.target.value)}
                      />
                    </td>
                    <td>
                      <input
                        type="number"
                        min={0}
                        step="0.01"
                        value={row.unitPrice}
                        onChange={(e) => updateLine(row.id, "unitPrice", e.target.value)}
                      />
                    </td>
                    <td>${lineTotal.toFixed(2)}</td>
                    <td>
                      <button type="button" className="ifv-icon-btn" onClick={() => removeLine(row.id)} aria-label="Remove line">
                        🗑
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          <button type="button" className="ifv-add-row" onClick={addLine}>
            + Add Line Item
          </button>

          <div className="ifv-totals">
            <div>
              <label className="ifv-label">Payment Method</label>
              <select
                className="ifv-input"
                style={{ maxWidth: 280 }}
                value={form.paymentMethod}
                onChange={(e) => onChangeForm({ ...form, paymentMethod: e.target.value })}
              >
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Card">Card</option>
                <option value="Check">Check</option>
              </select>
              <label className="ifv-label" style={{ marginTop: 14 }}>
                Notes
              </label>
              <textarea
                className="ifv-input"
                rows={4}
                placeholder="Any additional notes from the invoice..."
                value={form.notes}
                onChange={(e) => onChangeForm({ ...form, notes: e.target.value })}
              />
            </div>
            <div className="ifv-totals-panel">
              <div className="ifv-total-row">
                <span>Subtotal</span>
                <span>
                  $
                  {form.lineItems
                    .reduce((s, r) => s + (Number(r.qty) || 0) * (Number(r.unitPrice) || 0), 0)
                    .toFixed(2)}
                </span>
              </div>
              <div className="ifv-total-row">
                <span>Tax (%)</span>
                <input
                  type="number"
                  style={{ width: 72, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--id-border)" }}
                  value={form.taxPct}
                  onChange={(e) => onChangeForm({ ...form, taxPct: e.target.value })}
                />
              </div>
              <div className="ifv-total-row">
                <span>Discount</span>
                <input
                  type="number"
                  style={{ width: 88, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--id-border)" }}
                  value={form.discount}
                  onChange={(e) => onChangeForm({ ...form, discount: e.target.value })}
                />
              </div>
              <div className="ifv-total-row">
                <span>Shipping</span>
                <input
                  type="number"
                  style={{ width: 88, padding: "4px 8px", borderRadius: 6, border: "1px solid var(--id-border)" }}
                  value={form.shipping}
                  onChange={(e) => onChangeForm({ ...form, shipping: e.target.value })}
                />
              </div>
              <div className="ifv-grand">
                <span>Grand Total</span>
                <span>${grand.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </Section>
      </div>

      <div className="ifv-footer">
        <button type="button" className="ifv-back" onClick={onBack}>
          ← Back to Upload
        </button>
        <div className="ifv-footer-right">
          <span className="ifv-label" style={{ marginRight: 4, marginBottom: 0, letterSpacing: "0.05em" }}>
            AUTO-SYNC TO SHEETS
          </span>
          <button
            type="button"
            className={`ifv-toggle ${autoSync ? "on" : ""}`}
            onClick={() => onAutoSyncChange(!autoSync)}
            aria-pressed={autoSync}
            aria-label="Toggle auto-sync"
          />
          <button type="button" className="ifv-btn-secondary" onClick={onClear}>
            Clear Form
          </button>
          <button type="button" className="id-btn-primary" onClick={onSubmit}>
            Submit Invoice
          </button>
        </div>
      </div>
    </div>
  )
}

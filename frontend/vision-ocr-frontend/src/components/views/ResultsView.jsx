import { useMemo, useState } from "react"
import "./ResultsView.css"

function ocrClass(s) {
  if (s == null) return ""
  if (s <= 20) return "res-ocr-fast"
  if (s <= 45) return "res-ocr-mid"
  return "res-ocr-slow"
}

function pillClass(status) {
  const x = (status || "").toLowerCase()
  if (x === "synced") return "res-pill synced"
  if (x === "failed") return "res-pill failed"
  return "res-pill extracted"
}

export function ResultsView({ rows, onPreviewRow, onEditRow, onDownloadRow, onDeleteRow }) {
  const [q, setQ] = useState("")
  const [cat, setCat] = useState("all")
  const [st, setSt] = useState("all")

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      const hay = `${r.invoiceNumber} ${r.vendor} ${r.fileName}`.toLowerCase()
      if (q && !hay.includes(q.toLowerCase())) return false
      if (cat !== "all" && (r.category || "").toLowerCase() !== cat.toLowerCase()) return false
      if (st !== "all" && (r.status || "").toLowerCase() !== st.toLowerCase()) return false
      return true
    })
  }, [rows, q, cat, st])

  const exportCsv = () => {
    const header = ["Invoice #", "Vendor", "File", "Processed", "OCR (s)", "Status"]
    const lines = [header.join(",")]
    for (const r of filtered) {
      lines.push(
        [r.invoiceNumber, r.vendor, r.fileName, r.processedAt, r.ocrSeconds, r.status]
          .map((c) => `"${String(c).replace(/"/g, '""')}"`)
          .join(",")
      )
    }
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" })
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "intellidoc-results.csv"
    a.click()
    URL.revokeObjectURL(a.href)
  }

  return (
    <>
      <div className="res-toolbar">
        <div className="res-search">
          <span aria-hidden>🔍</span>
          <input
            type="search"
            placeholder="Search invoices..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search invoices"
          />
        </div>
        <select className="res-select" value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
          <option value="all">All Categories</option>
          <option value="invoice">Invoice</option>
          <option value="real-estate">Real Estate</option>
          <option value="default">Custom</option>
        </select>
        <select className="res-select" value={st} onChange={(e) => setSt(e.target.value)} aria-label="Status">
          <option value="all">All Statuses</option>
          <option value="synced">Synced</option>
          <option value="extracted">Extracted</option>
          <option value="failed">Failed</option>
        </select>
        <button type="button" className="res-export" onClick={exportCsv}>
          Export All
        </button>
      </div>

      <div className="res-table-wrap">
        <table className="res-table">
          <thead>
            <tr>
              <th>INVOICE #</th>
              <th>VENDOR</th>
              <th>FILE NAME</th>
              <th>PROCESSED DATE</th>
              <th>OCR TIME</th>
              <th>STATUS</th>
              <th>ACTIONS</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ color: "var(--id-text-muted)" }}>
                  No rows match your filters.
                </td>
              </tr>
            ) : (
              filtered.map((r) => (
                <tr key={r.id}>
                  <td>{r.invoiceNumber}</td>
                  <td>{r.vendor}</td>
                  <td>{r.fileName}</td>
                  <td>{r.processedAt}</td>
                  <td className={ocrClass(r.ocrSeconds)}>{r.ocrSeconds?.toFixed(1)}s</td>
                  <td>
                    <span className={pillClass(r.status)}>{r.status}</span>
                  </td>
                  <td>
                    <div className="res-actions">
                      <button type="button" aria-label="View" onClick={() => onPreviewRow?.(r)}>
                        👁
                      </button>
                      <button type="button" aria-label="Download" onClick={() => onDownloadRow(r)}>
                        ⬇
                      </button>
                      <button type="button" aria-label="Edit" onClick={() => onEditRow?.(r)}>
                        📋
                      </button>
                      <button
                        type="button"
                        aria-label="Delete"
                        onClick={() => onDeleteRow?.(r)}
                      >
                        🗑
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </>
  )
}

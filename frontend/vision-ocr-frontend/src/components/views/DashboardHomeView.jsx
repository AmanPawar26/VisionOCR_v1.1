import "./DashboardHomeView.css"

function ocrClass(seconds) {
  if (seconds == null) return ""
  if (seconds <= 20) return "dh-ocr-fast"
  if (seconds <= 45) return "dh-ocr-mid"
  return "dh-ocr-slow"
}

function statusPill(status) {
  const s = (status || "").toLowerCase()
  if (s === "synced") return "dh-pill synced"
  if (s === "failed") return "dh-pill failed"
  return "dh-pill extracted"
}

export function DashboardHomeView({ kpis, recentInvoices, activity, onViewInvoice, onViewResults }) {
  return (
    <>
      <div className="dh-grid-kpi">
        <div className="dh-kpi">
          <div className="dh-kpi-icon blue" aria-hidden>
            📄
          </div>
          <p className="dh-kpi-value">{kpis.totalProcessed.toLocaleString()}</p>
          <p className="dh-kpi-label">Total Invoices Processed</p>
        </div>
        <div className="dh-kpi">
          <div className="dh-kpi-icon blue" aria-hidden>
            📈
          </div>
          <p className="dh-kpi-value">{kpis.thisWeek}</p>
          <p className="dh-kpi-label">Processed This Week</p>
        </div>
        <div className="dh-kpi">
          <div className="dh-kpi-icon green" aria-hidden>
            ▦
          </div>
          <p className="dh-kpi-value">{kpis.syncedSheets.toLocaleString()}</p>
          <p className="dh-kpi-label">Synced to Google Sheets</p>
        </div>
        <div className="dh-kpi">
          <div className="dh-kpi-icon red" aria-hidden>
            !
          </div>
          <p className="dh-kpi-value">
            {kpis.failed} / {kpis.pending}
          </p>
          <p className="dh-kpi-label">Failed / Pending</p>
        </div>
        <div className="dh-kpi">
          <div className="dh-kpi-icon blue" aria-hidden>
            ⏱
          </div>
          <p className="dh-kpi-value">{kpis.avgOcr == null ? "—" : `${kpis.avgOcr}s`}</p>
          <p className="dh-kpi-label">Avg. OCR Time</p>
          <p className="dh-kpi-sub">
            {kpis.avgSampleSize > 0
              ? `Across last ${kpis.avgSampleSize} invoice${kpis.avgSampleSize === 1 ? "" : "s"}`
              : "Run OCR to see timing"}
          </p>
        </div>
      </div>

      <div className="dh-mid">
        <div className="dh-card">
          <h3 className="dh-card-title">Recent Invoices</h3>
          <div className="dh-table-wrap">
            <table className="dh-table">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Vendor</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>OCR Time</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {recentInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ color: "var(--id-text-muted)", fontSize: 13 }}>
                      No invoices yet. Upload a document to get started.
                    </td>
                  </tr>
                ) : (
                  recentInvoices.map((row) => (
                    <tr key={row.id}>
                      <td>{row.invoiceNumber}</td>
                      <td>{row.vendor}</td>
                      <td>{row.date}</td>
                      <td>{row.amount}</td>
                      <td className={ocrClass(row.ocrSeconds)}>{row.ocrSeconds?.toFixed(1)}s</td>
                      <td>
                        <span className={statusPill(row.status)}>{row.status}</span>
                      </td>
                      <td>
                        <button type="button" className="dh-link" onClick={() => onViewInvoice(row)}>
                          View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="dh-card">
          <h3 className="dh-card-title">Recent Activity</h3>
          <div className="dh-activity">
            {activity.length === 0 ? (
              <p style={{ padding: "16px 18px", margin: 0, color: "var(--id-text-muted)", fontSize: 13 }}>
                Activity will appear here after you process files.
              </p>
            ) : (
              activity.map((a) => (
                <div key={a.id} className="dh-activity-item">
                  <span className={`dh-activity-dot ${a.tone}`} />
                  <div>
                    <p className="dh-activity-file">{a.file}</p>
                    <p className="dh-activity-msg">{a.message}</p>
                    <p className="dh-activity-time">{a.when}</p>
                  </div>
                </div>
              ))
            )}
          </div>
          {activity.length > 0 && (
            <div style={{ padding: "0 18px 14px" }}>
              <button type="button" className="dh-link" onClick={onViewResults}>
                View all results
              </button>
            </div>
          )}
        </div>
      </div>
    </>
  )
}

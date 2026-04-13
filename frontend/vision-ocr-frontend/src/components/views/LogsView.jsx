import { useMemo, useState } from "react"
import "./LogsView.css"

export function LogsView({ entries, onClear }) {
  const [day, setDay] = useState("all")
  const [status, setStatus] = useState("all")
  const [q, setQ] = useState("")

  const filtered = useMemo(() => {
    return entries.filter((e) => {
      if (status !== "all" && (e.statusTag || "").toLowerCase() !== status.toLowerCase()) return false
      if (q && !`${e.file} ${e.description}`.toLowerCase().includes(q.toLowerCase())) return false
      if (day !== "all" && !e.when.startsWith(day)) return false
      return true
    })
  }, [entries, day, status, q])

  const exportLogs = () => {
    const blob = new Blob(
      [JSON.stringify(filtered, null, 2)],
      { type: "application/json;charset=utf-8" }
    )
    const a = document.createElement("a")
    a.href = URL.createObjectURL(blob)
    a.download = "intellidoc-logs.json"
    a.click()
    URL.revokeObjectURL(a.href)
  }

  const tagClass = (t) => {
    const s = (t || "").toLowerCase()
    if (s === "success") return "logs-tag success"
    if (s === "failed") return "logs-tag failed"
    if (s === "processing") return "logs-tag processing"
    return "logs-tag"
  }

  return (
    <>
      <div className="logs-toolbar">
        <select className="res-select" value={day} onChange={(e) => setDay(e.target.value)}>
          <option value="all">All Days</option>
          <option value="2026">2026</option>
        </select>
        <select className="res-select" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="all">All Statuses</option>
          <option value="success">Success</option>
          <option value="failed">Failed</option>
          <option value="processing">Processing</option>
        </select>
        <div className="logs-search">
          <span aria-hidden>🔍</span>
          <input
            type="search"
            placeholder="Search logs..."
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="logs-actions">
          <button type="button" className="logs-btn" onClick={exportLogs}>
            Export Logs
          </button>
          <button type="button" className="logs-btn danger" onClick={onClear}>
            Clear Logs
          </button>
        </div>
      </div>

      <div className="logs-card">
        <h3 className="logs-title">Activity Logs</h3>
        {filtered.length === 0 ? (
          <p style={{ padding: "20px 18px", margin: 0, color: "var(--id-text-muted)" }}>No log entries.</p>
        ) : (
          filtered.map((e) => (
            <div key={e.id} className="logs-row">
              <div>
                <p className="logs-time">{e.when}</p>
                <p className="logs-file">{e.file}</p>
                <div className="logs-tags">
                  <span className="logs-tag">{e.typeTag}</span>
                  <span className={tagClass(e.statusTag)}>{e.statusTag}</span>
                </div>
                <p className="logs-desc">{e.description}</p>
              </div>
              <div className="logs-meta">
                <span>🕐 {e.duration}</span>
                <div className="logs-chevron">›</div>
              </div>
            </div>
          ))
        )}
      </div>
    </>
  )
}

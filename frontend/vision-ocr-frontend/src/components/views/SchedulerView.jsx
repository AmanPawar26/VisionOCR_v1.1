import { useState } from "react"
import "./SchedulerView.css"
import "./UploadInvoiceView.css"

const TABS = [
  { id: "invoice", label: "Invoice", category: "invoice" },
  { id: "real-estate", label: "Real Estate", category: "real-estate" },
  { id: "custom", label: "Custom", category: "default" },
]

const FREQUENCIES = [
  { id: "minute", label: "Every Minute" },
  { id: "hour", label: "Every Hour" },
  { id: "6h", label: "Every 6 Hours" },
  { id: "daily", label: "Daily" },
  { id: "cron", label: "Custom Cron" },
]

export function SchedulerView({
  schedules,
  onSaveSchedule,
  onTogglePause,
  onDeleteSchedule,
  customPrompt,
  onCustomPromptChange,
}) {
  const [tab, setTab] = useState("invoice")
  const [frequency, setFrequency] = useState("minute")
  const [autoSync, setAutoSync] = useState(true)

  const activeTab = TABS.find((t) => t.id === tab) ?? TABS[0]

  const handleSave = () => {
    onSaveSchedule({
      category: activeTab.category,
      frequency,
      autoSync,
      name:
        activeTab.id === "invoice"
          ? "Invoice Processing"
          : activeTab.id === "real-estate"
            ? "Real Estate Documents"
            : "Custom Processing",
    })
  }

  return (
    <>
      <div className="sch-card">
        <h3 className="uiv-card-title" style={{ marginTop: 0 }}>
          Create New Schedule
        </h3>
        <div className="sch-tabs">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`sch-tab ${tab === t.id ? "active" : ""}`}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "custom" && (
          <>
            <label className="sch-label" htmlFor="sch-custom-prompt">
              CUSTOM OCR PROMPT
            </label>
            <textarea
              id="sch-custom-prompt"
              value={customPrompt}
              onChange={(e) => onCustomPromptChange(e.target.value)}
              rows={5}
              placeholder="Enter your custom OCR extraction prompt..."
              style={{
                width: "100%",
                padding: "10px 12px",
                border: "1px solid var(--id-border)",
                borderRadius: 8,
                resize: "vertical",
                marginBottom: 8,
              }}
            />
            <p style={{ margin: "0 0 18px", fontSize: 12, color: "var(--id-text-subtle)" }}>
              The backend schedule uses category folders; use Upload → Custom Prompt OCR for prompt-driven runs.
            </p>
          </>
        )}

        <label className="sch-label">SCHEDULE FREQUENCY</label>
        <div className="sch-radio-list" role="radiogroup" aria-label="Schedule frequency">
          {FREQUENCIES.map((f) => (
            <label key={f.id} className="sch-radio-row">
              <input
                type="radio"
                name="freq"
                checked={frequency === f.id}
                onChange={() => setFrequency(f.id)}
              />
              {f.label.toUpperCase()}
            </label>
          ))}
        </div>

        <div className="uiv-toggle-row">
          <span className="uiv-toggle-label">AUTO-SYNC TO GOOGLE SHEETS</span>
          <button
            type="button"
            className={`uiv-toggle ${autoSync ? "on" : ""}`}
            onClick={() => setAutoSync(!autoSync)}
            aria-pressed={autoSync}
          />
        </div>

        <div className="sch-footer">
          <button type="button" className="id-btn-primary" onClick={handleSave}>
            Save Schedule
          </button>
        </div>
      </div>

      <div className="uiv-card" style={{ padding: 0, overflow: "hidden" }}>
        <h3 className="uiv-card-title" style={{ padding: "16px 22px", margin: 0, borderBottom: "1px solid var(--id-border)" }}>
          Active Schedules
        </h3>
        <div className="sch-table-wrap">
          <table className="sch-table">
            <thead>
              <tr>
                <th>SCHEDULE NAME</th>
                <th>FREQUENCY</th>
                <th>LAST RUN</th>
                <th>NEXT RUN</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {schedules.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ color: "var(--id-text-muted)" }}>
                    No schedules yet. Save a schedule after uploading a file on the Upload page.
                  </td>
                </tr>
              ) : (
                schedules.map((s) => (
                  <tr key={s.id}>
                    <td>{s.name}</td>
                    <td>{s.frequencyLabel}</td>
                    <td>{s.lastRun}</td>
                    <td>{s.nextRun}</td>
                    <td>
                      <span className={s.paused ? "sch-status-paused" : "sch-status-active"}>
                        {s.paused ? "Paused" : "Active"}
                      </span>
                    </td>
                    <td className="sch-actions">
                      <button type="button" aria-label="Edit">
                        ✎
                      </button>
                      <button type="button" aria-label="Pause or resume" onClick={() => onTogglePause(s.id)}>
                        {s.paused ? "▶" : "❚❚"}
                      </button>
                      <button type="button" aria-label="Delete" onClick={() => onDeleteSchedule(s.id)}>
                        🗑
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </>
  )
}

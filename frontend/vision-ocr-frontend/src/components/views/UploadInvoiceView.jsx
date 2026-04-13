import { FileUploadSection } from "../FileUpload/FileUpload"
import "./UploadInvoiceView.css"

const CATEGORY_OPTIONS = [
  { value: "invoice", label: "Invoice" },
  { value: "real-estate", label: "Real Estate" },
  { value: "default", label: "Custom" },
]

export function UploadInvoiceView({
  uploadedFile,
  onFileSelect,
  category,
  onCategoryChange,
  autoSync,
  onAutoSyncChange,
  isProcessing,
  onExtract,
  onCustomOcr,
  customPrompt,
  onCustomPromptChange,
}) {
  return (
    <div className="uiv-row">
      <div className="uiv-card">
        <h3 className="uiv-card-title">Upload Document</h3>
        <FileUploadSection onFileSelect={onFileSelect} />
        {uploadedFile && (
          <p className="uiv-hint">
            Selected: <strong>{uploadedFile.name}</strong>
          </p>
        )}
      </div>

      <div className="uiv-card">
        <h3 className="uiv-card-title">Processing Options</h3>
        <label className="uiv-field-label" htmlFor="category-select">
          CATEGORY
        </label>
        <select
          id="category-select"
          className="uiv-select"
          value={category}
          onChange={(e) => onCategoryChange(e.target.value)}
        >
          {CATEGORY_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        {category === "default" && (
          <>
            <label className="uiv-field-label" htmlFor="custom-prompt-upload" style={{ marginTop: 16 }}>
              CUSTOM OCR PROMPT
            </label>
            <textarea
              id="custom-prompt-upload"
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
                marginTop: 4,
              }}
            />
            <p style={{ margin: "6px 0 0", fontSize: 12, color: "var(--id-text-subtle)" }}>
              Custom category uses your prompt with the Custom Prompt OCR action.
            </p>
          </>
        )}

        <div className="uiv-toggle-row">
          <span className="uiv-toggle-label">AUTO-SYNC TO GOOGLE SHEETS</span>
          <button
            type="button"
            className={`uiv-toggle ${autoSync ? "on" : ""}`}
            onClick={() => onAutoSyncChange(!autoSync)}
            aria-pressed={autoSync}
            aria-label="Toggle auto-sync to Google Sheets"
          />
        </div>

        <div className="uiv-actions">
          <button type="button" className="id-btn-primary" disabled={isProcessing} onClick={onExtract}>
            {isProcessing ? "Extracting…" : "Run OCR & open invoice form"}
          </button>
          {category === "default" && (
            <button
              type="button"
              className="uiv-btn-outline"
              disabled={isProcessing}
              onClick={onCustomOcr}
            >
              Custom Prompt OCR
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

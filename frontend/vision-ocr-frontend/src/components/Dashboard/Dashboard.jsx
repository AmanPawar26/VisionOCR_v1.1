import { useCallback, useEffect, useMemo, useState } from "react"
import { AppShell } from "../layout/AppShell.jsx"
import { DashboardHomeView } from "../views/DashboardHomeView.jsx"
import { UploadInvoiceView } from "../views/UploadInvoiceView.jsx"
import { InvoiceFormView } from "../views/InvoiceFormView.jsx"
import { SchedulerView } from "../views/SchedulerView.jsx"
import { ResultsView } from "../views/ResultsView.jsx"
import { LogsView } from "../views/LogsView.jsx"
import {
  deleteInvoice,
  fetchInvoice,
  fetchInvoices,
  getInvoiceFileUrl,
  patchInvoice,
  processCustomPromptOCR,
  processInstantOCR,
  scheduleFileForOCR,
} from "../../services/api"
import { buildInvoiceFormFromOcr } from "../../utils/parseInvoiceFromOcr.js"

const AUTO_SYNC_KEY = "intellidoc_auto_sync"

function nextId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

function formatStamp(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0")
  let h = d.getHours()
  const ampm = h >= 12 ? "PM" : "AM"
  h = h % 12
  if (h === 0) h = 12
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${h}:${pad(d.getMinutes())} ${ampm}`
}

function shortWhen(d = new Date()) {
  return formatStamp(d)
}

function readAutoSync() {
  try {
    const v = localStorage.getItem(AUTO_SYNC_KEY)
    if (v === null) return true
    return v === "true"
  } catch {
    return true
  }
}

function emptyInvoiceForm() {
  return {
    vendorName: "",
    vendorPhone: "",
    vendorAddress: "",
    vendorEmail: "",
    billedName: "",
    billedContact: "",
    billedAddress: "",
    invoiceNumber: `INV-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
    invoiceDate: "",
    dueDate: "",
    currency: "USD",
    lineItems: [
      { id: nextId(), description: "", qty: "1", unitPrice: "0" },
      { id: nextId(), description: "", qty: "1", unitPrice: "0" },
    ],
    taxPct: "0",
    discount: "0",
    shipping: "0",
    paymentMethod: "Bank Transfer",
    notes: "",
  }
}

function mapApiInvoiceToResultRow(inv) {
  const d = new Date(inv.createdAt)
  return {
    id: String(inv.id),
    invoiceId: inv.id,
    invoiceNumber: inv.invoiceNumber || "—",
    vendor: inv.vendorName || "—",
    fileName: inv.fileOriginalName || "—",
    processedAt: Number.isNaN(d.getTime()) ? String(inv.createdAt || "") : formatStamp(d),
    ocrSeconds: inv.ocrSeconds,
    status: inv.status || "Extracted",
    category: inv.category || "",
    fullText: inv.fullText || "",
    csvRow: inv.csvRow,
    storedFile: inv.storedFile,
    mimeType: inv.mimeType,
    source: inv.source,
  }
}

function hydrateFormFromInvoice(inv) {
  if (inv.invoiceFormJson) {
    try {
      const parsed = JSON.parse(inv.invoiceFormJson)
      if (parsed && typeof parsed === "object" && Array.isArray(parsed.lineItems)) return parsed
    } catch {
      /* fall through */
    }
  }
  return buildInvoiceFormFromOcr(inv.fullText || "", inv.category || "invoice", {
    invoiceNumber: inv.invoiceNumber || "",
  })
}

export function OcrDashboard() {
  const [activeView, setActiveView] = useState("dashboard")
  const [uploadedFile, setUploadedFile] = useState(null)
  const [category, setCategory] = useState("invoice")
  const [customPrompt, setCustomPrompt] = useState("")
  const [autoSync, setAutoSync] = useState(readAutoSync)
  const [isProcessing, setIsProcessing] = useState(false)
  const [lastOcr, setLastOcr] = useState(null)
  const [invoiceForm, setInvoiceForm] = useState(() => emptyInvoiceForm())
  const [resultRows, setResultRows] = useState([])
  const [logs, setLogs] = useState([])
  const [schedules, setSchedules] = useState([])

  const loadHistory = useCallback(async () => {
    const res = await fetchInvoices(300, "")
    if (res.success && Array.isArray(res.invoices)) {
      setResultRows(res.invoices.map(mapApiInvoiceToResultRow))
    }
  }, [])

  useEffect(() => {
    loadHistory().catch((e) => console.error(e))
  }, [loadHistory])

  useEffect(() => {
    try {
      localStorage.setItem(AUTO_SYNC_KEY, String(autoSync))
    } catch {
      /* ignore */
    }
  }, [autoSync])

  const recentInvoices = useMemo(
    () =>
      resultRows.slice(0, 20).map((r) => ({
        id: r.id,
        invoiceNumber: r.invoiceNumber,
        vendor: r.vendor,
        date: (r.processedAt || "").split(" ")[0],
        amount: "—",
        ocrSeconds: r.ocrSeconds,
        status: r.status,
      })),
    [resultRows]
  )

  const activity = useMemo(
    () =>
      resultRows.slice(0, 12).map((r) => ({
        id: `a-${r.id}`,
        file: r.fileName,
        message: `${r.status} · ${r.source || "ocr"}`,
        when: r.processedAt,
        tone: (r.status || "").toLowerCase() === "failed" ? "red" : "green",
      })),
    [resultRows]
  )

  const kpis = useMemo(() => {
    const rows = resultRows
    const n = rows.length
    const syncedSheets = rows.filter((r) => (r.status || "").toLowerCase() === "synced").length
    const failed = rows.filter((r) => (r.status || "").toLowerCase() === "failed").length
    const pending = rows.filter((r) => (r.status || "").toLowerCase() === "pending").length

    const weekAgo = new Date()
    weekAgo.setDate(weekAgo.getDate() - 7)
    weekAgo.setHours(0, 0, 0, 0)
    const thisWeek = rows.filter((r) => {
      const head = (r.processedAt || "").split(" ")[0]
      const d = new Date(`${head}T12:00:00`)
      return !Number.isNaN(d.getTime()) && d >= weekAgo
    }).length

    const lastOcrTimes = rows.map((r) => r.ocrSeconds).filter((x) => typeof x === "number")
    const avgOcr =
      lastOcrTimes.length > 0
        ? (lastOcrTimes.reduce((a, b) => a + b, 0) / lastOcrTimes.length).toFixed(1)
        : null

    return {
      totalProcessed: n,
      thisWeek,
      syncedSheets,
      failed,
      pending,
      avgOcr,
      avgSampleSize: Math.min(50, lastOcrTimes.length),
    }
  }, [resultRows])

  const pushLog = useCallback((entry) => {
    setLogs((prev) => [{ id: nextId(), ...entry }, ...prev])
  }, [])

  const goUpload = useCallback(() => {
    setActiveView("upload")
  }, [])

  const openDocumentPreview = useCallback((invoiceId) => {
    const url = getInvoiceFileUrl(invoiceId)
    if (!url) {
      alert("No invoice id for preview.")
      return
    }
    window.open(url, "_blank", "noopener,noreferrer")
  }, [])

  const handleExtract = async () => {
    if (!uploadedFile) {
      alert("Please upload a file")
      return
    }

    setIsProcessing(true)
    const t0 = performance.now()
    try {
      const result = await processInstantOCR({
        file: uploadedFile,
        prompt: "",
        category,
        syncToGoogleSheets: autoSync,
      })
      const clientSeconds = (performance.now() - t0) / 1000

      if (!result.success) {
        alert("Processing failed: " + (result.error || "Unknown error"))
        pushLog({
          when: shortWhen(),
          file: uploadedFile.name,
          typeTag: "Manual",
          statusTag: "Failed",
          description: result.error || "OCR extraction failed",
          duration: `${clientSeconds.toFixed(1)}s`,
        })
        setIsProcessing(false)
        return
      }

      const fullText = result.text ?? ""
      const sheetSynced = result.sheetSynced !== false
      const mergedForm = buildInvoiceFormFromOcr(fullText, category, {
        invoiceNumber: invoiceForm.invoiceNumber,
      })
      setInvoiceForm(mergedForm)
      const seconds = typeof result.ocrSeconds === "number" ? result.ocrSeconds : clientSeconds
      setLastOcr({
        invoiceId: result.invoiceId,
        fullText,
        preview: result.preview,
        csvRow: result.csv,
        seconds,
        filename: uploadedFile.name,
        category,
        storedFile: result.storedFile,
        mimeType: result.mimeType,
        originalName: result.originalName,
      })

      await loadHistory()

      pushLog({
        when: shortWhen(),
        file: uploadedFile.name,
        typeTag: "Manual",
        statusTag: "Success",
        description: sheetSynced
          ? "Fields populated from OCR · synced to Google Sheets"
          : "Fields populated from OCR · Google Sheets sync skipped (toggle off)",
        duration: `${seconds.toFixed(1)}s`,
      })

      setActiveView("invoice")
    } catch (e) {
      console.error(e)
      alert("Error communicating with backend")
    }
    setIsProcessing(false)
  }

  const handleCustomOcr = async () => {
    if (!uploadedFile) {
      alert("Please upload a file first")
      return
    }
    if (!customPrompt.trim()) {
      alert("Please enter a custom prompt")
      return
    }

    setIsProcessing(true)
    const t0 = performance.now()
    try {
      const result = await processCustomPromptOCR({
        file: uploadedFile,
        prompt: customPrompt,
        category: "default",
        syncToGoogleSheets: autoSync,
      })
      const clientSeconds = (performance.now() - t0) / 1000

      if (!result.success) {
        alert("Custom OCR failed: " + (result.error || "Unknown"))
        pushLog({
          when: shortWhen(),
          file: uploadedFile.name,
          typeTag: "Manual",
          statusTag: "Failed",
          description: result.error || "Custom OCR failed",
          duration: `${clientSeconds.toFixed(1)}s`,
        })
        setIsProcessing(false)
        return
      }

      const fullText = result.results?.fullText ?? ""
      const sheetSynced = result.sheetSynced !== false
      const mergedForm = buildInvoiceFormFromOcr(fullText, "default", {
        invoiceNumber: invoiceForm.invoiceNumber,
      })
      setInvoiceForm(mergedForm)
      const seconds = typeof result.ocrSeconds === "number" ? result.ocrSeconds : clientSeconds
      setLastOcr({
        invoiceId: result.invoiceId,
        fullText,
        preview: result.results?.preview,
        csvRow: result.results?.csvRow,
        seconds,
        filename: uploadedFile.name,
        category: "default",
        storedFile: undefined,
        mimeType: undefined,
      })

      await loadHistory()

      pushLog({
        when: shortWhen(),
        file: uploadedFile.name,
        typeTag: "Manual",
        statusTag: "Success",
        description: sheetSynced
          ? "Custom prompt OCR complete · synced to Google Sheets"
          : "Custom prompt OCR complete · Sheets sync skipped (toggle off)",
        duration: `${seconds.toFixed(1)}s`,
      })
      setActiveView("invoice")
    } catch (err) {
      console.error(err)
      alert("Error processing custom OCR")
    }
    setIsProcessing(false)
  }

  const freqLabel = (id) => {
    const m = {
      minute: "Every Minute",
      hour: "Every Hour",
      "6h": "Every 6 Hours",
      daily: "Daily",
      cron: "Custom Cron",
    }
    return m[id] || id
  }

  const handleSaveSchedule = async ({ category: cat, frequency, name, autoSync: scheduleSync }) => {
    if (!uploadedFile) {
      alert("Upload a document on the Upload Invoice page first, then save the schedule.")
      setActiveView("upload")
      return
    }

    const res = await scheduleFileForOCR({
      file: uploadedFile,
      category: cat,
      syncToGoogleSheets: scheduleSync !== false,
    })

    if (!res.success) {
      alert("Error: " + (res.error || "Schedule failed"))
      return
    }

    const now = new Date()
    const next = new Date(now.getTime() + 60 * 1000)
    setSchedules((prev) => [
      {
        id: nextId(),
        name,
        frequencyLabel: freqLabel(frequency),
        lastRun: formatStamp(now),
        nextRun: formatStamp(next),
        paused: false,
      },
      ...prev,
    ])
    pushLog({
      when: shortWhen(),
      file: uploadedFile.name,
      typeTag: "Scheduled",
      statusTag: "Success",
      description: `Saved schedule (${name})`,
      duration: "—",
    })
    alert("Schedule saved. The backend cron runs every minute when files are present.")
  }

  const toggleSchedulePause = (id) => {
    setSchedules((prev) => prev.map((s) => (s.id === id ? { ...s, paused: !s.paused } : s)))
  }

  const deleteSchedule = (id) => {
    setSchedules((prev) => prev.filter((s) => s.id !== id))
  }

  const downloadRow = async (r) => {
    let text = r.fullText
    if (!text && r.invoiceId) {
      const res = await fetchInvoice(r.invoiceId)
      if (res.success && res.invoice) text = res.invoice.fullText
    }
    if (!text) return
    const a = document.createElement("a")
    a.href = `data:text/plain;charset=utf-8,${encodeURIComponent(text)}`
    a.download = (r.fileName || "extracted").replace(/\.[^.]+$/, "") + "-extracted.txt"
    a.click()
  }

  const previewResultRow = (r) => {
    if (r.invoiceId && r.storedFile) openDocumentPreview(r.invoiceId)
    else alert("No preview file for this row (e.g. custom OCR or scheduler). Use Edit to open the form.")
  }

  const openResultRowForEdit = async (r) => {
    setActiveView("invoice")
    let inv = r
    if (r.invoiceId) {
      const res = await fetchInvoice(r.invoiceId)
      if (res.success && res.invoice) inv = res.invoice
    }
    const merged = hydrateFormFromInvoice(inv)
    setInvoiceForm(merged)
    setLastOcr({
      invoiceId: inv.id,
      fullText: inv.fullText || "",
      preview: (inv.fullText || "").slice(0, 400),
      csvRow: inv.csvRow,
      seconds: inv.ocrSeconds,
      filename: inv.fileOriginalName,
      category: inv.category,
      storedFile: inv.storedFile,
      mimeType: inv.mimeType,
    })
  }

  const handleDeleteInvoice = async (r) => {
    if (!r.invoiceId) return
    if (!window.confirm(`Delete this invoice from history (#${r.invoiceNumber})?`)) return
    const res = await deleteInvoice(r.invoiceId)
    if (!res.success) {
      alert(res.error || "Delete failed")
      return
    }
    if (lastOcr?.invoiceId === r.invoiceId) {
      setLastOcr(null)
      setInvoiceForm(emptyInvoiceForm())
    }
    await loadHistory()
  }

  const viewContent = () => {
    switch (activeView) {
      case "dashboard":
        return (
          <DashboardHomeView
            kpis={kpis}
            recentInvoices={recentInvoices}
            activity={activity}
            onViewInvoice={() => setActiveView("invoice")}
            onViewResults={() => setActiveView("results")}
          />
        )
      case "upload":
        return (
          <UploadInvoiceView
            uploadedFile={uploadedFile}
            onFileSelect={setUploadedFile}
            category={category}
            onCategoryChange={setCategory}
            autoSync={autoSync}
            onAutoSyncChange={setAutoSync}
            isProcessing={isProcessing}
            onExtract={handleExtract}
            onCustomOcr={handleCustomOcr}
            customPrompt={customPrompt}
            onCustomPromptChange={setCustomPrompt}
          />
        )
      case "invoice":
        return (
          <InvoiceFormView
            form={invoiceForm}
            onChangeForm={setInvoiceForm}
            lastOcr={lastOcr}
            autoSync={autoSync}
            onAutoSyncChange={setAutoSync}
            onPreview={() => openDocumentPreview(lastOcr?.invoiceId)}
            onBack={() => setActiveView("upload")}
            onClear={() => {
              setInvoiceForm(emptyInvoiceForm())
              setLastOcr(null)
            }}
            onSubmit={async () => {
              if (!lastOcr?.invoiceId) {
                alert("Submit is available after an OCR run that was saved to history.")
                return
              }
              try {
                const res = await patchInvoice(lastOcr.invoiceId, {
                  invoiceNumber: invoiceForm.invoiceNumber,
                  vendorName: invoiceForm.vendorName,
                  invoiceFormJson: JSON.stringify(invoiceForm),
                })
                if (!res.success) {
                  alert(res.error || "Save failed")
                  return
                }
                await loadHistory()
                pushLog({
                  when: shortWhen(),
                  file: lastOcr?.filename || "invoice",
                  typeTag: "Manual",
                  statusTag: "Success",
                  description: "Invoice form saved to database",
                  duration: "—",
                })
              } catch (e) {
                console.error(e)
                alert("Could not save invoice")
              }
            }}
          />
        )
      case "scheduler":
        return (
          <SchedulerView
            schedules={schedules}
            onSaveSchedule={handleSaveSchedule}
            onTogglePause={toggleSchedulePause}
            onDeleteSchedule={deleteSchedule}
            customPrompt={customPrompt}
            onCustomPromptChange={setCustomPrompt}
          />
        )
      case "results":
        return (
          <ResultsView
            rows={resultRows}
            onPreviewRow={previewResultRow}
            onEditRow={openResultRowForEdit}
            onDownloadRow={downloadRow}
            onDeleteRow={handleDeleteInvoice}
          />
        )
      case "logs":
        return <LogsView entries={logs} onClear={() => setLogs([])} />
      default:
        return null
    }
  }

  return (
    <AppShell
      activeView={activeView}
      onNavigate={setActiveView}
      onUploadNew={goUpload}
      statusText={autoSync ? "Sheets Connected" : "Connected"}
    >
      {viewContent()}
    </AppShell>
  )
}

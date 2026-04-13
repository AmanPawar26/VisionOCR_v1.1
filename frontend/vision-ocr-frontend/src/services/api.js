/**
 * In dev, default is "" so requests go to the Vite dev server and are proxied to the API
 * (see vite.config.js → server.proxy).
 * Set VITE_API_ORIGIN (e.g. http://localhost:3000) if you open the built app without the proxy.
 */
export const API_ORIGIN =
  import.meta.env.VITE_API_ORIGIN ??
  (import.meta.env.DEV ? "" : "http://localhost:3000")

function apiUrl(path) {
  const p = path.startsWith("/") ? path : `/${path}`
  return `${API_ORIGIN}${p}`
}

/** Serve original upload for an invoice row (instant OCR only, while file still on disk). */
export function getInvoiceFileUrl(invoiceId) {
  if (invoiceId == null || invoiceId === "") return ""
  return apiUrl(`/api/invoices/${invoiceId}/file`)
}

export async function fetchInvoices(limit = 200, q = "") {
  const qs = new URLSearchParams()
  qs.set("limit", String(limit))
  if (q) qs.set("q", q)
  const response = await fetch(apiUrl(`/api/invoices?${qs}`))
  return response.json()
}

export async function fetchInvoice(id) {
  const response = await fetch(apiUrl(`/api/invoices/${id}`))
  return response.json()
}

export async function patchInvoice(id, body) {
  const response = await fetch(apiUrl(`/api/invoices/${id}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  return response.json()
}

export async function deleteInvoice(id) {
  const response = await fetch(apiUrl(`/api/invoices/${id}`), { method: "DELETE" })
  return response.json()
}

export async function processInstantOCR({ file, prompt, category, syncToGoogleSheets = true }) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("category", category)
  formData.append("prompt", prompt)
  formData.append("syncToGoogleSheets", syncToGoogleSheets ? "true" : "false")

  const response = await fetch(apiUrl("/api/upload-process/instant"), {
    method: "POST",
    body: formData,
  })

  return response.json()
}

// ⏳ Upload + schedule for automatic OCR
export async function scheduleFileForOCR({ file, category, syncToGoogleSheets = true }) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("category", category)
  formData.append("syncToGoogleSheets", syncToGoogleSheets ? "true" : "false")

  const response = await fetch(apiUrl("/api/cron/schedule"), {
    method: "POST",
    body: formData,
  })

  return response.json()
}

// ⭐ Custom Prompt OCR
export async function processCustomPromptOCR({ file, prompt, category, syncToGoogleSheets = true }) {
  const formData = new FormData()
  formData.append("file", file)
  formData.append("prompt", prompt)
  formData.append("category", category)
  formData.append("syncToGoogleSheets", syncToGoogleSheets ? "true" : "false")

  const response = await fetch(apiUrl("/api/custom/prompt"), {
    method: "POST",
    body: formData,
  })

  return response.json()
}

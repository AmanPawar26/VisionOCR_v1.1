import { useState } from "react"
import "../FileUpload/FileUpload.css"

const MAX_BYTES = 20 * 1024 * 1024

export function FileUploadSection({ onFileSelect }) {
  const [isDragActive, setIsDragActive] = useState(false)

  const pickFile = (file) => {
    if (file.size > MAX_BYTES) {
      alert("File is larger than 20MB. Please choose a smaller file.")
      return
    }
    onFileSelect(file)
  }

  const handleDrag = (e) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") {
      setIsDragActive(true)
    } else if (e.type === "dragleave") {
      setIsDragActive(false)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragActive(false)

    const files = e.dataTransfer.files
    if (files && files[0]) {
      pickFile(files[0])
    }
  }

  const handleFileInput = (e) => {
    if (e.target.files && e.target.files[0]) {
      pickFile(e.target.files[0])
    }
  }

  return (
    <div
      onDragEnter={handleDrag}
      onDragLeave={handleDrag}
      onDragOver={handleDrag}
      onDrop={handleDrop}
      className={`file-upload-area ${isDragActive ? "drag-active" : ""}`}
    >
      <input type="file" onChange={handleFileInput} id="file-upload" accept="image/*,.pdf" />
      <label htmlFor="file-upload">
        <span className="file-upload-icon" aria-hidden>
          ☁
        </span>
        <p>Drop invoice image or PDF here</p>
        <p className="file-upload-hint">Or click to browse</p>
        <p className="file-upload-sub">Supports JPG, PNG, PDF · Max 20MB</p>
      </label>
    </div>
  )
}

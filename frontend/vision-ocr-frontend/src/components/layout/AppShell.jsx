import "./AppShell.css"
import {
  IconBell,
  IconCalendar,
  IconDashboard,
  IconFileText,
  IconLogo,
  IconScroll,
  IconSettings,
  IconTable,
  IconUpload,
} from "../icons/Icons.jsx"

const NAV = [
  { id: "dashboard", label: "Dashboard", Icon: IconDashboard },
  { id: "upload", label: "Upload Invoice", Icon: IconUpload },
  { id: "invoice", label: "Invoice Form", Icon: IconFileText },
  { id: "scheduler", label: "Scheduler", Icon: IconCalendar },
  { id: "results", label: "Results", Icon: IconTable },
  { id: "logs", label: "Logs", Icon: IconScroll },
]

const PAGE_TITLES = {
  dashboard: "Dashboard",
  upload: "Upload Invoice",
  invoice: "Invoice Form",
  scheduler: "Scheduler",
  results: "Results",
  logs: "Logs",
}

export function AppShell({
  activeView,
  onNavigate,
  onUploadNew,
  children,
  statusText = "Connected",
}) {
  return (
    <div className="id-app">
      <aside className="id-sidebar">
        <div className="id-sidebar-brand">
          <IconLogo aria-hidden />
          <h1>IntelliDoc</h1>
        </div>
        <ul className="id-nav">
          {NAV.map(({ id, label, Icon }) => (
            <li key={id}>
              <button
                type="button"
                className={activeView === id ? "active" : ""}
                onClick={() => onNavigate(id)}
              >
                <Icon aria-hidden />
                <span>{label}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="id-sidebar-footer">
          <button type="button" className="id-settings-btn" aria-label="Settings">
            <IconSettings />
          </button>
          <div className="id-status">
            <span className="id-status-dot" aria-hidden />
            <span>{statusText}</span>
          </div>
        </div>
      </aside>

      <div className="id-main">
        <header className="id-header">
          <h2 className="id-header-title">{PAGE_TITLES[activeView] ?? "IntelliDoc"}</h2>
          <div className="id-header-actions">
            <button type="button" className="id-btn-primary" onClick={onUploadNew}>
              <IconUpload width={18} height={18} />
              Upload New Invoice
            </button>
            <button type="button" className="id-icon-btn id-bell-dot" aria-label="Notifications">
              <IconBell />
            </button>
          </div>
        </header>
        <div className="id-page">{children}</div>
      </div>
    </div>
  )
}

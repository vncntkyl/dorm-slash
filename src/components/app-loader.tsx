import { createPortal } from "react-dom"

export default function AppLoader({
  message = "Loading your space...",
}: {
  message?: string
}) {
  // Render outside animated layouts so transforms cannot constrain the splash.
  return createPortal(
    <div
      className="app-loader"
      role="status"
      aria-live="polite"
      aria-label={message}
    >
      <div className="app-loader-content">
        <div className="app-loader-logo" aria-hidden="true">
         <img src="/dormsplit-icon-white.svg" className="p-4"/>
        </div>
        <p className="app-loader-name">DormSplit</p>
        <div className="app-loader-spinner" aria-hidden="true" />
        <span className="sr-only">{message}</span>
      </div>
    </div>,
    document.body
  )
}

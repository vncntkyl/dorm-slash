import { useEffect, useId, useRef } from "react"
import { ShieldCheckIcon } from "@phosphor-icons/react"
import { Html5QrcodeScanner } from "html5-qrcode"
import "./qr-code-scanner.css"

interface QRScannerProps {
  onScan: (value: string) => boolean | void
}

export default function QRScanner({ onScan }: QRScannerProps) {
  const readerId = `qr-reader-${useId().replace(/:/g, "")}`
  const onScanRef = useRef(onScan)

  useEffect(() => {
    onScanRef.current = onScan
  }, [onScan])

  useEffect(() => {
    let scanner: Html5QrcodeScanner | undefined
    let disposed = false
    // StrictMode replays effects. Cancel its first setup before the library can
    // launch asynchronous camera discovery against a discarded scanner.
    const setup = window.setTimeout(() => {
      scanner = new Html5QrcodeScanner(
        readerId,
        {
          fps: 10,
          // The library can auto-start twice for a single remembered camera.
          rememberLastUsedCamera: false,
          qrbox: (width, height) => {
            const size = Math.min(
              220,
              Math.floor(Math.min(width, height) * 0.8)
            )
            return { width: size, height: size }
          },
        },
        false
      )

      let scanned = false
      let lastRejectedText = ""
      let rejectedAt = 0

      scanner.render(
        (decodedText) => {
          if (disposed || scanned) return
          if (
            decodedText === lastRejectedText &&
            Date.now() - rejectedAt < 3000
          )
            return
          scanned = true
          if (onScanRef.current(decodedText) === false) {
            scanned = false
            lastRejectedText = decodedText
            rejectedAt = Date.now()
          }
        },
        () => {}
      )

      // Use the library's permission flow so camera selection, errors, and
      // retry controls stay in sync with the automatic request.
      document
        .getElementById(readerId)
        ?.querySelector<HTMLButtonElement>(
          '[id="html5-qrcode-button-camera-permission"]'
        )
        ?.click()
    }, 0)

    return () => {
      disposed = true
      window.clearTimeout(setup)
      void scanner?.clear().catch(() => {
        // Camera teardown can race with the dialog closing during startup.
      })
    }
  }, [readerId])

  return (
    <div className="flex min-w-0 flex-col items-center gap-4">
      <div className="w-full overflow-hidden rounded-3xl border border-primary/10 bg-background shadow shadow-primary/5">
        <div id={readerId} className="qr-scanner w-full" />
      </div>
      <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheckIcon
          aria-hidden="true"
          className="mt-0.5 size-4 shrink-0 text-primary"
        />
        Scan codes shared by people you trust. Allow camera access when
        prompted.
      </p>
    </div>
  )
}

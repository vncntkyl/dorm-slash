import { useEffect, useMemo, useRef } from "react"
import QRCodeStyling from "qr-code-styling"

interface QRCodeProps {
  value: string
  logo?: string
  size?: number
}

export default function QRCode({
  value,
  logo = "/dormsplit-icon-duotone.svg",
  size = 250,
}: QRCodeProps) {
  const containerRef = useRef<HTMLDivElement>(null)

  const qrCode = useMemo(
    () =>
      new QRCodeStyling({
        width: size,
        height: size,
        type: "svg",
        data: value,
        image: logo,
        margin: 10,
        qrOptions: {
          errorCorrectionLevel: "H",
        },
        imageOptions: {
          hideBackgroundDots: true,
          imageSize: 0.25,
          margin: 5,
        },
        dotsOptions: {
          type: "extra-rounded",
        },
        cornersSquareOptions: {
          type: "extra-rounded",
        },
        backgroundOptions: {
          color: "#E9E2F980",
        },
      }),
    []
  )

  useEffect(() => {
    qrCode.update({
      data: value,
      image: logo,
      width: size,
      height: size,
    })
  }, [qrCode, value, logo, size])

  useEffect(() => {
    if (!containerRef.current) return
    qrCode.append(containerRef.current)

    return () => {
      if (containerRef.current) {
        containerRef.current.replaceChildren()
      }
    }
  }, [qrCode])

  return <div ref={containerRef} />
}

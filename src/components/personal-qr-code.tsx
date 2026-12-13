import { useEffect, useRef, useState } from "react"
import {
  CheckIcon,
  CopyIcon,
  QrCodeIcon,
  ShareNetworkIcon,
  ShieldCheckIcon,
} from "@phosphor-icons/react"
import { toast } from "sonner"
import { useAuth } from "@/providers/auth-provider"
import { publishInviteProfile } from "@/lib/user"
import QRCode from "./qr-code"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog"

function PersonalQRCode() {
  const { user, profile } = useAuth()
  const code = user?.uid ?? ""
  const [copied, setCopied] = useState(false)
  const [pending, setPending] = useState<"copy" | "share" | null>(null)
  const inFlight = useRef(false)
  const [inviteReady, setInviteReady] = useState(false)
  const [publishError, setPublishError] = useState(false)
  const url = (import.meta.env.VITE_SERVER || window.location.origin).replace(
    /\/$/,
    ""
  )

  const shareLink = `${url}/invite?u=${encodeURIComponent(code)}`

  useEffect(() => {
    if (!copied) return
    const timeout = window.setTimeout(() => setCopied(false), 2000)
    return () => window.clearTimeout(timeout)
  }, [copied])

  async function copyCode() {
    if (!navigator.clipboard?.writeText) {
      throw new Error(
        "Copy is unavailable. Select the code below and copy it manually."
      )
    }
    await navigator.clipboard.writeText(
      `Add ${profile?.nickname || "me"} on Dorm Split using this link: ${shareLink}`
    )
    setCopied(true)
    toast.success("Your share link has been copied.")
  }

  async function handleAction(action: "copy" | "share") {
    if (!code || !inviteReady || inFlight.current) return
    inFlight.current = true
    setPending(action)
    try {
      if (action === "share" && navigator.share) {
        await navigator.share({
          title: "My Dorm Split code",
          text: `Add ${profile?.nickname || "me"} on Dorm Split using this link: ${shareLink}`,
        })
      } else {
        await copyCode()
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error(
          error instanceof Error && !navigator.clipboard?.writeText
            ? error.message
            : "Unable to share or copy your code. Please try again."
        )
      }
    } finally {
      inFlight.current = false
      setPending(null)
    }
  }

  return (
    <Dialog
      onOpenChange={(open) => {
        setCopied(false)
        if (open) {
          setInviteReady(false)
          setPublishError(false)
          publishInviteProfile()
            .then(() => setInviteReady(true))
            .catch(() => {
              setPublishError(true)
              toast.error(
                "Unable to prepare your invite link. Please reopen to retry."
              )
            })
        }
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          size="icon-lg"
          variant="ghost"
          disabled={!code}
          aria-label="Show my QR code"
          className="size-12 shrink-0 rounded-2xl border border-primary-foreground/15 bg-primary-foreground/10 text-primary-foreground shadow-sm backdrop-blur-sm transition-colors hover:bg-primary-foreground/20 hover:text-primary-foreground active:scale-95"
        >
          <QrCodeIcon className="size-6" weight="regular" aria-hidden="true" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] gap-6 overflow-y-auto rounded-3xl border border-primary/10 bg-linear-to-b from-primary/5 to-popover p-6 sm:max-w-sm">
        <DialogHeader className="items-center pt-3 text-center">
          <DialogTitle className="font-heading text-2xl font-semibold tracking-tight">
            Connect with People
          </DialogTitle>
          <DialogDescription>Add dorm mates with a scan.</DialogDescription>
        </DialogHeader>
        <div className="flex min-w-0 flex-col items-center gap-4">
          <div
            role="img"
            aria-label="Your personal Dorm Split QR code"
            className="w-full max-w-64 overflow-hidden rounded-3xl border border-primary/10 shadow shadow-primary/5 [&_svg]:h-auto [&_svg]:w-full"
          >
            {code && inviteReady ? (
              <QRCode value={shareLink} size={232} />
            ) : (
              <p
                role="status"
                className="grid aspect-square place-items-center px-4 text-center text-sm text-primary"
              >
                {publishError
                  ? "Couldn't prepare your invite. Close and reopen to retry."
                  : "Preparing your invite..."}
              </p>
            )}
          </div>
          <div className="w-full rounded-2xl border border-primary/10 bg-primary/5 px-4 py-3 text-center">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              Your personal code
            </p>
            <p className="mt-1 font-mono text-xs leading-relaxed break-all text-primary select-all">
              {code}
            </p>
          </div>
          <p className="flex items-start gap-2 px-1 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheckIcon
              aria-hidden="true"
              className="mt-0.5 size-4 shrink-0 text-primary"
            />
            Anyone with this code can add you. Share it only with people you
            trust.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Button
            type="button"
            disabled={!!pending || !code || !inviteReady}
            onClick={() => void handleAction("share")}
            className="h-12 gap-2 rounded-xl"
          >
            <ShareNetworkIcon aria-hidden="true" className="size-5" />
            {pending === "share" ? "Sharing..." : "Share code"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={!!pending || !code || !inviteReady}
            onClick={() => void handleAction("copy")}
            className="h-12 gap-2 rounded-xl border-primary/15 hover:bg-primary/5 hover:text-primary"
          >
            {copied ? (
              <CheckIcon aria-hidden="true" className="size-5" />
            ) : (
              <CopyIcon aria-hidden="true" className="size-5" />
            )}
            {pending === "copy"
              ? "Copying..."
              : copied
                ? "Copied!"
                : "Copy code"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export default PersonalQRCode

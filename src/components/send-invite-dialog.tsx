import { useEffect, useRef, useState } from "react"
import { CircleNotchIcon, SpinnerIcon } from "@phosphor-icons/react"
import { useAuth } from "@/providers/auth-provider"
import {
  areAlreadyConnected,
  getInviteUser,
  sendConnectionRequest,
} from "@/lib/user"
import type { InviteUser } from "@/lib/user"
import InviteCard from "@/components/invite-card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"
import { toast } from "sonner"
import { SEND_INVITE_CHANGED } from "@/lib/invite"

export default function SendInviteDialog() {
  const { user } = useAuth()
  const inFlight = useRef<boolean>(false)
  const [sending, setSending] = useState(false)
  const [code, setCode] = useState(() => {
    try {
      return sessionStorage.getItem("s") || null
    } catch {
      return null
    }
  })
  const [result, setResult] = useState<{
    inviter: InviteUser | null
    failed: boolean
    connected: boolean
  } | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    function refreshInvite() {
      try {
        const nextCode = sessionStorage.getItem("s") || null
        setResult(null)
        setCode(nextCode)
        setAttempt((value) => value + 1)
      } catch {
        /* Leave the current invite intact if storage is unavailable. */
      }
    }
    window.addEventListener(SEND_INVITE_CHANGED, refreshInvite)
    return () => window.removeEventListener(SEND_INVITE_CHANGED, refreshInvite)
  }, [])

  useEffect(() => {
    if (!user || !code) return
    if (code === user.uid) {
      // A user should never be prompted to accept their own invite.
      try {
        if (sessionStorage.getItem("s") === code) sessionStorage.removeItem("s")
      } catch {
        /* Storage may be unavailable in private browsing. */
      }
      return
    }
    let cancelled = false
    void Promise.all([getInviteUser(code), areAlreadyConnected(code)])
      .then(([inviter, connected]) => {
        if (!cancelled) setResult({ inviter, connected, failed: false })
      })
      .catch(() => {
        if (!cancelled)
          setResult({ inviter: null, connected: false, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [user, code, attempt])

  async function handleSendFriendRequest() {
    if (inFlight.current) return
    if (!result?.inviter || !code || result.connected) {
      dismiss()
      return
    }
    inFlight.current = true
    setSending(true)
    try {
      const status = await sendConnectionRequest(code)
      if (status === "already-connected") {
        setResult({ ...result, connected: true })
        return
      }
      toast.success(`Friend request to ${result.inviter.nickname} has been sent!`)
      dismiss()
    } catch(e) {
        console.log(e)
      toast.error("Unable to send the request. Please try again.")
    } finally {
      inFlight.current = false
      setSending(false)
    }
  }
  function dismiss() {
    try {
      if (sessionStorage.getItem("s") === code) sessionStorage.removeItem("s")
    } catch {
      /* Still allow dismissal if session storage is blocked. */
    }
    setCode(null)
  }

  return (
    <Dialog
      open={Boolean(user && code && code !== user.uid)}
      onOpenChange={(open) => {
        if (!open) dismiss()
      }}
    >
      <DialogContent
        className="z-201 max-h-[90dvh] overflow-y-auto rounded-3xl p-0 sm:max-w-md"
        overlayClassName="z-[200] bg-black/40 backdrop-blur-sm"
      >
        <DialogTitle className="sr-only">
          Your Dorm Split invitation
        </DialogTitle>
        <DialogDescription className="sr-only">
          Send an invite to this user?
        </DialogDescription>
        {result ? (
          <InviteCard
            inviter={result.inviter}
            failed={result.failed}
            label={result.connected ? "Already connected" : "Send Invite?"}
            title={
              result.connected
                ? "You're already connected"
                : `Send friend request to ${result.inviter?.nickname}?`
            }
            description={
              result.connected
                ? `You and ${result.inviter?.nickname} are already friends on Dorm Split.`
                : false
            }
            className="max-w-none border-0 bg-card pt-12 shadow-none"
            action={
              result.failed ? (
                <Button
                  className="h-12 w-full rounded-xl"
                  onClick={() => {
                    setResult(null)
                    setAttempt((value) => value + 1)
                  }}
                >
                  Try again
                </Button>
              ) : (
                <Button
                  className="h-12 w-full rounded-xl"
                  disabled={sending}
                  onClick={handleSendFriendRequest}
                >
                  {sending && <SpinnerIcon className="animate-spin" />}
                  {result.inviter && !result.connected ? "Send" : "Close"}
                </Button>
              )
            }
            footer={
              result.failed ? (
                <Button variant="ghost" onClick={dismiss}>
                  Dismiss invitation
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div
            role="status"
            className="flex min-h-64 flex-col items-center justify-center gap-4 p-8 text-center"
          >
            <CircleNotchIcon
              aria-hidden="true"
              className="size-8 animate-spin text-primary motion-reduce:animate-none"
            />
            <p className="text-sm text-muted-foreground">
              Creating your invitation...
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

import { useEffect, useRef, useState } from "react"
import { CircleNotchIcon, SpinnerIcon } from "@phosphor-icons/react"
import { useAuth } from "@/providers/auth-provider"
import {
  acceptFriendRequest,
  areAlreadyConnected,
  getInviteUser,
} from "@/lib/user"
import { useQueryClient } from "@tanstack/react-query"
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
import { PENDING_INVITE_CHANGED } from "@/lib/invite"

export default function PendingInviteDialog() {
  const { user } = useAuth()
  const inFlight = useRef<boolean>(false)
  const [accepting, setAccepting] = useState(false)
  const queryClient = useQueryClient()
  const [code, setCode] = useState(() => {
    try {
      return sessionStorage.getItem("u") || null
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
        const nextCode = sessionStorage.getItem("u") || null
        setResult(null)
        setCode(nextCode)
        setAttempt((value) => value + 1)
      } catch {
        /* Leave the current invite intact if storage is unavailable. */
      }
    }
    window.addEventListener(PENDING_INVITE_CHANGED, refreshInvite)
    return () =>
      window.removeEventListener(PENDING_INVITE_CHANGED, refreshInvite)
  }, [])

  useEffect(() => {
    if (!user || !code) return
    if (code === user.uid) {
      // A user should never be prompted to accept their own invite.
      try {
        if (sessionStorage.getItem("u") === code) sessionStorage.removeItem("u")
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

  async function handleAcceptFriendRequest() {
    if (inFlight.current) return
    if (!result?.inviter || !code || result.connected) {
      dismiss()
      return
    }
    inFlight.current = true
    setAccepting(true)
    try {
      const status = await acceptFriendRequest(code)
      if (status === "already-connected") {
        setResult({ ...result, connected: true })
        return
      }
      void queryClient.invalidateQueries({
        queryKey: ["connections", user?.uid],
      })
      toast.success(`You're now connected with ${result.inviter.nickname}!`)
      dismiss()
    } catch {
      toast.error("Unable to accept the request. Please try again.")
    } finally {
      inFlight.current = false
      setAccepting(false)
    }
  }
  function dismiss() {
    try {
      if (sessionStorage.getItem("u") === code) sessionStorage.removeItem("u")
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
          Someone invited you to connect on Dorm Split. Review their profile
          below.
        </DialogDescription>
        {result ? (
          <InviteCard
            inviter={result.inviter}
            failed={result.failed}
            label={result.connected ? "Already connected" : "You're invited"}
            title={
              result.connected
                ? "You're already connected"
                : `Accept ${result.inviter?.nickname}'s friend request?`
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
                  disabled={accepting}
                  onClick={handleAcceptFriendRequest}
                >
                  {accepting && <SpinnerIcon className="animate-spin" />}
                  {result.inviter && !result.connected
                    ? "Accept Friend Request"
                    : "Close"}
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
              Opening your invitation...
            </p>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

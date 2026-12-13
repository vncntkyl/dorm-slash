import { useEffect, useState } from "react"
import { Link, useSearchParams } from "react-router-dom"
import InviteCard from "@/components/invite-card"
import { Button } from "@/components/ui/button"
import AppLoader from "@/components/app-loader"
import { getInviteUser } from "@/lib/user"
import type { InviteUser } from "@/lib/user"

function Invite() {
  const [searchParams] = useSearchParams()
  const inviteCode = searchParams.get("u")
  const [lookup, setLookup] = useState<{
    code: string | null
    user: InviteUser | null
    failed: boolean
  }>({ code: null, user: null, failed: false })

  useEffect(() => {
    if (!inviteCode) return
    let cancelled = false
    getInviteUser(inviteCode)
      .then((user) => {
        if (cancelled) return
        if (user) {
          try {
            sessionStorage.setItem("u", inviteCode)
          } catch {
            /* The invite page can still display when storage is blocked. */
          }
        }
        setLookup({ code: inviteCode, user, failed: false })
      })
      .catch(() => {
        if (!cancelled)
          setLookup({ code: inviteCode, user: null, failed: true })
      })
    return () => {
      cancelled = true
    }
  }, [inviteCode])

  if (inviteCode && lookup.code !== inviteCode)
    return <AppLoader message="Opening your invitation..." />
  const inviter = inviteCode ? lookup.user : null

  return (
    <div className="relative flex min-h-dvh w-full flex-col gap-8 bg-linear-to-b from-primary to-accent to-80% p-6 sm:p-8">
      <div className="flex w-full items-center justify-between gap-4">
        <img
          src="/dormsplit-logo-white.svg"
          alt="Dorm Split"
          className="w-full max-w-40"
        />
        <p className="font-heading text-xs text-white">
          Bills Management With Ease
        </p>
      </div>
      <InviteCard
        inviter={inviter}
        failed={Boolean(inviteCode && lookup.failed)}
        className="my-auto self-center"
        action={
          <Button asChild className="h-12 w-full rounded-xl">
            <Link to={inviter ? "/register" : "/"}>
              {inviter ? "Create Dorm Split Account" : "Back to home"}
            </Link>
          </Button>
        }
        footer={
          inviter ? (
            <p>
              Already have an account?{" "}
              <Link
                to="/login"
                className="font-medium text-primary underline-offset-4 hover:underline"
              >
                Log in
              </Link>
            </p>
          ) : undefined
        }
      />
    </div>
  )
}

export default Invite

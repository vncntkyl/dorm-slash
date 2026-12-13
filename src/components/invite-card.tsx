import type { ReactNode } from "react"
import { Card, CardContent } from "@/components/ui/card"
import UserAvatar from "@/components/user-avatar"
import type { InviteUser } from "@/lib/user"
import { cn } from "@/lib/utils"

interface InviteCardProps {
  inviter: InviteUser | null
  /** Supply a link or button here; the parent owns its action and loading state. */
  action: ReactNode
  footer?: ReactNode
  failed?: boolean
  title?: ReactNode
  label?: ReactNode
  description?: ReactNode
  className?: string
}

export default function InviteCard({
  inviter,
  action,
  footer,
  failed = false,
  title,
  label = "You're invited",
  description,
  className,
}: InviteCardProps) {
  return (
    <Card
      className={cn(
        "w-full max-w-md rounded-3xl border border-primary/10 bg-card/95 py-8 shadow-xl ring-0 shadow-primary/10",
        className
      )}
    >
      <CardContent className="items-center gap-5 text-center">
        {inviter ? (
          <>
            <div className="size-28 shrink-0 overflow-hidden rounded-full bg-primary/10 p-2 ring-1 ring-primary/15">
              <UserAvatar seed={inviter.avatar || inviter.nickname} />
            </div>
            <div>
              <p className="text-xs font-medium tracking-widest text-primary uppercase">
                {label}
              </p>
              <h2 className="mt-3 font-heading text-xl font-semibold tracking-tight wrap-break-word">
                {title ?? `${inviter.nickname} is using Dorm Split!`}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {description ??
                  `Join ${inviter.nickname} and other people to keep track of shared expenses and bills.`}
              </p>
            </div>
          </>
        ) : (
          <div role="status">
            <h2 className="font-heading text-2xl font-semibold">
              {failed
                ? "Couldn't load this invitation"
                : "This invite isn't available"}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
              {failed
                ? "Please check your connection and reload to try again."
                : "The invite link may be missing, incorrect, or no longer available. Ask your friend for a new link."}
            </p>
          </div>
        )}
        <div className="mt-2 w-full">{action}</div>
        {footer && (
          <div className="text-sm text-muted-foreground">{footer}</div>
        )}
      </CardContent>
    </Card>
  )
}

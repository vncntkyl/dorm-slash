import {
  CircleNotchIcon,
  UserListIcon,
  UserPlusIcon,
} from "@phosphor-icons/react"
import { useAuth } from "@/providers/auth-provider"
import { Button } from "@/components/ui/button"
import { useConnections } from "@/hooks/use-connections"
import { useMemo } from "react"
import {
  usePageActions,
  type ToolbarAction,
} from "@/providers/toolbar-provider"
import FriendTabs from "@/layouts/friend-tabs"

export default function FriendsPage() {
  const { user } = useAuth()
  const {
    data: friends,
    refetch,
    isLoading,
    isError,
  } = useConnections(user?.uid)

  const actions = useMemo<ToolbarAction[]>(
    () => [
      {
        id: "invite",
        type: "link",
        label: "Invite Friend",
        icon: UserPlusIcon,
        to: `/friends/invite`,
      },
    ],
    []
  )

  usePageActions(actions)

  return (
    <div className="flex min-h-full flex-col gap-6">
      <header className="flex shrink-0 items-center justify-between gap-4 text-primary-foreground">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Friends
          </h1>
          <p className="mt-1 text-sm text-primary-foreground/70">
            Your people, all in one place.
          </p>
        </div>
      </header>
      {isError ? (
        <div
          role="alert"
          className="flex h-full flex-col items-center justify-center gap-3 text-sm"
        >
          <p className="text-sm text-white">
            Couldn't load your friends. Please try again.
          </p>
          <Button variant="outline" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : !friends || isLoading ? (
        <div
          role="status"
          className="flex h-full items-center justify-center gap-3 text-sm text-white"
        >
          <CircleNotchIcon
            className="size-5 animate-spin text-white motion-reduce:animate-none"
            aria-hidden="true"
          />
          Loading your friends...
        </div>
      ) : friends.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
          <span className="grid size-14 place-items-center rounded-2xl bg-white/10 text-white/80">
            <UserListIcon size={28} weight="duotone" aria-hidden="true" />
          </span>
          <h2 className="font-heading text-lg font-semibold text-white">
            Room for your people
          </h2>
          <p className="max-w-xs text-sm leading-relaxed text-white/60">
            Share your invite code or accept a friend's invitation to connect.
          </p>
        </div>
      ) : (
        <div className="flex flex-col">
          <FriendTabs friends={friends} />
        </div>
      )}
    </div>
  )
}

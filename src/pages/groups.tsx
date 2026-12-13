import {
  usePageActions,
  type ToolbarAction,
} from "@/providers/toolbar-provider"
import {
  CaretRightIcon,
  CirclesFourIcon,
  CirclesThreePlusIcon,
} from "@phosphor-icons/react"
import { useMemo } from "react"
import { useAuth } from "@/providers/auth-provider"
import { Button } from "@/components/ui/button"
import { Link } from "react-router-dom"
import { useGroups } from "@/hooks/use-connections"

function Groups() {
  const { user } = useAuth()
  const { data: groups, isPending, isError, refetch } = useGroups(user?.uid)
  const actions = useMemo<ToolbarAction[]>(
    () => [
      {
        id: "group-create",
        type: "link",
        label: "Create Group",
        icon: CirclesThreePlusIcon,
        to: "/groups/create",
      },
    ],
    []
  )

  usePageActions(actions)
  return (
    <div className="flex min-h-full flex-col gap-6">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Groups
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Your shared spaces, together.
          </p>
        </div>
      </header>
      <main>
        {isPending ? (
          <p role="status" className="text-sm text-white/70">
            Loading your groups...
          </p>
        ) : isError ? (
          <div role="alert" className="space-y-3 text-sm text-white">
            <p>Couldn't load your groups.</p>
            <Button variant="outline" onClick={() => void refetch()}>
              Try again
            </Button>
          </div>
        ) : groups?.length ? (
          <div className="flex flex-col gap-3" aria-label="Your groups">
            {groups.map((group) => (
              <Link
                to={`/groups/${group.id}`}
                key={group.id}
                className="flex items-center gap-3 rounded-4xl bg-white p-3 px-5 pl-4 shadow-xs transition-all active:translate-y-0.5 dark:bg-zinc-800"
              >
                <CirclesFourIcon
                  aria-hidden="true"
                  className="size-10 shrink-0 text-violet-950 dark:text-violet-100"
                  weight="duotone"
                />
                <div className="min-w-0 flex-1 text-violet-950 dark:text-violet-100">
                  <h2 className="truncate font-heading text-lg font-semibold">
                    {group.name}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {group.member_ids.length} members
                  </p>
                </div>
                <CaretRightIcon className="text-muted-foreground" />
              </Link>
            ))}
          </div>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <span className="grid size-14 place-items-center rounded-2xl bg-white/10 text-white/80">
              <CirclesFourIcon size={28} weight="duotone" aria-hidden="true" />
            </span>
            <h2 className="font-heading text-lg font-semibold text-white">
              Better together!
            </h2>
            <p className="max-w-xs text-sm leading-relaxed text-white/60">
              Create a group or join your roommates to start splitting expenses
              together.
            </p>
          </div>
        )}
      </main>
    </div>
  )
}

export default Groups

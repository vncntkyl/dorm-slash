import OutstandingCard from "@/components/outstanding-card"
import UserAvatar from "@/components/user-avatar"
import { usePersonalBills } from "@/hooks/use-transactions"
import { getGroupBalances } from "@/lib/bills"
import { formatAmount, useGreeting } from "@/lib/utils"
import { useAuth } from "@/providers/auth-provider"
import {
  ArrowUpRightIcon,
  CaretRightIcon,
  CirclesFourIcon,
  CirclesThreePlusIcon,
} from "@phosphor-icons/react"
import { useMemo } from "react"
import { Link } from "react-router-dom"

export default function HomePage() {
  const { user, profile } = useAuth()
  const { data } = usePersonalBills()
  const greeting = useGreeting()

  const groupBalances = useMemo(() => {
    if (!user || !data) return []

    return getGroupBalances(data, user.uid)
  }, [data, user])

  return (
    <div className="flex min-h-full flex-col items-start gap-4">
      <header className="flex w-full flex-col">
        <div className="relative flex items-center gap-2">
          <UserAvatar
            seed={profile?.avatar ?? profile?.nickname ?? ""}
            className="size-10.5"
          />
          <p className="absolute left-1/2 flex -translate-x-1/2 flex-col items-center justify-center font-heading text-lg leading-none tracking-wide text-zinc-900 capitalize dark:text-violet-100">
            <span className="text-sm text-muted-foreground">{greeting},</span>
            <span className="font-semibold">{profile?.nickname}!</span>
          </p>
        </div>
        <OutstandingCard />
      </header>
      <main className="w-full space-y-4">
        <header className="flex items-center justify-between pr-2">
          <p className="text-xl font-semibold text-zinc-900 dark:text-violet-100">
            Groups
          </p>
          <Link
            to="/groups"
            className="flex items-center gap-1 text-sm text-zinc-900"
          >
            <p className="text-muted-foreground">View All</p>
            <ArrowUpRightIcon className="text-muted-foreground" />
          </Link>
        </header>
        <main className="space-y-3">
          {groupBalances.length ? (
            groupBalances.slice(0, 3).map(({ group, ...balance }) => {
              const isPayable = balance.netBalance < 0
              const isSettled = balance.netBalance === 0
              return (
                <Link
                  to={`/groups/${group.id}`}
                  key={group.id}
                  className="flex items-center gap-3 rounded-4xl bg-white p-3 px-5 pl-4 shadow-sm transition-all active:translate-y-0.5 dark:bg-zinc-800"
                >
                  <CirclesFourIcon
                    aria-hidden="true"
                    className="size-10 shrink-0 text-violet-950 dark:text-violet-200"
                    weight="duotone"
                  />
                  <div className="min-w-0 flex-1 text-violet-950 dark:text-white">
                    <h2 className="truncate font-heading text-lg font-semibold">
                      {group.name}
                    </h2>
                    <p className="text-xs text-violet-950/70 dark:text-white/60">
                      {isSettled
                        ? "You are settled!"
                        : isPayable
                          ? `You owe ${formatAmount(balance.totalOwed)}`
                          : `You are owed ${formatAmount(balance.totalOwedToMe)}`}
                    </p>
                  </div>
                  <CaretRightIcon className="dark:text-white" />
                </Link>
              )
            })
          ) : (
            <Link
              to="/groups/create"
              className="flex items-center gap-4 rounded-full border border-dashed border-primary/70 bg-background/30 bg-linear-to-br from-background/20 via-background/50 to-background/30 p-4 transition-all active:translate-y-0.5"
            >
              <div className="w-fit rounded-full border border-primary/40 bg-primary/20 p-3">
                <CirclesThreePlusIcon
                  weight="duotone"
                  size={20}
                  className="text-primary"
                />
              </div>
              <div>
                <p className="font-medium text-primary dark:text-zinc-900/80">
                  Join or create a group
                </p>
                <p className="text-xs text-primary/60 dark:text-zinc-900/30">
                  Make sharing a little simpler.
                </p>
              </div>
              <ArrowUpRightIcon className="mr-2 ml-auto text-primary" />
            </Link>
          )}
        </main>
        <header className="flex items-center justify-between pr-2">
          <p className="text-xl font-semibold text-zinc-900 dark:text-violet-100">
            Transactions
          </p>
          <Link
            to="/activities"
            onClick={() =>
              sessionStorage.setItem("activity-tab", "transactions")
            }
            className="flex items-center gap-1 text-sm text-zinc-900"
          >
            <p className="text-muted-foreground">View All</p>
            <ArrowUpRightIcon className="text-muted-foreground" />
          </Link>
        </header>
        <main className="w-full rounded-3xl bg-zinc-200 p-20 flex items-center justify-center">
          <p className="text-muted-foreground">Implementing soon...</p>
        </main>
      </main>
    </div>
  )
}

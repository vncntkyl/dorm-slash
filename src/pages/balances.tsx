import { Button } from "@/components/ui/button"
import UserAvatar from "@/components/user-avatar"
import { useConnections } from "@/hooks/use-connections"
import { useBills, usePersonalBills } from "@/hooks/use-transactions"
import { getFriendBalances, getPersonalOutstanding } from "@/lib/bills"
import { formatAmount } from "@/lib/utils"
import { useAuth } from "@/providers/auth-provider"
import type { BalanceWithFriend } from "@/types/bills"
import { CaretRightIcon } from "@phosphor-icons/react"
import { useMemo, useRef } from "react"
import { Link } from "react-router-dom"

function Balances() {
  const { user } = useAuth()
  const { data: friends = [] } = useConnections(user?.uid)
  const { data: bills = [] } = useBills()
  const { data = [] } = usePersonalBills()

  const balances = getPersonalOutstanding(data)

  const friendBalances = useMemo(() => {
    if (!bills.length || !user?.uid) return []

    return getFriendBalances(bills, user.uid)
  }, [bills, user?.uid])

  const balancesWithFriends: BalanceWithFriend[] = useMemo(() => {
    return friends
      .map((friend) => {
        const balance = friendBalances.find((f) => f.friend_id === friend.id)

        let friendBalance = {
          friend_id: friend.id,
          totalOwed: 0,
          totalOwedToMe: 0,
          netBalance: 0,
          billCount: 0,
        }

        return {
          id: friend.id,
          name: friend.name,
          avatar: friend.avatar,
          nickname: friend.nickname,
          ...(balance ?? friendBalance),
        }
      })
      .sort((a, b) => a.netBalance - b.netBalance)
  }, [friendBalances, friends])

  return (
    <div className="flex min-h-full flex-col gap-6">
      <header className="flex shrink-0 items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Balances
          </h1>
          <p className="text-sm text-muted-foreground">
            View what people owe you
          </p>
        </div>
      </header>
      <div className="relative flex w-full flex-col gap-1 overflow-hidden rounded-3xl bg-primary/60 bg-linear-to-br via-chart-4/60 to-primary/80 p-4 backdrop-blur-md">
        <div className="absolute -right-20 -bottom-20 size-50 rounded-full bg-white/20 blur-2xl dark:bg-black/15" />
        <div className="grid grid-cols-2 gap-3">
          <div>
            <p className="text-xs text-violet-100/70">You owe</p>
            <p className="mt-1 text-xl font-semibold text-rose-200 tabular-nums">
              {formatAmount(balances.totalOwed)}
            </p>
          </div>

          <div>
            <p className="text-xs text-violet-100/70">Owed to you</p>
            <p className="mt-1 text-xl font-semibold text-emerald-200 tabular-nums">
              {formatAmount(balances.totalOwedToMe)}
            </p>
          </div>
        </div>
      </div>
      <main className="space-y-3">
        {balancesWithFriends.map((friend) => {
          return <FriendBalanceCard key={friend.id} friend={friend} />
        })}
      </main>
    </div>
  )
}

function FriendBalanceCard({ friend }: { friend: BalanceWithFriend }) {
  const amount = Math.abs(friend.netBalance)
  const buttonRef = useRef<HTMLButtonElement>(null)

  return (
    <div
      role="button"
      onClick={() => buttonRef.current?.click()}
      className="flex items-center justify-between gap-4 rounded-full bg-white p-3 shadow-xs backdrop-blur-lg dark:bg-zinc-800"
    >
      <div className="flex items-center gap-3">
        <div className="size-12 shrink-0 overflow-hidden rounded-full bg-primary/10">
          <UserAvatar seed={friend.avatar || friend.nickname} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium capitalize">{friend.nickname}</p>
          <p className="truncate text-xs text-muted-foreground">
            {friend.netBalance === 0
              ? "All settled!"
              : friend.netBalance > 0
                ? `Owes you ${formatAmount(amount)}`
                : `You owe ${formatAmount(amount)}`}
          </p>
        </div>
      </div>
      <Button
        ref={buttonRef}
        asChild
        variant="ghost"
        size="icon"
        className="shrink-0 rounded-full text-primary"
      >
        <Link to={`/balances/${friend.friend_id}`}>
          {/* <span className="text-xs font-medium">Settle</span> */}
          <CaretRightIcon weight="bold" size={16} />
        </Link>
      </Button>
    </div>
  )
}
export default Balances

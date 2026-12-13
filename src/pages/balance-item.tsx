import BillListItem from "@/components/bills/bill-list-item"
import PageHeader from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import UserAvatar from "@/components/user-avatar"
import { useConnections } from "@/hooks/use-connections"
import { useBills } from "@/hooks/use-transactions"
import { getFriendBalanceBreakdown } from "@/lib/bills"
import { cn, formatAmount } from "@/lib/utils"
import { useAuth } from "@/providers/auth-provider"
import { type BalanceWithFriendBreakdown } from "@/types/bills"
import { useMemo } from "react"
import { Link, useParams } from "react-router-dom"

function BalanceItem() {
  const { user } = useAuth()
  const { friendId } = useParams()
  const { data: friends = [], isLoading } = useConnections(user?.uid)
  const { data: bills = [] } = useBills()

  const friend: BalanceWithFriendBreakdown | null = useMemo(() => {
    if (!user?.uid || !friendId || isLoading) return null

    const friend = friends.find((f) => f.id === friendId)
    if (!friend) {
      throw new Error("You are not friends.")
    }
    const balance = getFriendBalanceBreakdown(bills, user.uid, friendId)
    return {
      ...balance,
      id: friendId,
      avatar: friend.avatar,
      name: friend.name,
      nickname: friend.nickname,
    }
  }, [bills, user?.uid, friendId, friends, isLoading])

  if (friend === null || isLoading) {
    return (
      <div>
        <PageHeader header="Balance Details" />
        <p className="p-4 text-white">Loading balance details...</p>
      </div>
    )
  }

  if (friend === null && !isLoading) {
    return (
      <div>
        <PageHeader header="Balance Details" />
        <p className="p-4 text-white">Sorry we cannot find your friend.</p>
      </div>
    )
  }

  if (!friend) {
    return (
      <div>
        <PageHeader header="Balance Details" />
        <p className="p-4 text-white">Sorry we cannot find your friend.</p>
      </div>
    )
  }

  const amount = Math.abs(friend.netBalance)
  const isReceivable = friend.netBalance > 0
  const isSettled = friend.netBalance === 0

  const hasNotPaid = friend.transactions.some(({ bill }) => {
    if (bill.paid_by_id !== friend.id) return false

    const currentUser = bill.members.find((member) => member.id === user?.uid)

    if (!currentUser) return false

    // Current user still has an outstanding share
    return currentUser.paid_amount < currentUser.amount
  })
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-6">
      <PageHeader header="Balance Details" to="/balances" />
      <main className="flex flex-col gap-3">
        <section className="relative divide-y overflow-hidden rounded-3xl border border-violet-200/50 bg-primary/60 bg-linear-to-br via-chart-4/60 to-primary/80 p-4 shadow-sm dark:border-white/10">
          <div className="flex items-center gap-2 pb-4">
            <div className="size-14 shrink-0 overflow-hidden rounded-full bg-primary/10">
              <UserAvatar seed={friend.avatar || friend.nickname} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-white capitalize">
                {friend.nickname}
              </p>
              <p className="truncate text-xs text-white/80 capitalize">
                {friend.name}
              </p>
            </div>
            <Badge className="mb-auto">
              {friend.netBalance === 0
                ? "All settled!"
                : friend.netBalance > 0
                  ? "Owes you"
                  : "You owe them"}
            </Badge>
          </div>

          <div className="flex items-center justify-between py-4">
            <div>
              <Label className="text-white">Net Balance</Label>
              <p className="text-xs text-white/80">
                {isSettled
                  ? "You're all settled up!"
                  : isReceivable
                    ? `${friend.nickname} owes you`
                    : `You owe ${friend.nickname}`}
              </p>
            </div>

            <p
              className={cn(
                "text-2xl font-semibold text-white tabular-nums",
                isReceivable && "text-teal-100",
                !isReceivable && !isSettled && "text-rose-100"
              )}
            >
              {formatAmount(amount)}
            </p>
          </div>

          <div className="space-y-2 border-t pt-3">
            <Label className="text-base text-white">Balance Breakdown</Label>

            <div className="flex items-center justify-between">
              <Label className="text-white/80">They owe you</Label>
              <p className="font-medium text-white tabular-nums">
                {formatAmount(friend.totalOwedToMe)}
              </p>
            </div>

            <div className="flex items-center justify-between">
              <Label className="text-white/80">You owe them</Label>
              <p className="font-medium text-white tabular-nums">
                {formatAmount(friend.totalOwed)}
              </p>
            </div>
          </div>
        </section>
        <section className="relative overflow-hidden rounded-3xl bg-white p-4 dark:bg-zinc-800">
          <h3 className="pb-2 pl-1 font-medium">Shared Expense History</h3>

          {friend.transactions.length === 0 ? (
            <p className="py-5 text-center text-xs text-white/80">
              You and {friend.nickname} hasn't made any transactions yet!
            </p>
          ) : (
            friend.transactions.map(({ bill }) => {
              return (
                <BillListItem
                  key={bill.id}
                  bill={bill}
                  userId={user?.uid ?? ""}
                  memberId={friend.id}
                />
              )
            })
          )}
        </section>
      </main>
      {hasNotPaid && (
        <footer className="sticky bottom-0 mt-auto transition-all">
          <Button className="h-12 w-full rounded-full" asChild>
            <Link to={`/settle?user=${friend.friend_id}`}>Settle Share</Link>
          </Button>
        </footer>
      )}
    </div>
  )
}

export default BalanceItem

import BillItemCheckbox from "@/components/bills/bill-item-checkbox"
import PageHeader from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Label } from "@/components/ui/label"
import UserAvatar from "@/components/user-avatar"
import { useConnections } from "@/hooks/use-connections"
import { useBills, useSettleBill } from "@/hooks/use-transactions"
import { getFriendBalanceBreakdown } from "@/lib/bills"
import { cn, formatAmount } from "@/lib/utils"
import { useAuth } from "@/providers/auth-provider"
import { type Bill, type BalanceWithFriendBreakdown } from "@/types/bills"
import { useMemo, useState } from "react"
import { Navigate, useSearchParams } from "react-router-dom"
import { AnimatePresence, motion } from "framer-motion"
import { SpinnerIcon } from "@phosphor-icons/react"
function Settle() {
  const { user } = useAuth()
  const { data: friends = [], isLoading } = useConnections(user?.uid)
  const { mutate: settleBills, isPending } = useSettleBill()
  const { data: bills = [] } = useBills()
  const [searchParams] = useSearchParams()
  const [selectedBills, setSelectedBills] = useState<Bill[]>([])

  const friendId = searchParams.get("user")

  const friend: BalanceWithFriendBreakdown | null = useMemo(() => {
    if (!bills.length || !user?.uid || !friendId) return null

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
  }, [bills, user?.uid, friendId])

  const onSettleBill = () => {
    if (selectedBills.length === 0) return

    const groupedBills = selectedBills.reduce<Record<string, string[]>>(
      (acc, bill) => {
        if (!acc[bill.group_id]) {
          acc[bill.group_id] = []
        }

        acc[bill.group_id].push(bill.id)

        return acc
      },
      {}
    )

    settleBills(groupedBills, {
      onSuccess: () => {
        setSelectedBills([])
      },
    })
  }

  if (!friend || isLoading) {
    return (
      <div>
        <PageHeader header="Settle Expenses" to={`/balances/${friend?.id}`} />
        <p>Getting your bills...</p>
      </div>
    )
  }
  if (!friend) {
    return <Navigate to="/" replace />
  }

  const amount = Math.abs(friend.totalOwed)
  const isReceivable = friend.netBalance > 0
  const isSettled = friend.netBalance === 0
  const hasTransactions = friend.transactions.length > 0

  const transactions = friend.transactions.filter(({ bill }) => {
    if (bill.paid_by_id !== friend.id) return false

    const currentUser = bill.members.find((member) => member.id === user?.uid)

    if (!currentUser) return false

    // Current user still has an outstanding share
    return currentUser.paid_amount < currentUser.amount
  })

  const allSelected =
    transactions.length > 0 &&
    transactions.every((tx) => selectedBills.some((sb) => sb.id === tx.bill.id))

  const someSelected = transactions.some((tx) =>
    selectedBills.some((sb) => sb.id === tx.bill.id)
  )

  const settleAmount = selectedBills.reduce((total, bill) => {
    const member = bill.members.find((member) => member.id === user?.uid)

    if (!member) return total

    return total + Math.max(0, member.amount - member.paid_amount)
  }, 0)
  return (
    <div className="flex h-full min-h-0 flex-1 flex-col gap-3 transition-all">
      <PageHeader header="Settle Expenses" to={`/balances/${friend.id}`} />
      <main className="space-y-3">
        <section className="relative divide-y overflow-hidden rounded-3xl border border-violet-200/50 bg-linear-to-br from-violet-100 via-violet-50 to-indigo-100 p-4 shadow-sm dark:border-white/10 dark:from-violet-950/60 dark:via-[#25194A] dark:to-indigo-950/60">
          <div className="flex items-center gap-2 pb-4">
            <div className="size-14 shrink-0 overflow-hidden rounded-full bg-primary/10">
              <UserAvatar seed={friend.avatar || friend.nickname} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium capitalize">
                {friend.nickname}
              </p>
              <p className="truncate text-xs text-muted-foreground capitalize">
                {friend.name}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between py-4">
            <div>
              <Label className="text-primary">Outstanding Balance</Label>
              <p className="text-xs text-muted-foreground">
                {isSettled
                  ? "You're all settled up!"
                  : isReceivable
                    ? `${friend.nickname} owes you`
                    : `You owe ${friend.nickname}`}
              </p>
            </div>

            <p
              className={cn(
                "text-2xl font-semibold tabular-nums",
                isReceivable && "text-teal-700",
                !isReceivable && !isSettled && "text-rose-700"
              )}
            >
              {formatAmount(amount)}
            </p>
          </div>
        </section>
        <section className="relative overflow-hidden rounded-3xl border border-violet-200/50 bg-linear-to-br from-violet-100 via-violet-50 to-indigo-100 p-4 shadow-sm dark:border-white/10 dark:from-violet-950/60 dark:via-[#25194A] dark:to-indigo-950/60">
          <div className="flex items-center gap-4">
            <h3 className="flex-1 font-medium text-primary">
              Select Bill Expense
            </h3>
            {hasTransactions && (
              <>
                <Label htmlFor="all">Check All</Label>
                <Checkbox
                  id="all"
                  disabled={isPending}
                  checked={
                    allSelected ? true : someSelected ? "indeterminate" : false
                  }
                  onCheckedChange={(checked) =>
                    setSelectedBills(() =>
                      checked ? transactions.map((tx) => tx.bill) : []
                    )
                  }
                />
              </>
            )}
          </div>
          {transactions.length === 0 ? (
            <p className="py-5 text-center text-xs text-muted-foreground">
              {!hasTransactions
                ? `You and ${friend.nickname} hasn't made any transactions yet!`
                : `You're all settled up!`}
            </p>
          ) : (
            transactions.map(({ bill }) => {
              return (
                <BillItemCheckbox
                  key={bill.id}
                  bill={bill}
                  userId={user?.uid ?? ""}
                  checked={selectedBills.some((sb) => sb.id === bill.id)}
                  onCheckedChange={(checked) =>
                    setSelectedBills((prev) => {
                      return checked
                        ? [...prev, bill]
                        : prev.filter((p) => p.id !== bill.id)
                    })
                  }
                />
              )
            })
          )}
        </section>
      </main>
      <AnimatePresence>
        {selectedBills.length > 0 && (
          <motion.footer
            key="settle-footer"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{
              duration: 0.25,
              ease: "easeOut",
            }}
            className="sticky bottom-0 mt-auto transition-all"
          >
            <Button
              onClick={onSettleBill}
              type="button"
              className="h-12 w-full rounded-full"
              aria-busy={isPending}
              disabled={isPending}
            >
              {isPending && <SpinnerIcon className="animate-spin" />}
              Settle {formatAmount(settleAmount)}
            </Button>
          </motion.footer>
        )}
      </AnimatePresence>
    </div>
  )
}

export default Settle

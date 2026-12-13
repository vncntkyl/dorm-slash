import { formatAmount, formatDateRange, cn } from "@/lib/utils"
import {
  billCategories,
  splitMethodOptions,
  type BillForm,
} from "@/types/bills"
import type { FriendProfile } from "@/types/user"
import UserAvatar from "../user-avatar"
import { useAuth } from "@/providers/auth-provider"

interface ReviewProps {
  bill: BillForm
  members: FriendProfile[]
}

function Review({ bill, members }: ReviewProps) {
  const { user } = useAuth()

  const isPaidByMe = bill.paid_by_id.trim() === user?.uid
  const category = billCategories.find(
    (category) => category.key === bill.category
  )

  const split = splitMethodOptions.find(
    (method) => method.method === bill.split_method
  )

  const getMember = (id: string) => members.find((member) => member.id === id)

  const currentUserShare =
    bill.members.find((member) => member.id === user?.uid)?.amount ?? 0

  // When you paid the entire bill, the remaining
  // members' shares are owed to you.
  const totalAllocated = bill.members.reduce(
    (total, member) => total + member.amount,
    0
  )

  const yourCredit = isPaidByMe ? bill.amount - currentUserShare : 0

  const otherMembers = bill.members.filter((member) => member.id !== user?.uid)

  return (
    <div className="relative flex flex-col gap-4 rounded-xl border bg-card p-4 shadow">
      {/* BILL DETAILS */}
      <section className="flex flex-col items-center gap-1 text-center">
        <div className="flex size-12 items-center justify-center rounded-full bg-primary/10">
          {category && (
            <category.icon
              weight="duotone"
              className="text-primary"
              size={32}
            />
          )}
        </div>

        <p className="font-semibold capitalize">{bill.name}</p>

        <p className="text-2xl font-bold tabular-nums">
          {formatAmount(bill.amount)}
        </p>

        <p className="text-xs text-muted-foreground">
          {formatDateRange(bill.billing_period.from, bill.billing_period.to)}
        </p>

        <div className="mt-2 flex w-full justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs">
          <span className="text-muted-foreground">Due date</span>
          <span className="font-medium">
            {bill.due_date?.toLocaleDateString("en-PH", {
              month: "short",
              day: "numeric",
              year: "numeric",
            })}
          </span>
        </div>
      </section>

      <div className="border-t" />

      {/* PAYMENT RESPONSIBILITY */}
      <section className="flex flex-col gap-2">
        <p className="text-sm font-semibold">Payment responsibility</p>

        <div
          className={cn(
            "flex items-center gap-3 rounded-lg border p-3",
            isPaidByMe
              ? "border-emerald-500/20 bg-emerald-500/5"
              : "bg-muted/30"
          )}
        >
          <div
            className={cn(
              "flex size-9 shrink-0 items-center justify-center rounded-full",
              isPaidByMe
                ? "bg-emerald-500/10 text-emerald-600"
                : "bg-muted text-muted-foreground"
            )}
          >
            <span className="text-lg">{isPaidByMe ? "✓" : "—"}</span>
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">
              {isPaidByMe ? "You paid for this bill" : "Not paid by you"}
            </p>

            <p className="text-xs text-muted-foreground">
              {isPaidByMe
                ? "You shouldered the entire bill amount."
                : "No payment has been recorded from you."}
            </p>
          </div>

          <span
            className={cn(
              "shrink-0 rounded-full px-2 py-1 text-[10px] font-medium",
              isPaidByMe
                ? "bg-emerald-500/10 text-emerald-600"
                : "bg-muted text-muted-foreground"
            )}
          >
            {isPaidByMe ? "Paid" : "Unpaid"}
          </span>
        </div>
      </section>

      <div className="border-t" />

      {/* SPLIT METHOD */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Split method</p>

          <span className="text-xs text-muted-foreground">
            {bill.members.length} members
          </span>
        </div>

        <div className="flex items-center gap-3 rounded-lg bg-primary/5 p-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            {split && (
              <split.icon weight="duotone" className="text-primary" size={24} />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{split?.label} Split</p>

            <p className="text-xs text-muted-foreground">
              {bill.members.length} members sharing this bill
            </p>
          </div>
        </div>
      </section>

      <div className="border-t" />

      {/* MEMBER DISTRIBUTION */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold">Member distribution</p>

          <span className="text-xs text-muted-foreground">
            Individual share
          </span>
        </div>

        <div className="flex flex-col gap-4">
          {bill.members.map((billMember) => {
            const member = getMember(billMember.id)
            const isCurrentUser = billMember.id === user?.uid

            return (
              <div
                key={billMember.id}
                className="flex items-center justify-between gap-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <div className="size-10 shrink-0 overflow-hidden rounded-full bg-primary/10">
                    {member && (
                      <UserAvatar seed={member.avatar || member.nickname} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">
                      {isCurrentUser
                        ? "You"
                        : (member?.nickname ?? "Unknown member")}
                    </p>

                    <p
                      className={cn(
                        "text-xs",
                        isCurrentUser && isPaidByMe
                          ? "text-emerald-600"
                          : "text-muted-foreground"
                      )}
                    >
                      {isCurrentUser
                        ? isPaidByMe
                          ? "Shouldered the bill"
                          : "Your share"
                        : isPaidByMe
                          ? "Owes you"
                          : "Unpaid share"}
                    </p>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <p className="text-sm font-semibold tabular-nums">
                    {formatAmount(billMember.amount)}
                  </p>

                  <p className="text-xs text-muted-foreground">
                    {bill.amount > 0
                      ? `${((billMember.amount / bill.amount) * 100).toFixed(
                          1
                        )}%`
                      : "0%"}
                  </p>
                </div>
              </div>
            )
          })}
        </div>

        <div className="flex justify-between border-t pt-3 text-sm">
          <span className="text-muted-foreground">Total allocated</span>

          <span className="font-semibold tabular-nums">
            {formatAmount(totalAllocated)}
          </span>
        </div>
      </section>

      <div className="border-t" />

      {/* SETTLEMENT SUMMARY */}
      <section className="flex flex-col gap-3 rounded-lg bg-primary/5 p-3">
        <p className="text-sm font-semibold">
          {isPaidByMe ? "Your settlement summary" : "Your bill summary"}
        </p>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Total bill</span>

          <span className="font-medium">{formatAmount(bill.amount)}</span>
        </div>

        <div className="flex justify-between text-sm">
          <span className="text-muted-foreground">Your allocated share</span>

          <span className="font-medium">{formatAmount(currentUserShare)}</span>
        </div>

        {isPaidByMe && (
          <>
            <div className="border-t" />

            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-sm font-semibold">Others owe you</p>

                <p className="text-xs text-muted-foreground">
                  {otherMembers.length} members
                </p>
              </div>

              <p className="text-xl font-bold text-primary tabular-nums">
                {formatAmount(yourCredit)}
              </p>
            </div>
          </>
        )}

        {!isPaidByMe && (
          <p className="text-xs text-muted-foreground">
            Your allocated share will be settled separately.
          </p>
        )}
      </section>
    </div>
  )
}

export default Review

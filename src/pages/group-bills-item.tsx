import PageHeader from "@/components/page-header"
import { useBill } from "@/hooks/use-transactions"
import { billCategories, splitMethodOptions } from "@/types/bills"
import { useAuth } from "@/providers/auth-provider"
import { formatAmount, formatDateRange } from "@/lib/utils"
import {
  ReceiptIcon,
  CalendarBlankIcon,
  CheckCircleIcon,
  ClockIcon,
  WalletIcon,
  ArrowsLeftRightIcon,
  CaretRightIcon,
} from "@phosphor-icons/react"
import { useMemo } from "react"
import { Link, useNavigate, useParams } from "react-router-dom"
import { Timestamp } from "firebase/firestore"
import { Skeleton } from "@/components/ui/skeleton"
import { useGroup } from "@/hooks/use-connections"
import UserAvatar from "@/components/user-avatar"
import { Button } from "@/components/ui/button"
import { AnimatePresence, motion } from "framer-motion"

function formatDate(value?: Timestamp | Date | null) {
  if (!value) return "—"

  const date = value instanceof Timestamp ? value.toDate() : value

  return date.toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
    year: "numeric",
  })
}

function getMemberPaymentStatus(
  member: {
    id: string
    amount: number
    paid_amount: number
    payment_status: string
    payment_sent: boolean
    payment_received: boolean
  },
  paidById: string | null
) {
  // The person who paid the original bill has already
  // covered their own share.
  if (member.id === paidById) {
    return {
      label: "Paid upfront",
      description: "Paid the original bill",
      color:
        "text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300",
      icon: CheckCircleIcon,
    }
  }

  if (member.paid_amount >= member.amount) {
    return {
      label: "Settled",
      description: "Share fully paid",
      color:
        "text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300",
      icon: CheckCircleIcon,
    }
  }

  if (member.paid_amount > 0) {
    return {
      label: "Partially paid",
      description: "Remaining balance",
      color:
        "text-amber-700 bg-amber-50 dark:bg-amber-500/10 dark:text-amber-300",
      icon: ClockIcon,
    }
  }

  if (member.payment_sent) {
    return {
      label: "Payment sent",
      description: "Waiting for confirmation",
      color: "text-blue-700 bg-blue-50 dark:bg-blue-500/10 dark:text-blue-300",
      icon: ClockIcon,
    }
  }

  if (member.payment_received) {
    return {
      label: "Payment received",
      description: "Awaiting settlement update",
      color:
        "text-emerald-700 bg-emerald-50 dark:bg-emerald-500/10 dark:text-emerald-300",
      icon: CheckCircleIcon,
    }
  }

  return {
    label: "Unpaid",
    description: "Awaiting payment",
    color:
      "text-[#89516C] bg-[#F5EAF0] dark:bg-[#89516C]/20 dark:text-[#E5B4C8]",
    icon: ClockIcon,
  }
}

function GroupBillsItem() {
  const { id: groupId, billId } = useParams()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { data: group } = useGroup(groupId)
  const { data, isLoading, isError } = useBill(groupId, billId)

  const category = useMemo(
    () => billCategories.find((c) => c.key === data?.category),
    [data?.category]
  )
  const splitMethod = useMemo(
    () => splitMethodOptions.find((s) => s.method === data?.split_method),
    [data?.split_method]
  )

  if (isLoading) {
    return (
      <div className="space-y-4">
        <PageHeader header="Bill Information" />
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl bg-muted" />
          <Skeleton className="h-28 rounded-2xl bg-muted" />
          <Skeleton className="h-48 rounded-2xl bg-muted" />
        </div>
      </div>
    )
  }

  if (isError || !data || !group) {
    return (
      <div className="space-y-4">
        <PageHeader header="Bill Information" />
        <div className="rounded-xl border border-dashed bg-card p-8 text-center">
          <ReceiptIcon
            size={36}
            className="mx-auto mb-3 text-muted-foreground"
          />
          <p className="font-medium">Bill not found</p>
          <p className="mt-1 text-sm text-muted-foreground">
            This bill may have been deleted or is unavailable.
          </p>
        </div>
      </div>
    )
  }

  const Icon = category?.icon ?? ReceiptIcon
  const SplitMethodIcon = splitMethod?.icon ?? ArrowsLeftRightIcon

  const payer = group.members.find((member) => member.id === data.paid_by_id)

  const isCurrentUserPayer = data.paid_by_id === user?.uid

  const currentMember = data.members.find((member) => member.id === user?.uid)

  const hasNotPaid =
    currentMember && currentMember.paid_amount < currentMember.amount

  return (
    <div className="relative space-y-6">
      <PageHeader header="Bill Details" />

      <main className="space-y-5">
        {/* Bill Overview */}
        <section className="relative overflow-hidden rounded-2xl border border-violet-200/50 bg-linear-to-br from-violet-100 via-violet-50 to-indigo-100 p-5 shadow-sm dark:border-white/10 dark:from-violet-950/60 dark:via-[#25194A] dark:to-indigo-950/60">
          <div className="pointer-events-none absolute -top-16 -right-12 size-40 rounded-full bg-violet-400/20 blur-3xl" />

          <div className="relative flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="rounded-xl border border-white/50 bg-white/50 p-3 text-violet-700 dark:border-white/10 dark:bg-white/10 dark:text-violet-200">
                <Icon size={26} weight="duotone" />
              </div>

              <div>
                <h2 className="text-lg font-semibold text-violet-950 capitalize dark:text-white">
                  {data.name}
                </h2>
                <p className="text-xs font-medium text-violet-700 dark:text-violet-300">
                  {category?.label ?? data.category}
                </p>
              </div>
            </div>

            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                data.payment_status === "paid"
                  ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300"
              }`}
            >
              {data.payment_status === "paid" ? "Bill paid" : "Unpaid"}
            </span>
          </div>

          <div className="relative mt-7">
            <p className="text-xs font-medium text-violet-800/60 dark:text-violet-200/60">
              Total bill amount
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-violet-950 dark:text-white">
              {formatAmount(data.amount)}
            </h1>
            <div className="mt-4 border-t pt-4">
              <div className="flex items-center gap-3">
                <CalendarBlankIcon
                  size={21}
                  className="text-violet-600"
                  weight="duotone"
                />
                <div className="flex w-full min-w-0 items-center justify-between">
                  <p className="text-xs text-muted-foreground">
                    Billing period
                  </p>
                  <p className="text-sm font-medium">
                    {formatDateRange(
                      data.billing_period.from,
                      data.billing_period.to
                    )}
                  </p>
                </div>
              </div>

              <div className="my-4 border-t" />

              <div className="flex items-center gap-3">
                <ClockIcon
                  size={21}
                  className="text-violet-600"
                  weight="duotone"
                />
                <div className="flex w-full min-w-0 items-center justify-between">
                  <p className="text-xs text-muted-foreground">Due date</p>
                  <p className="text-sm font-medium">
                    {formatDate(data.due_date)}
                  </p>
                </div>
              </div>
              <div className="my-4 border-t" />

              <div className="flex items-center gap-3">
                <SplitMethodIcon
                  size={21}
                  className="text-violet-600"
                  weight="duotone"
                />
                <div className="flex w-full min-w-0 items-center justify-between">
                  <p className="text-xs text-muted-foreground">Split Method</p>
                  <p className="text-sm font-medium">
                    {splitMethod?.label} Split
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
        {/* Payment Information */}
        <section className="space-y-3">
          <h3 className="pl-1 font-semibold">Payment Information</h3>

          <div className="rounded-2xl border bg-card p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-lg bg-violet-100 p-2.5 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
                <WalletIcon size={21} weight="duotone" />
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">Paid by</p>
                <p className="text-sm font-semibold capitalize">
                  {isCurrentUserPayer
                    ? "You"
                    : payer
                      ? payer.nickname
                      : "Not yet paid"}
                </p>
              </div>
              <div className="flex flex-col items-end">
                <span className="font-semibold tabular-nums">
                  {formatAmount(data.paid_amount)}
                </span>
                {data.payment_status === "paid" && (
                  <span className="text-xs font-medium text-emerald-600">
                    Fully paid
                  </span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Member Breakdown */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="pl-1 font-semibold">Member Shares</h3>
            </div>
          </div>

          <div className="divide-y overflow-hidden rounded-2xl border bg-card">
            {data.members.map((member) => {
              const status = getMemberPaymentStatus(member, data.paid_by_id)
              const profile = group.members.find((m) => m.id === member.id)!

              const StatusIcon = status.icon

              const isMe = member.id === user?.uid
              const avatar = profile.avatar.trim().length
                ? profile.avatar.trim()
                : profile.nickname

              const shouldShowCaret =
                (!isMe && payer?.id === user?.uid) ||
                (isMe && payer?.id !== user?.uid)

              

              return (
                <div
                  role="button"
                  onClick={() => {
                    if (shouldShowCaret) {
                      navigate(
                        `/settle/receipt?g=${groupId}&b=${billId}&p=${payer?.id}&r=${member.id}`
                      )
                    }
                  }}
                  key={member.id}
                  className="space-y-3 p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="size-12 rounded-full">
                      <UserAvatar seed={avatar} />
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-semibold capitalize">
                        {isMe ? "You" : profile.nickname}
                        {member.id === data.paid_by_id && (
                          <span className="ml-1.5 text-[10px] font-medium text-violet-600">
                            Payer
                          </span>
                        )}
                      </p>
                      <div
                        className={`mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${status.color}`}
                      >
                        <StatusIcon size={12} weight="bold" />
                        {status.label}
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">
                        {formatAmount(member.amount)}
                      </p>
                    </div>
                    {shouldShowCaret && <CaretRightIcon />}
                  </div>
                </div>
              )
            })}
          </div>
        </section>
      </main>
      <AnimatePresence>
        {hasNotPaid && (
          <motion.footer
            key="settle-footer"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 30 }}
            transition={{
              duration: 0.25,
              ease: "easeOut",
            }}
            className="sticky bottom-0 transition-all"
          >
            <Button className="h-12 w-full rounded-full" asChild>
              <Link to={`/settle?user=${data.paid_by_id}`}>Settle Share</Link>
            </Button>
          </motion.footer>
        )}
      </AnimatePresence>
    </div>
  )
}

export default GroupBillsItem

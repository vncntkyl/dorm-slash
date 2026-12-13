import { formatAmount } from "@/lib/utils"
import type { GroupBalance } from "@/types/bills"
import {
  ArrowDownLeftIcon,
  ArrowUpRightIcon,
  WalletIcon,
} from "@phosphor-icons/react"
import { Card } from "./ui/card"

interface GroupBalanceCardProps {
  groupBalance: Omit<GroupBalance, "group">
}

function GroupBalanceCard({ groupBalance }: GroupBalanceCardProps) {
  const { totalOwed, totalOwedToMe, netBalance } = groupBalance
  const displayedNet = Math.abs(netBalance) < 0.005 ? 0 : netBalance
  const netDescription =
    displayedNet > 0
      ? "Owed to you overall"
      : displayedNet < 0
        ? "You owe overall"
        : "No net balance"

  return (
    <Card className="gap-0 rounded-3xl border border-violet-200/80 py-0 ring-0 dark:border-violet-400/20">
      <div className="relative flex w-full flex-col gap-1 overflow-hidden rounded-t-2xl bg-primary/60 bg-linear-to-br via-chart-4/60 to-primary/80 p-4 backdrop-blur-md">
        <div className="absolute -right-20 -bottom-20 size-50 rounded-full bg-white/20 blur-2xl dark:bg-black/15" />
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg leading-tight font-semibold text-white">
            Your Group Balance
          </h2>
          <span className="text-white grid size-9 shrink-0 place-items-center rounded-xl border border-white/20 bg-white/10">
            <WalletIcon
              aria-hidden="true"
              className="size-5"
              weight="duotone"
            />
          </span>
        </div>
        <dl className="mt-1">
          <dt className="text-xs font-medium text-violet-200">Net balance</dt>
          <dd className="mt-1 text-white text-3xl leading-none font-semibold wrap-anywhere tabular-nums sm:text-4xl">
            {displayedNet > 0 ? "+" : ""}
            {formatAmount(displayedNet)}
          </dd>
        </dl>
        <p className="mt-2 text-sm text-violet-100">{netDescription}</p>
      </div>
      <dl className="grid grid-cols-2 divide-x divide-border bg-violet-50/50 dark:bg-zinc-800">
        <div className="min-w-0 px-4 py-4 sm:px-6">
          <dt className="flex items-center gap-2 text-xs font-medium text-card-foreground sm:text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-rose-100 text-rose-800 dark:bg-rose-400/15 dark:text-rose-200">
              <ArrowUpRightIcon
                aria-hidden="true"
                className="size-3.5"
                weight="bold"
              />
            </span>
            You owe
          </dt>
          <dd className="mt-2 text-lg leading-tight font-semibold tracking-tight wrap-anywhere text-rose-800 tabular-nums sm:text-2xl dark:text-rose-200">
            {formatAmount(totalOwed)}
          </dd>
        </div>
        <div className="min-w-0 px-4 py-4 sm:px-6">
          <dt className="flex items-center gap-2 text-xs font-medium text-card-foreground sm:text-sm">
            <span className="grid size-6 shrink-0 place-items-center rounded-full bg-teal-100 text-teal-800 dark:bg-teal-400/15 dark:text-teal-200">
              <ArrowDownLeftIcon
                aria-hidden="true"
                className="size-3.5"
                weight="bold"
              />
            </span>
            Owed to you
          </dt>
          <dd className="mt-2 text-lg leading-tight font-semibold tracking-tight wrap-anywhere text-teal-800 tabular-nums sm:text-2xl dark:text-teal-200">
            {formatAmount(totalOwedToMe)}
          </dd>
        </div>
      </dl>
    </Card>
  )
}

export default GroupBalanceCard

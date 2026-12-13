import {
  ArrowCounterClockwiseIcon,
  CaretRightIcon,
  CheckCircleIcon,
  CloudXIcon,
  WalletIcon,
} from "@phosphor-icons/react"
import { Button } from "./ui/button"
import { usePersonalBills } from "@/hooks/use-transactions"
import { Skeleton } from "./ui/skeleton"
import { cn, formatAmount } from "@/lib/utils"
import { getPersonalOutstanding } from "@/lib/bills"
import { Link } from "react-router-dom"

function OutstandingCard() {
  const { data, isLoading, isError, refetch } = usePersonalBills()

  if (!data && isLoading) {
    return <Skeleton className="mt-4 h-40 rounded-2xl" />
  }

  if (!data || isError) {
    return (
      <div className="relative mt-4 flex h-45 flex-col items-center justify-center overflow-hidden rounded-2xl border-t border-t-white/40 bg-background/30 bg-linear-to-br to-primary/80 backdrop-blur-md">
        <div className="flex h-full w-full flex-col items-center justify-center gap-1 p-4 backdrop-brightness-50">
          <CloudXIcon className="shrink-0 text-white" size={34} />
          <p className="text-center text-white">
            Sorry, there was an error while retrieving your balances.
          </p>
          <Button
            className="brightness-100"
            variant="outline"
            onClick={() => refetch()}
          >
            <ArrowCounterClockwiseIcon /> Reload
          </Button>
        </div>
      </div>
    )
  }

  const balances = getPersonalOutstanding(data)

  const isSettled = balances.netBalance === 0
  return (
    <div className="relative mt-4 flex w-full flex-col gap-1 overflow-hidden rounded-2xl bg-primary/60 bg-linear-to-br via-chart-4/60 to-primary/80 p-4 backdrop-blur-md">
      <div className="absolute -right-20 -bottom-20 size-50 rounded-full bg-white/20 blur-2xl dark:bg-black/15" />
      <header className="px-1">
        <div className="flex items-center justify-between gap-2 text-xs text-white/70">
          <p>Your Outstanding Balance</p>
          <div className="rounded-full bg-white/10 p-2">
            <WalletIcon weight="duotone" size={20} />
          </div>
        </div>
      </header>
      <main className="px-1 py-2 text-4xl font-medium text-white tabular-nums">
        <div className="flex items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-xs font-medium tracking-wider text-white/70 uppercase">
              Net Balance
            </p>

            {isSettled ? (
              <p className="mt-1 flex items-center gap-1.5 text-lg font-medium text-emerald-200">
                <CheckCircleIcon weight="fill" size={20} />
                You're all settled!
              </p>
            ) : (
              <>
                <p
                  className={cn(
                    "mt-1 text-4xl font-semibold tabular-nums sm:text-4xl"
                  )}
                >
                  {formatAmount(Math.abs(balances.netBalance))}
                </p>

                <p className="mt-1 text-xs text-white/65">Across all groups</p>
              </>
            )}
          </div>

          <Button
            asChild
            variant="secondary"
            className="h-auto shrink-0 gap-2 translate-y-1 rounded-xl border border-white/15 bg-white/30 px-3 py-2.5 text-white shadow-none backdrop-blur-sm hover:bg-white/25 hover:text-white"
          >
            <Link to="/balances">
              <span className="text-xs font-medium">View balances</span>
              <CaretRightIcon weight="bold" size={16} />
            </Link>
          </Button>
        </div>
        {/* <div className="grid grid-cols-2 gap-3">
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
        </div> */}
      </main>
      {/* <footer>
        <Button
          variant="outline"
          className="h-auto w-full shrink-0 gap-2 rounded-xl border border-white/15 bg-white/30 px-3 py-2.5 text-white shadow-none backdrop-blur-sm hover:bg-white/25 hover:text-white"
        >
          <Link to="/balances"  className="flex justify-between w-full">
            <span className="text-xs font-medium">View balances</span>
            <CaretRightIcon weight="bold" size={16} />
          </Link>
        </Button>
      </footer> */}
    </div>
  )
}

export default OutstandingCard

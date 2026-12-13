import BillListItem from "@/components/bills/bill-list-item"
import GroupBalanceCard from "@/components/group-balance-card"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { TabsContent } from "@/components/ui/tabs"
import { useGroupBills } from "@/hooks/use-transactions"
import { getGroupBalance } from "@/lib/bills"
import { useAuth } from "@/providers/auth-provider"
import {
  ArrowsLeftRightIcon,
  CaretRightIcon,
  PlusIcon,
} from "@phosphor-icons/react"
import { useMemo } from "react"
import { Link, useParams } from "react-router-dom"

function GroupOverviewTab() {
  const { user } = useAuth()
  const { id } = useParams()
  const {
    data: bills,
    isLoading,
    isError,
    isFetching,
    refetch,
  } = useGroupBills(id)

  const groupBalance = useMemo(
    () => (user && bills ? getGroupBalance(bills, user.uid) : undefined),
    [bills, user]
  )

  return (
    <TabsContent value="overview" className="flex flex-col gap-4">
      {groupBalance ? (
        <GroupBalanceCard groupBalance={groupBalance} />
      ) : isError ? (
        <Card className="mt-4 min-h-56 items-center justify-center gap-3 rounded-3xl p-5 text-center">
          <h2 className="font-heading text-lg font-semibold">
            Your Group Balance
          </h2>
          <p role="status" className="text-muted-foreground">
            Couldn't load your group balance.
          </p>
          <Button
            variant="outline"
            onClick={() => void refetch()}
            disabled={isFetching}
          >
            {isFetching ? "Retrying…" : "Try again"}
          </Button>
        </Card>
      ) : (
        <div role="status" className="mt-4">
          <span className="sr-only">Loading your group balance</span>
          <Skeleton className="h-56 rounded-3xl motion-reduce:animate-none" />
        </div>
      )}
      <div className="flex gap-4 px-1">
        <Button variant="outline" className="h-12 flex-1 rounded-full" asChild>
          <Link to={`/bills/create?group=${id}`}>
            <PlusIcon />
            Add Bill
          </Link>
        </Button>
        <Button variant="outline" className="h-12 flex-1 rounded-full" asChild>
          <Link
            to={`/groups/${id}/bills`}
            onClick={() => sessionStorage.setItem("t", "unpaid")}
          >
            <ArrowsLeftRightIcon />
            Settle Up
          </Link>
        </Button>
      </div>
      <Card className="relative gap-1 overflow-hidden rounded-2xl border-none! bg-white p-4 py-2 backdrop-blur-xl dark:border-white/10 dark:bg-zinc-800">
        {/* Decorative glow */}
        <CardHeader className="flex items-start justify-between gap-0 px-1 pt-3">
          <div>
            <CardTitle>Recent Bills</CardTitle>
            <CardDescription>Displaying recent bills</CardDescription>
          </div>
          <CardAction>
            <Button asChild className="rounded-full bg-primary/80">
              <Link
                to={`/groups/${id}/bills`}
                className="rounded-full px-3 py-1.5 text-xs font-semibold"
              >
                View All
                <CaretRightIcon />
              </Link>
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="px-0">
          {isLoading ? (
            <p className="text-sm text-muted-foreground">Loading bills...</p>
          ) : bills?.length ? (
            <div className="divide-y-2">
              {bills.slice(0, 5).map((bill) => (
                <BillListItem key={bill.id} bill={bill} userId={user!.uid} />
              ))}
            </div>
          ) : (
            <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
              No active bills. Everyone is all caught up!
            </p>
          )}
        </CardContent>
      </Card>
    </TabsContent>
  )
}

export default GroupOverviewTab

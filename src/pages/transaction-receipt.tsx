import PageHeader from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Skeleton } from "@/components/ui/skeleton"
import UserAvatar from "@/components/user-avatar"
import { useConnections, useGroup } from "@/hooks/use-connections"
import { useBill, useBillPayment } from "@/hooks/use-transactions"
import { formatAmount } from "@/lib/utils"
import { useAuth } from "@/providers/auth-provider"
import { CheckIcon, DotsThreeIcon } from "@phosphor-icons/react"
import { format } from "date-fns"
import { useMemo } from "react"
import { useSearchParams } from "react-router-dom"

function TransactionReceipt() {
  const { profile, user } = useAuth()

  const [searchParams] = useSearchParams()
  const groupId = searchParams.get("g") ?? undefined
  const billId = searchParams.get("b") ?? undefined
  const paidById = searchParams.get("p") ?? undefined
  const payerId = searchParams.get("r") ?? undefined

  const { data: connections = [] } = useConnections(user?.uid)

  const { data: group } = useGroup(groupId)
  const { data: bill } = useBill(groupId, billId)
  const { data: payment, isLoading } = useBillPayment(groupId, billId, payerId)

  const friend = useMemo(() => {
    if (!connections.length || isLoading) return undefined

    if (user?.uid === payerId) {
      return connections.find((c) => c.id === paidById)
    } else {
      return connections.find((c) => c.id === payerId)
    }
  }, [connections, isLoading, user, payerId])

  if (!payment || !bill || !friend || !profile || !group || isLoading) {
    return (
      <div>
        <PageHeader header="" />
        <main className="flex flex-col items-center gap-4">
          <section className="flex flex-col items-center gap-2">
            <Skeleton className="size-20 rounded-full" />
            <Skeleton className="h-6 w-40 rounded-xl" />
          </section>
          <Skeleton className="h-100 w-full rounded-2xl" />
        </main>
      </div>
    )
  }

  if(!isLoading && !payment){
    
  }

  const isReceived = payment.received_by_id !== null
  const Icon = isReceived ? CheckIcon : DotsThreeIcon
  const payer = friend.id === payerId ? friend : profile
  const recipient = profile.id === paidById ? profile : friend
  return (
    <div>
      <PageHeader header="" />
      <main className="flex flex-col items-center gap-4">
        <section className="flex flex-col items-center gap-2">
          <div className="flex size-20 items-center justify-center rounded-full bg-primary shadow-[0_8px_30px_-8px] ring-8 shadow-primary/50 ring-primary/10">
            <Icon weight="bold" size={40} className="text-white" />
          </div>
          <p className="text-lg font-medium text-white tabular-nums text-center">
            {isReceived ? "Transaction Successful" : "Awaiting Payment Confirmation"}
          </p>
          <p className="text-2xl font-medium text-white tabular-nums">
            {formatAmount(payment.amount)}
          </p>
          <Badge>{isReceived ? "Completed" : "Pending"}</Badge>
        </section>
        <Card className="relative w-full gap-1 overflow-hidden rounded-2xl border-none! bg-linear-to-br from-violet-100/90 via-violet-100/70 to-indigo-100/80 p-4 shadow-md shadow-violet-500/5 backdrop-blur-xl dark:border-white/10 dark:from-violet-950/60 dark:via-[#25194A]/80 dark:to-indigo-950/60">
          {/* Decorative glow */}
          <div className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-violet-400/20 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-10 size-36 rounded-full bg-indigo-400/20 blur-3xl" />
          <CardHeader className="px-0">
            <CardTitle>Transaction Details</CardTitle>
            <CardDescription className="sr-only">
              transaction receipt
            </CardDescription>
          </CardHeader>
          <hr />
          <CardContent className="px-0 py-2">
            <div className="flex items-center justify-between">
              <Label className="font-normal">Payer</Label>
              <div className="flex items-center gap-2">
                <div className="size-8">
                  <UserAvatar seed={payer.avatar.trim() || payer.name} />
                </div>
                <div className="leading-none">
                  <p className="font-medium">{payer.name}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label className="font-normal">Recipient</Label>
              <div className="flex items-center gap-2">
                <div className="size-8">
                  <UserAvatar
                    seed={recipient.avatar.trim() || recipient.name}
                  />
                </div>
                <div className="leading-none">
                  <p className="font-medium">{recipient.name}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <Label className="font-normal">Status</Label>
              <p className="font-medium">
                {!isReceived ? "Sent (Awaiting Confirmation)" : "Paid"}
              </p>
            </div>
            <div className="flex items-center justify-between">
              <Label className="font-normal">Bill Record</Label>
              <p className="font-medium">{bill.name}</p>
            </div>
            <div className="flex items-center justify-between">
              <Label className="font-normal">Group</Label>
              <p className="font-medium">{group.name}</p>
            </div>
            <div className="flex items-center justify-between">
              <Label className="font-normal">
                {isReceived ? "Paid On" : "Created On"}
              </Label>
              <p className="font-medium">
                {format(
                  isReceived
                    ? payment.updated_at.toDate()
                    : payment.created_at.toDate(),
                  "PPP"
                )}
              </p>
            </div>
          </CardContent>
          <hr />
          <CardFooter className="px-0 pt-2 opacity-50">
            <div className="flex w-full items-center justify-between">
              <Label>Ref. No.</Label>
              <p>{payment.created_at.toDate().getTime()}</p>
            </div>
          </CardFooter>
        </Card>
        {/* {payment.received_by_id === null && bill.paid_by_id === user?.uid && (
          <Button
            onClick={handleReceivePayment}
            type="button"
            className="h-12 w-full rounded-full"
            disabled={isPending}
          >
            {isPending && <SpinnerIcon className="animate-spin" />}I have
            received the payment
          </Button>
        )} */}
      </main>
    </div>
  )
}

export default TransactionReceipt

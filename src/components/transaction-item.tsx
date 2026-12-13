import { useReadNotification } from "@/hooks/use-activities"
import type { NotificationItem } from "@/lib/activities"
import {
  notificationTypesMap,
  type AppNotificationConfig,
} from "@/lib/notification-service"
import { cn, formatAmount, replacePlaceholders } from "@/lib/utils"
import { useNavigate } from "react-router-dom"
import UserAvatar from "./user-avatar"
import { formatDistanceToNowStrict } from "date-fns"
import { useBill, useBillPayment } from "@/hooks/use-transactions"
import { useMemo } from "react"

interface TransactionItemProps {
  notification: NotificationItem
}
function TransactionItem({ notification }: TransactionItemProps) {
  const { mutate: readNotification } = useReadNotification()
  const navigate = useNavigate()

  const handleReadNotification = (notificationId: string) => {
    readNotification({ notificationId })
  }
  const config = notificationTypesMap.get(notification.type)!
  const Icon = config.icon

  const unread = notification.readAt === null

  return (
    <div
      role="button"
      onClick={() => {
        if (unread) {
          handleReadNotification(notification.id)
        }
        if (config.key === "bill_settled") {
          navigate(`/activities/${notification.id}`)
        } else if (config.key === "bill_created") {
          navigate(notification.url)
        } else if (config.key === "bill_received") {
          navigate(`/activities/${notification.id}`)
        }
      }}
      className={cn(
        "relative flex items-center gap-3 rounded-full bg-white dark:bg-zinc-800 p-3 px-5 pl-4 shadow-sm transition-all active:translate-y-0.5",
        !unread && "brightness-85"
      )}
    >
      <div className="relative rounded-full bg-primary/10 p-2">
        <UserAvatar
          seed={notification.userAvatar || notification.userName}
          className="size-10"
        />
        <div className="absolute right-0 bottom-0 rounded-full bg-violet-100 p-1">
          <Icon
            aria-hidden="true"
            className="size-4 shrink-0 text-primary"
            weight="duotone"
          />
        </div>
      </div>
      {notification.type === "bill_settled" ? (
        <SettleBillTransaction notification={notification} config={config} />
      ) : notification.type === "bill_created" ? (
        <CreateBillTransaction notification={notification} config={config} />
      ) : (
        <CreateBillTransaction notification={notification} config={config} />
      )}
      {unread && <div className="size-3 rounded-full bg-primary" />}
    </div>
  )
}

function SettleBillTransaction({
  notification,
  config,
}: {
  notification: NotificationItem
  config: AppNotificationConfig
}) {
  const [, groupId, , billId] = notification.url.split("/").slice(1)

  const { data: bill } = useBill(groupId, billId)
  const { data, isLoading } = useBillPayment(
    groupId,
    billId,
    notification.userId
  )
  const title = replacePlaceholders(config.body, notification.params)

  const message = useMemo(() => {
    if (!data || !bill || isLoading) return title

    return `${notification.userName} paid you ${formatAmount(data.amount)} for "${bill.name}" bill.`
  }, [data, bill, isLoading])
  return (
    <>
      <div className="min-w-0 flex-1 tabular-nums">
        <p className="text-sm leading-tight font-medium">{message}</p>
        <p className="text-xs text-muted-foreground">
          {formatDistanceToNowStrict(notification.createdAt.toDate())} ago
        </p>
      </div>
    </>
  )
}

function CreateBillTransaction({
  notification,
  config,
}: {
  notification: NotificationItem
  config: AppNotificationConfig
}) {
  //   const [, groupId, , billId] = notification.url.split("/").slice(1)

  //   const { data } = useBill(groupId, billId)
  //   console.log(data)
  const title = replacePlaceholders(config.body, notification.params)
  return (
    <>
      <div className="min-w-0 flex-1 tabular-nums">
        <p className="text-sm font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">
          {formatDistanceToNowStrict(notification.createdAt.toDate())} ago
        </p>
      </div>
    </>
  )
}

export default TransactionItem

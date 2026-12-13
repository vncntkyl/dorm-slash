import { TabsContent } from "@/components/ui/tabs"
import UserAvatar from "@/components/user-avatar"
import { useNotifications, useReadNotification } from "@/hooks/use-activities"
import { notificationTypesMap } from "@/lib/notification-service"
import { cn, replacePlaceholders } from "@/lib/utils"
import { formatDistanceToNowStrict } from "date-fns"
import { useEffect, useMemo } from "react"
import { useNavigate } from "react-router-dom"

interface NotificationsActivityTabProps {
  setCount: (count: number) => void
}

function NotificationsActivityTab({ setCount }: NotificationsActivityTabProps) {
  const { data: notifications = [], isLoading } = useNotifications()
  const { mutate: readNotification } = useReadNotification()
  const navigate = useNavigate()

  const activities = useMemo(() => {
    if (!notifications.length || isLoading) return []

    return notifications.filter(
      (notification) => !notification.type.startsWith("bill")
    )
  }, [notifications, isLoading])
  useEffect(() => {
    if (!activities.length || isLoading) return

    const unreadNotifications = activities.filter((notification) => {
      return notification.readAt === null
    })
    setCount(unreadNotifications.length)
  }, [activities, isLoading])

  const handleReadNotification = (notificationId: string) => {
    readNotification({ notificationId })
  }
  return (
    <TabsContent value="notifications" className="space-y-2">
      {activities.map((notification) => {
        const config = notificationTypesMap.get(notification.type)!
        const Icon = config.icon

        const body = replacePlaceholders(config.body, notification.params)
        const unread = notification.readAt === null
        return (
          <div
            role="button"
            key={notification.id}
            onClick={() => {
              if (unread) {
                handleReadNotification(notification.id)
              }
              navigate(notification.url)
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
            <div className="min-w-0 flex-1 truncate tabular-nums">
              <p className="text-sm font-medium">{config.title}</p>
              <p className="line-clamp-1 text-xs whitespace-break-spaces">
                {body}
              </p>
              <p className="text-xs text-muted-foreground">
                {formatDistanceToNowStrict(notification.createdAt.toDate())} ago
              </p>
            </div>
            {/* <Button className="" size="icon-sm" variant="ghost">
              <DotsThreeVerticalIcon />
            </Button> */}
            {unread && <div className="size-3 rounded-full bg-primary" />}
          </div>
        )
      })}
    </TabsContent>
  )
}

export default NotificationsActivityTab

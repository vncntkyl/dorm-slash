import { Link, useLocation } from "react-router-dom"
import { Button } from "./ui/button"
import { BellIcon } from "@phosphor-icons/react"
import { useNotifications } from "@/hooks/use-activities"
import { useMemo } from "react"

function NotificationBell() {
  const { data: notifications = [], isLoading } = useNotifications()
  const location = useLocation()
  const hasNotification = useMemo(() => {
    if (!notifications.length || isLoading) return false

    const unreadNotifications = notifications.filter((notification) => {
      return notification.readAt === null
    })
    return unreadNotifications.length > 0
  }, [notifications, isLoading])
  return (
    <Button
      asChild
      className="absolute top-5 right-4 z-20 bg-white dark:bg-zinc-600 rounded-full border"
      size="icon-lg"
      variant="ghost"
    >
      <Link to="/activities" state={{ from: location.pathname }}>
        <BellIcon weight="bold" className="size-4.5 text-zinc-800" />
        {hasNotification && (
          <div className="absolute top-2 right-2 size-2.5 rounded-full bg-rose-600" />
        )}
      </Link>
    </Button>
  )
}

export default NotificationBell

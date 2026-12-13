import { useEffect } from "react"
import { getMessaging, onMessage, isSupported } from "firebase/messaging"
import { toast } from "sonner"
import { app } from "@/firebase"

export function useForegroundNotifications() {
  useEffect(() => {
    let unsubscribe: (() => void) | undefined

    async function setup() {
      if (!(await isSupported())) return

      const messaging = getMessaging(app)

      unsubscribe = onMessage(messaging, (payload) => {
        const title = payload.notification?.title ?? "DormSplit"
        const body =
          payload.notification?.body ?? "You have a new notification."

        toast(title, {
          description: body,
        })
      })
    }

    setup()

    return () => unsubscribe?.()
  }, [])
}

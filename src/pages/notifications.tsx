import { Card, CardContent } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { BellRingingIcon } from "@phosphor-icons/react"
import { useEffect, useId, useState } from "react"
import PageHeader from "@/components/page-header"
import {
  checkDeviceRegistration,
  registerNotifications,
  unregisterNotifications,
} from "@/lib/notifications"
import { toast } from "sonner"
import { isSupported } from "firebase/messaging"

function Notifications() {
  const notificationId = useId()

  const [enabled, setEnabled] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true

    async function initialize() {
      try {
        const supported = await isSupported()

        if (!supported || !("Notification" in window)) return

        // Browser permission alone does not mean FCM is registered.
        if (Notification.permission !== "granted") return

        // Check whether the current device has an existing FCM registration.
        // Implement this using your existing Firebase installation ID
        // and Firestore pushDevices document.
        const isRegistered = await checkDeviceRegistration()

        if (mounted) {
          setEnabled(isRegistered)
        }
      } catch (error) {
        console.error("Unable to check notification status:", error)
      } finally {
        if (mounted) setLoading(false)
      }
    }

    initialize()

    return () => {
      mounted = false
    }
  }, [])

  const handleChange = async (checked: boolean) => {
    setLoading(true)

    try {
      if (checked) {
        if (!("Notification" in window)) {
          throw new Error("Notifications are not supported by this browser.")
        }

        if (Notification.permission === "denied") {
          throw new Error(
            "Notifications are blocked. Please enable them in your browser settings."
          )
        }

        await registerNotifications(true)
        setEnabled(true)
        toast.success("Notifications enabled!")
      } else {
        await unregisterNotifications()
        setEnabled(false)
        toast.success(
          "Notifications disabled! Enable to receive updates again."
        )
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Unable to toggle notifications."
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-full w-full flex-col items-center pb-4">
      <PageHeader header="Notifications" />

      <main className="w-full pt-2">
        <Card className="w-full max-w-lg shrink-0 gap-4 rounded-full border-t border-white/30 bg-card/75 py-5 shadow-md ring-0 backdrop-blur-xl">
          <CardContent className="flex w-full flex-row items-center justify-between">
            <Label
              htmlFor={notificationId}
              className="flex cursor-pointer items-center gap-2"
            >
              <div className="rounded-full bg-primary/20 p-2.5">
                <BellRingingIcon
                  weight="duotone"
                  size={24}
                  className="text-primary dark:text-white"
                />
              </div>

              <div>
                <p className="leading-snug">Enable Notifications</p>
                <p
                  id={`${notificationId}-description`}
                  className="font-normal text-muted-foreground"
                >
                  Enable notifications to receive app updates.
                </p>
              </div>
            </Label>

            <Switch
              id={notificationId}
              aria-describedby={`${notificationId}-description`}
              size="lg"
              checked={enabled}
              disabled={loading}
              onCheckedChange={handleChange}
            />
          </CardContent>
        </Card>
      </main>
    </div>
  )
}

export default Notifications

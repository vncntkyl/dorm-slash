import { AuthProvider } from "@/providers/auth-provider"
import { useLocation, useNavigation, useOutlet } from "react-router-dom"
import AppLoader from "@/components/app-loader"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { useEffect } from "react"
import { listenForNotifications } from "@/lib/notifications"
import { toast } from "sonner"

export default function RootLayout() {
  const outlet = useOutlet()
  const navigation = useNavigation()
  const { pathname } = useLocation()
  const registration = pathname === "/signup" || pathname === "/register"
  const pageKey = registration
    ? "registration"
    : pathname === "/" || pathname === "/login"
      ? "welcome-login"
      : "app"
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    const unsubscribe = listenForNotifications((payload) => {
      console.log("Foreground notification:", payload)

      toast.info(payload.notification?.title ?? "DormSplit", {
        description: payload.notification?.body,
        duration: 3000
      })
    })

    return unsubscribe
  }, [])
  return (
    <AuthProvider>
      {navigation.state !== "idle" && (
        <AppLoader message="Opening your page..." />
      )}
      <div className="min-h-dvh bg-violet-50">
        <div className="relative mx-auto min-h-dvh w-full max-w-3xl overflow-x-clip bg-background">
          <AnimatePresence mode="popLayout">
            {pageKey === "app" ? (
              <div key="app" className="h-dvh w-full overflow-hidden">
                {outlet}
              </div>
            ) : (
              <motion.div
                key={pageKey}
                initial={{
                  opacity: 0,
                  x: !reducedMotion && registration ? 32 : 0,
                }}
                animate={{ opacity: 1, x: 0 }}
                exit={{
                  opacity: 0,
                  x: !reducedMotion && registration ? 32 : 0,
                }}
                transition={{
                  duration: reducedMotion ? 0 : 0.4,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="w-full"
              >
                {outlet}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </AuthProvider>
  )
}

import {
  HandCoinsIcon,
  HouseIcon,
  UserIcon,
  UserListIcon,
  UsersFourIcon,
} from "@phosphor-icons/react"
import { cn } from "cn"
import { matchPath, NavLink, useLocation, useOutlet } from "react-router-dom"
import {
  AnimatePresence,
  LayoutGroup,
  motion,
  useReducedMotion,
} from "framer-motion"
import { useId, useLayoutEffect, useRef, useState } from "react"
import PendingInviteDialog from "@/components/pending-invite-dialog"
import Toolbar from "@/components/toolbar"
import { ToolbarProvider } from "@/providers/toolbar-provider"
import SendInviteDialog from "@/components/send-invite-dialog"
import { useSwipeNavigation } from "@/hooks/use-swipe-navigation"
import NotificationBell from "@/components/notification-bell"

const links = [
  { to: "/home", label: "Home", icon: HouseIcon },
  { to: "/balances", label: "Balances", icon: HandCoinsIcon },
  { to: "/groups", label: "Groups", icon: UsersFourIcon },
  { to: "/friends", label: "Friends", icon: UserListIcon },
  { to: "/profile", label: "Profile", icon: UserIcon },
]
function AppLayout() {
  const navigationId = useId()
  const reducedMotion = useReducedMotion()
  const { pathname } = useLocation()
  const outlet = useOutlet()
  const activeIndex = links.findIndex(
    ({ to }) => pathname === to || pathname.startsWith(`${to}/`)
  )
  const depth = pathname.split("/").filter(Boolean).length
  const [navigation, setNavigation] = useState({
    pathname,
    index: activeIndex,
    depth,
    direction: 0,
  })
  const layoutRef = useRef<HTMLDivElement>(null)

  const [dockElement, setDockElement] = useState<HTMLDivElement | null>(null)
  const swipeHandlers = useSwipeNavigation({
    activeIndex,
    links,
    totalPages: links.length,
  })

  useLayoutEffect(() => {
    if (!dockElement) return

    const updateClearance = () => {
      layoutRef.current?.style.setProperty(
        "--dock-clearance",
        `${dockElement.getBoundingClientRect().height + 20}px`
      )
    }

    updateClearance()

    const observer = new ResizeObserver(updateClearance)
    observer.observe(dockElement)

    return () => observer.disconnect()
  }, [dockElement])

  // Track committed route changes, including browser Back/Forward and programmatic navigation.
  if (navigation.pathname !== pathname) {
    setNavigation({
      pathname,
      index: activeIndex,
      depth,
      direction:
        pathname === "/bills/create" || pathname === "/activities"
          ? 2
          : navigation.pathname === "/bills/create" ||
              navigation.pathname === "/activities"
            ? -2
            : activeIndex < 0
              ? 1
              : navigation.index < 0
                ? -1
                : activeIndex === navigation.index
                  ? Math.sign(depth - navigation.depth)
                  : Math.sign(activeIndex - navigation.index),
    })
  }

  const direction = reducedMotion ? 0 : navigation.direction
  const hasDock =
    !/bills|create|activities|settle/.test(pathname) &&
    !matchPath("/balances/:friendId", pathname)
  const canSwipe = activeIndex >= 0
  const hasToolbar =
    !pathname.includes("profile") &&
    !matchPath("/balances/:friendId", pathname) &&
    !matchPath("/groups/:id", pathname)
  return (
    <ToolbarProvider>
      <div
        ref={layoutRef}
        className="relative flex h-dvh w-full flex-col overflow-hidden bg-zinc-100 dark:bg-zinc-900"
      >
        {hasDock && hasToolbar && <NotificationBell />}
        <PendingInviteDialog />
        <SendInviteDialog />
        {/* <div className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-violet-100/50 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-16 -left-16 size-50 rounded-full bg-violet-400/50 blur-3xl" /> */}
        <main className="grid min-h-0 min-w-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden *:min-h-0 *:min-w-0">
          <div
            className="relative min-h-0 min-w-0 overflow-hidden"
            {...(canSwipe ? swipeHandlers : {})}
          >
            <AnimatePresence initial={false} custom={direction} mode="sync">
              <motion.div
                key={pathname}
                custom={direction}
                variants={{
                  enter: (value: number) =>
                    Math.abs(value) === 2
                      ? { y: `${value * 50}%` }
                      : { x: `${value * 100}%` },
                  center: { x: 0, y: 0 },
                  exit: (value: number) =>
                    Math.abs(value) === 2
                      ? { y: `${value * -50}%` }
                      : { x: `${value * -100}%` },
                }}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{
                  duration: reducedMotion ? 0 : 0.32,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={cn(
                  "absolute inset-0 min-h-0 min-w-0 overflow-y-auto overscroll-y-contain p-5",
                  hasDock
                    ? "scroll-pb-(--dock-clearance,12rem) pb-(--dock-clearance,12rem)"
                    : ""
                )}
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
        <AnimatePresence initial={false}>
          {hasDock && (
            <motion.div
              key="app-dock"
              ref={setDockElement}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 32 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : 32 }}
              transition={{
                duration: reducedMotion ? 0 : 0.24,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-4 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
            >
              <div className="w-full px-5 [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
                <AnimatePresence initial={false}>
                  {hasToolbar && <Toolbar key="toolbar" />}
                </AnimatePresence>
              </div>
              <LayoutGroup id={navigationId}>
                <nav
                  aria-label="Main navigation"
                  className="pointer-events-auto relative flex w-[93%] max-w-lg shrink-0 gap-1 self-center rounded-full border-t border-t-white/30 bg-card p-2 shadow-lg backdrop-blur-sm"
                >
                  {links.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      className={({ isActive }) =>
                        cn(
                          "relative isolate flex min-w-0 flex-1 flex-col items-center gap-1 rounded-full py-3 text-center text-[11px] font-medium transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
                          isActive
                            ? "text-primary-foreground"
                            : "text-muted-foreground hover:bg-primary/5 hover:text-primary"
                        )
                      }
                    >
                      {({ isActive }) => (
                        <>
                          {isActive && (
                            <motion.span
                              layoutId="active-nav-pill"
                              initial={false}
                              transition={
                                reducedMotion
                                  ? { duration: 0 }
                                  : {
                                      type: "spring",
                                      stiffness: 420,
                                      damping: 36,
                                    }
                              }
                              className="absolute inset-0 -z-10 rounded-full bg-linear-to-br from-primary/60 to-chart-4/50 shadow-md ring-1 shadow-primary/25 ring-white/15"
                              aria-hidden="true"
                            />
                          )}
                          <Icon
                            size={18}
                            weight={isActive ? "fill" : "regular"}
                            aria-hidden="true"
                          />
                          <span>{label}</span>
                        </>
                      )}
                    </NavLink>
                  ))}
                </nav>
              </LayoutGroup>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ToolbarProvider>
  )
}

export default AppLayout

import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Link, useLocation, useOutlet } from "react-router-dom"
import { useEffect, useRef, useState } from "react"

export default function AuthLayout() {
  const { pathname } = useLocation()
  const outlet = useOutlet()
  const expanded = pathname === "/login"
  const reducedMotion = useReducedMotion()
  const frame = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(() => window.innerHeight)

  useEffect(() => {
    const element = frame.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setHeight(entry.contentRect.height)
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <div
      ref={frame}
      className="relative isolate h-dvh overflow-hidden bg-linear-to-b from-primary to-chart-1"
    >
      <motion.header
        initial={{ opacity: 0, y: reducedMotion ? 0 : 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reducedMotion ? 0 : 0.5 }}
        className="absolute inset-x-0 top-0 px-7 pt-10 text-primary-foreground sm:px-12"
      >
        <Link
          to="/"
          className="font-heading text-2xl font-semibold tracking-tight"
        >
          <img src="/dormsplit-logo-white.svg" alt="DormSplit" className="w-full max-w-40" />
        </Link>
        <motion.div
          initial={{ opacity: 0, y: reducedMotion ? 0 : 20 }}
          animate={{ opacity: expanded ? 0 : 1, y: expanded ? -20 : 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.4 }}
          className="mt-8 max-w-sm pb-12"
          aria-hidden={expanded}
        >
          <p className="text-xs font-medium tracking-[0.2em] uppercase opacity-75">
            Bills management with ease
          </p>
          <h1 className="mt-4 font-heading text-4xl leading-tight font-semibold tracking-tight">
            Manage dormitory bills with
            <br />
            your roomates.
          </h1>
        </motion.div>
      </motion.header>
      <motion.section
        initial={
          reducedMotion
            ? false
            : {
                top: height,
                opacity: 0,
                borderTopLeftRadius: 40,
                borderTopRightRadius: 40,
              }
        }
        animate={{
          opacity: 1,
          top: expanded
            ? Math.min(height * 0.18, 120)
            : Math.max(height * 0.38, height - 300),
          borderTopLeftRadius: expanded ? 24 : 40,
          borderTopRightRadius: expanded ? 24 : 40,
        }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { duration: 0.55, ease: [0.22, 1, 0.36, 1] }
        }
        className="absolute inset-x-0 bottom-0 z-10 flex flex-col overflow-hidden bg-background shadow-2xl"
        aria-label={expanded ? "Log in" : "Welcome"}
      >
        <div
          aria-hidden="true"
          className="mx-auto mt-4 mb-8 h-1.5 w-12 shrink-0 rounded-full bg-muted"
        />
        <div className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-7 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-12">
          <AnimatePresence mode="popLayout">
            <motion.div
              key={pathname}
              initial={{ opacity: 0, y: reducedMotion ? 0 : 16 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: reducedMotion ? 0 : -8 }}
              transition={{ duration: reducedMotion ? 0 : 0.22 }}
              className="w-full"
            >
              {outlet}
            </motion.div>
          </AnimatePresence>
        </div>
      </motion.section>
    </div>
  )
}

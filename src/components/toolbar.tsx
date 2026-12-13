import { Link, useLocation, useParams } from "react-router-dom"
import { PlusIcon } from "@phosphor-icons/react"
import {
  AnimatePresence,
  motion,
  useIsPresent,
  useReducedMotion,
} from "framer-motion"
import { Button } from "@/components/ui/button"
import {
  useToolbarActions,
  type ToolbarAction,
} from "@/providers/toolbar-provider"

function ToolbarActionButton({ action }: { action: ToolbarAction }) {
  const Icon = action.icon

  const content = (
    <>
      <Icon className="size-5 shrink-0" />
      <span>{action.label}</span>
    </>
  )

  if (action.type === "link") {
    // A disabled link is rendered as a disabled button.
    if (action.disabled) {
      return (
        <Button variant="outline" size="lg" className="rounded-full" disabled>
          {content}
        </Button>
      )
    }

    return (
      <Button variant="outline" size="lg" className="rounded-full" asChild>
        <Link to={action.to}>{content}</Link>
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="outline"
      className="rounded-full"
      size="lg"
      disabled={action.disabled}
      onClick={action.onClick}
    >
      {content}
    </Button>
  )
}

function AnimatedToolbarAction({ action }: { action: ToolbarAction }) {
  const isPresent = useIsPresent()
  const reducedMotion = useReducedMotion()

  return (
    <motion.div
      initial={{
        opacity: 0,
        height: 0,
        marginBottom: 0,
        y: reducedMotion ? 0 : 48,
      }}
      animate={{ opacity: 1, height: "auto", marginBottom: 8, y: 0 }}
      exit={{
        opacity: 0,
        height: 0,
        marginBottom: 0,
        y: reducedMotion ? 0 : 48,
      }}
      transition={{
        duration: reducedMotion ? 0 : 0.22,
        ease: [0.22, 1, 0.36, 1],
      }}
      className="relative z-0 shrink-0"
      inert={!isPresent}
    >
      <ToolbarActionButton action={action} />
    </motion.div>
  )
}

export default function Toolbar() {
  const pageActions = useToolbarActions()
  const isPresent = useIsPresent()
  const reducedMotion = useReducedMotion()
  const { pathname } = useLocation()
  const { id } = useParams()

  const hasNoCreateBill = !(pathname.includes("groups") && id)
  return (
    <motion.footer
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reducedMotion ? 0 : 0.18 }}
      className="flex flex-col gap-4"
      inert={!isPresent}
    >
      <nav
        aria-label="Page actions"
        className="relative isolate flex max-w-md flex-col items-end justify-end"
      >
        <AnimatePresence>
          {pageActions.map((action) => (
            <AnimatedToolbarAction key={action.id} action={action} />
          ))}
        </AnimatePresence>
        <AnimatePresence>
          {hasNoCreateBill && (
            <motion.div
              initial={{
                opacity: 0,
                height: 0,
                marginBottom: 0,
                y: reducedMotion ? 0 : 48,
              }}
              animate={{ opacity: 1, height: "auto", marginBottom: 8, y: 0 }}
              exit={{
                opacity: 0,
                height: 0,
                marginBottom: 0,
                y: reducedMotion ? 0 : 48,
              }}
              transition={{
                duration: reducedMotion ? 0 : 0.22,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="relative z-0 shrink-0"
              inert={!isPresent}
            >
              <Button
                type="button"
                className="relative z-10 rounded-full pr-3.5"
                size="lg"
                asChild
              >
                <Link to="/bills/create">
                  <PlusIcon />
                  Add Bill
                </Link>
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>
    </motion.footer>
  )
}

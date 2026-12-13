import {
  createContext,
  useContext,
  useLayoutEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react"
import type { Icon } from "@phosphor-icons/react"
import { useIsPresent } from "framer-motion"

type ActionBase = {
  id: string
  label: string
  icon: Icon
  disabled?: boolean
}

export type ToolbarAction =
  | (ActionBase & {
      type: "link"
      to: string
    })
  | (ActionBase & {
      type: "button"
      onClick: () => void
    })

const ActionsContext = createContext<ToolbarAction[] | undefined>(undefined)

const SetActionsContext = createContext<
  Dispatch<SetStateAction<ToolbarAction[]>> | undefined
>(undefined)

export function ToolbarProvider({ children }: { children: ReactNode }) {
  const [actions, setActions] = useState<ToolbarAction[]>([])

  return (
    <SetActionsContext.Provider value={setActions}>
      <ActionsContext.Provider value={actions}>
        {children}
      </ActionsContext.Provider>
    </SetActionsContext.Provider>
  )
}

export function useToolbarActions() {
  const context = useContext(ActionsContext)

  if (context === undefined) {
    throw new Error("useToolbarActions must be used inside ToolbarProvider")
  }

  return context
}

// Call this once in the active page to register its actions.
export function usePageActions(actions: ToolbarAction[]) {
  const setActions = useContext(SetActionsContext)
  const isPresent = useIsPresent()

  if (setActions === undefined) {
    throw new Error("usePageActions must be used inside ToolbarProvider")
  }

  useLayoutEffect(() => {
    // Exiting routes remain mounted for their page animation, but no longer
    // own the toolbar. Register before paint to avoid a frame of stale actions.
    if (!isPresent) return

    setActions(actions)

    return () => {
      // An outgoing page must not clear a newer page's registration.
      setActions((current) => (current === actions ? [] : current))
    }
  }, [actions, isPresent, setActions])
}

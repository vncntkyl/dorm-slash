import type { Icon } from "@phosphor-icons/react"
import { useCallback, useRef } from "react"
import { useLocation, useNavigate } from "react-router-dom"

export interface Link {
  to: string
  label: string
  icon: Icon
}

interface SwipeNavigationOptions {
  activeIndex: number
  links: Link[]
  totalPages: number
  threshold?: number
}

export function useSwipeNavigation({
  activeIndex,
  totalPages,
  links,
  threshold = 80,
}: SwipeNavigationOptions) {
  const navigate = useNavigate()
  const location = useLocation()

  const touchStart = useRef<{ x: number; y: number } | null>(null)

  const isMainPage = links.some(({ to }) => location.pathname === to)

  const onTouchStart = useCallback((event: React.TouchEvent) => {
    const target = event.target as HTMLElement

    if (
      target.closest(
        "input, textarea, select, button, a, [role='dialog'], [data-no-swipe]"
      )
    ) {
      touchStart.current = null
      return
    }

    const touch = event.touches[0]

    touchStart.current = {
      x: touch.clientX,
      y: touch.clientY,
    }
  }, [])

  const onTouchEnd = useCallback(
    (event: React.TouchEvent) => {
      if (!touchStart.current) return

      const touch = event.changedTouches[0]
      const deltaX = touch.clientX - touchStart.current.x
      const deltaY = touch.clientY - touchStart.current.y

      touchStart.current = null

      if (Math.abs(deltaX) < threshold) return
      if (Math.abs(deltaY) > Math.abs(deltaX)) return

      // Swipe right
      if (deltaX > 0) {
        if (!isMainPage) {
          navigate(-1)
          sessionStorage.removeItem("t")
        } else if (activeIndex > 0) {
          navigate(links[activeIndex - 1].to)
        }
      }

      // Swipe left: only between main tabs
      if (deltaX < 0 && isMainPage) {
        if (activeIndex < totalPages - 1) {
          navigate(links[activeIndex + 1].to)
        }
      }
    },
    [activeIndex, totalPages, threshold, isMainPage, navigate]
  )

  return { onTouchStart, onTouchEnd }
}

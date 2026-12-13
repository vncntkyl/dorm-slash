import { useEffect, useRef } from "react"
import { isRouteErrorResponse, useRouteError } from "react-router-dom"
import {
  CaretLeftIcon,
  ArrowClockwiseIcon,
  HouseIcon,
  DoorOpenIcon,
} from "@phosphor-icons/react"
import { Button } from "@/components/ui/button"

export default function RouteErrorPage({
  notFound = false,
}: {
  notFound?: boolean
}) {
  const error = useRouteError()
  const missing =
    notFound || (isRouteErrorResponse(error) && error.status === 404)
  const heading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  return (
    <main className="flex min-h-dvh items-center justify-center bg-linear-to-br from-primary/15 via-background to-secondary px-6 py-12">
      <div className="w-full max-w-md text-center">
        <a
          href="/"
          className="font-heading text-xl font-semibold tracking-tight text-primary"
        >
          Dorm Split
        </a>
        <div
          aria-hidden="true"
          className="relative mx-auto mt-12 mb-8 grid size-28 place-items-center rounded-4xl border border-primary/15 bg-primary/10"
        >
          <DoorOpenIcon size={48} weight="duotone" className="text-primary" />
          <span className="absolute -right-3 -bottom-2 rounded-full border border-border bg-background px-3 py-1 text-xs font-semibold text-primary shadow-sm">
            {missing ? "404" : "Oops"}
          </span>
        </div>
        <p className="text-xs font-medium tracking-[0.18em] text-primary uppercase">
          {missing ? "A little off course" : "An unexpected interruption"}
        </p>
        <h1
          ref={heading}
          tabIndex={-1}
          className="mt-3 font-heading text-4xl font-semibold tracking-tight outline-none"
        >
          {missing ? "This room doesn't exist." : "Something went wrong."}
        </h1>
        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
          {missing
            ? "The page you're looking for may have moved, or the link might be incorrect. Let's get you back home."
            : "We couldn't open this page. Try reloading, or head back home and give it another go."}
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Button asChild>
            <a href="/">
              <HouseIcon aria-hidden="true" />
              Back to home
            </a>
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (!missing) window.location.reload()
              else if (window.history.length > 1) window.history.back()
              else window.location.assign("/")
            }}
          >
            {missing ? (
              <CaretLeftIcon aria-hidden="true" />
            ) : (
              <ArrowClockwiseIcon aria-hidden="true" />
            )}
            {missing ? "Go back" : "Try again"}
          </Button>
        </div>
      </div>
    </main>
  )
}

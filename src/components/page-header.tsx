import type { ReactNode } from "react"
import NavigateBack from "./navigate-back"

interface PageHeaderProps {
  to?: string
  label?: string
  replace?: boolean
  header: string
  description?: string
  children?: ReactNode
}
function PageHeader({
  children,
  header,
  description,
  ...navProps
}: PageHeaderProps) {
  return (
    <header className="relative flex w-full shrink-0 flex-col items-start font-heading text-2xl font-semibold tracking-tight">
      <NavigateBack {...navProps} />
      <div className="absolute top-0 left-1/2 -translate-x-1/2">
        <p className="text-2xl leading-tight capitalize">{header}</p>
        {description && (
          <p className="text-center text-sm leading-none font-normal text-white/70">
            {description}
          </p>
        )}
      </div>
      {children}
    </header>
  )
}

export default PageHeader

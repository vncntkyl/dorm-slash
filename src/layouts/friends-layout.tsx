import { Outlet } from "react-router-dom"

function FriendsLayout() {
  return (
    <div className="flex h-full min-h-0 flex-col gap-6">
      <header className="flex shrink-0 items-center justify-between gap-4 text-primary-foreground">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Friends
          </h1>
          <p className="mt-1 text-sm text-primary-foreground/70">
            Your people, all in one place.
          </p>
        </div>
      </header>
      <Outlet />
    </div>
  )
}

export default FriendsLayout

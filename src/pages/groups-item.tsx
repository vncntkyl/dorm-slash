import GroupInviteDialog from "@/components/group-invite-dialog"
import { Button } from "@/components/ui/button"
import { useGroup } from "@/hooks/use-connections"
import GroupTabs from "@/layouts/group-tabs"
import { CaretLeftIcon, GearSixIcon } from "@phosphor-icons/react"
import { Link, Navigate, useParams } from "react-router-dom"

function GroupsItem() {
  const { id } = useParams()
  const { data, isLoading, isError, error } = useGroup(id)

  if (!id) {
    return <Navigate to="/groups" replace />
  }
  if (!data && isLoading) {
    return <div>Loading group info...</div>
  }
  if (!data || isError) {
    return <div>{error?.message}</div>
  }
  return (
    <div className="flex min-h-full w-full flex-col items-center gap-4 pb-4">
      <header className="flex w-full shrink-0 flex-col items-start font-heading tracking-tight text-foreground">
        <div className="flex w-full items-center justify-between">
          <Button asChild variant="ghost" aria-label="Back to Groups">
            <Link to="/groups">
              <CaretLeftIcon />
              <p>Back to Groups</p>
            </Link>
          </Button>
          <Button variant="ghost" size="icon" disabled asChild>
            <GearSixIcon weight="duotone" className="size-7" />
            {/* <Link to={`/groups/${id}/settings`} aria-disabled>
            </Link> */}
          </Button>
        </div>
        <div className="flex w-full flex-col items-center">
          <p className="text-center text-xl font-semibold">{data.name}</p>
          <GroupInviteDialog code={id} name={data.name} />
        </div>
      </header>
      <main className="w-full pt-2">
        <GroupTabs />
      </main>
    </div>
  )
}

export default GroupsItem

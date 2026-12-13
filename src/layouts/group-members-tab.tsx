import { Label } from "@/components/ui/label"
import { TabsContent } from "@/components/ui/tabs"
import UpdateGroupInviteDialog from "@/components/update-group-invite-dialog"
import UserAvatar from "@/components/user-avatar"
import { useGroup } from "@/hooks/use-connections"
import { useMemo } from "react"
import { useParams } from "react-router-dom"

function GroupMembersTab() {
  const { id } = useParams()
  const { data: group, isLoading } = useGroup(id)

  const { members, join_requests } = useMemo(() => {
    if (!group || isLoading)
      return {
        members: [],
        join_requests: [],
      }

    return {
      members: group.members,
      join_requests: group.join_requests,
    }
  }, [group, isLoading])

  return (
    <TabsContent value="members" className="flex flex-col gap-4">
      <section className="space-y-2">
        {members.map((member) => {
          const isAdmin = group?.owner_id === member.id
          return (
            <div
              key={member.id}
              className="flex items-center gap-4 rounded-full border-t border-t-white/50 bg-muted/30 p-3 shadow-md backdrop-blur-lg"
            >
              <div className="size-12 shrink-0 overflow-hidden rounded-full bg-primary/10">
                <UserAvatar seed={member.avatar || member.nickname} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium text-white">
                  {member.nickname}
                </p>
                <p className="truncate text-xs text-white/80">
                  {member.name || "Full name unavailable"}
                </p>
              </div>
              <p className="text-white text-xs">{isAdmin ? "Admin" : "Member"}</p>
            </div>
          )
        })}
      </section>
      <section className="space-y-4">
        <Label className="text-white">Join Requests</Label>
        <div>
          {join_requests.map(({ user, ...request }) => {
            return (
              <div
                key={request.id}
                className="flex items-center gap-4 rounded-full border-t border-t-white/50 bg-muted/30 p-3 shadow-md backdrop-blur-lg"
              >
                <div className="size-12 shrink-0 overflow-hidden rounded-full bg-primary/10">
                  <UserAvatar seed={user.avatar || user.nickname} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium text-white">
                    {user.nickname}
                  </p>
                  <p className="truncate text-xs text-white/80">
                    {user.name || "Full name unavailable"}
                  </p>
                </div>
                <div className="flex">
                  <UpdateGroupInviteDialog
                    applicant={{ ...request, user }}
                    action="Accept"
                    status="accepted"
                    group_id={id!}
                  />
                  <UpdateGroupInviteDialog
                    applicant={{ ...request, user }}
                    action="Reject"
                    status="rejected"
                    group_id={id!}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </TabsContent>
  )
}

export default GroupMembersTab

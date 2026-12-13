import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog"
import { Button } from "./ui/button"
import { CheckIcon, SpinnerIcon, XIcon } from "@phosphor-icons/react"
import InviteCard from "./invite-card"
import type { ConnectionProfile } from "@/types/user"
import { useAuth } from "@/providers/auth-provider"
import { useUpdateFriendRequest } from "@/hooks/use-connections"

interface UpdateInviteDialogProps {
  friend: ConnectionProfile
  action: "Accept" | "Reject"
  status: "accepted" | "rejected"
}
function UpdateInviteDialog({
  friend,
  status,
  action,
}: UpdateInviteDialogProps) {
  const { user } = useAuth()
  const { mutate: updateRequest, isPending } = useUpdateFriendRequest(user?.uid)
  /** Handles accept and reject actions */
  const handleUpdateRequest = (connection_id: string) => {
    updateRequest({ connectionId: connection_id, status })
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="icon-lg" className={action === "Accept" ? "text-white" : "text-white/70"} variant="ghost">
          {action === "Accept" ? (
            <CheckIcon weight="bold" className="size-5.5"/>
          ) : (
            <XIcon weight="bold" className="size-5.5"/>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogTitle className="sr-only">{action} Friend Request</DialogTitle>
        <DialogDescription className="sr-only">
          {action} the request of this user.
        </DialogDescription>
        <InviteCard
          className="max-w-none border-0 bg-card shadow-none"
          inviter={{
            nickname: friend.nickname,
            avatar: friend.avatar,
          }}
          title=""
          label={`${action} ${friend.nickname}'s friend request?`}
          description={false}
          action={
            <Button
              className="h-12 w-full rounded-xl transition-all active:translate-y-0.5"
              variant={action === "Reject" ? "destructive" : "default"}
              disabled={isPending}
              onClick={() => handleUpdateRequest(friend.connection_id)}
            >
              {isPending && <SpinnerIcon className="animate-spin" />}
              {action}
            </Button>
          }
        />
      </DialogContent>
    </Dialog>
  )
}

export default UpdateInviteDialog

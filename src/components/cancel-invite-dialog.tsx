import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog"
import { Button } from "./ui/button"
import { SpinnerIcon, XIcon } from "@phosphor-icons/react"
import InviteCard from "./invite-card"
import type { ConnectionProfile } from "@/types/user"
import { useCancelFriendRequest } from "@/hooks/use-connections"
import { useAuth } from "@/providers/auth-provider"

interface CancelInviteDialogProps {
  friend: ConnectionProfile
}
function CancelInviteDialog({ friend }: CancelInviteDialogProps) {
  const { user } = useAuth()
  const { mutate: cancelRequest, isPending } = useCancelFriendRequest(user?.uid)
  /** Handles cancellation of friend requests */
  const handleCancelRequest = (connection_id: string) => {
    cancelRequest(connection_id)
    // console.log(connection_id)
  }
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button size="icon-lg" className="text-white" variant="ghost">
          <XIcon weight="bold" className="size-5.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogTitle className="sr-only">Cancel Friend Request</DialogTitle>
        <DialogDescription className="sr-only">
          Cancel the friend request sent to this user
        </DialogDescription>
        <InviteCard
          className="max-w-none border-0 bg-card shadow-none"
          inviter={{
            nickname: friend.nickname,
            avatar: friend.avatar,
          }}
          title=""
          label={`Cancel friend request sent to ${friend.nickname}?`}
          description="Just send a friend request if you wish to be connected with them again!"
          action={
            <Button
              className="h-12 w-full rounded-xl transition-all active:translate-y-0.5"
              variant="destructive"
              disabled={isPending}
              onClick={() => handleCancelRequest(friend.connection_id)}
            >
              {isPending && <SpinnerIcon className="animate-spin" />}
              Cancel Request
            </Button>
          }
        />
      </DialogContent>
    </Dialog>
  )
}

export default CancelInviteDialog

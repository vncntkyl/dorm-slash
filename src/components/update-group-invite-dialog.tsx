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
import type { JoinRequest } from "@/types/user"
import { useUpdateJoinRequest } from "@/hooks/use-connections"

interface UpdateGroupInviteDialogProps {
  applicant: JoinRequest
  action: "Accept" | "Reject"
  group_id: string
  status: "accepted" | "rejected"
}
function UpdateGroupInviteDialog({
  applicant,
  action,
  group_id,
  status,
}: UpdateGroupInviteDialogProps) {
  const { mutate: updateRequest, isPending } = useUpdateJoinRequest()

  /** Handles accept and reject actions */
  const handleUpdateRequest = () => {
    if (!group_id) return

    const applicantID = applicant.id
    console.log(applicant, group_id)
    updateRequest({ groupId: group_id, userId: applicantID, status })
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          size="icon-lg"
          className={action === "Accept" ? "text-white" : "text-white/70"}
          variant="ghost"
        >
          {action === "Accept" ? (
            <CheckIcon weight="bold" className="size-5.5" />
          ) : (
            <XIcon weight="bold" className="size-5.5" />
          )}
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-3xl">
        <DialogTitle className="sr-only">{action} Join Request</DialogTitle>
        <DialogDescription className="sr-only">
          {action} this user.
        </DialogDescription>
        <InviteCard
          className="max-w-none border-0 bg-card shadow-none"
          inviter={{
            nickname: applicant.user.nickname,
            avatar: applicant.user.avatar,
          }}
          title=""
          label={`${action} ${applicant.user.nickname}'s group join request?`}
          description={false}
          action={
            <Button
              className="h-12 w-full rounded-xl transition-all active:translate-y-0.5"
              variant={action === "Reject" ? "destructive" : "default"}
              disabled={isPending}
              onClick={handleUpdateRequest}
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

export default UpdateGroupInviteDialog

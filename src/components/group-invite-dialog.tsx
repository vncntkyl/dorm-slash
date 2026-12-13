import { useId, useState } from "react"
import { CopyIcon, LinkIcon, ShareNetworkIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { groupInvitePath } from "@/lib/group-invite"
import { Button } from "./ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "./ui/dialog"
import { Input } from "./ui/input"
import { Label } from "./ui/label"

export default function GroupInviteDialog({
  code,
  name,
}: {
  code: string
  name: string
}) {
  const id = useId()
  const [sharing, setSharing] = useState(false)
  const url = new URL(
    groupInvitePath(code),
    import.meta.env.VITE_SERVER || window.location.origin
  ).href

  async function copy(value: string, label: string) {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label} copied.`)
    } catch {
      toast.error(`Select the ${label.toLowerCase()} to copy it manually.`)
    }
  }

  async function share() {
    setSharing(true)
    try {
      await navigator.share({ title: `Join ${name} on Dorm Split`, url })
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        toast.error("Couldn't open sharing. Use Copy link to share the invite.")
      }
    } finally {
      setSharing(false)
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" className="rounded-full px-4">
          <LinkIcon aria-hidden="true" />
          Invite to group
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto rounded-3xl sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="font-heading text-xl wrap-break-word">
            Invite to {name}
          </DialogTitle>
          <DialogDescription>
            Anyone with the link or code can request to join. The group owner
            approves requests.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor={`${id}-link`}>Invite link</Label>
          <Input
            id={`${id}-link`}
            value={url}
            readOnly
            onFocus={(event) => event.currentTarget.select()}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => void copy(url, "Invite link")}>
              <CopyIcon aria-hidden="true" /> Copy link
            </Button>
            {typeof navigator.share === "function" && (
              <Button
                type="button"
                variant="outline"
                disabled={sharing}
                onClick={() => void share()}
              >
                <ShareNetworkIcon aria-hidden="true" /> Share link
              </Button>
            )}
          </div>
        </div>
        <div className="space-y-2 border-t pt-4">
          <Label htmlFor={`${id}-code`}>Invite code</Label>
          <div className="flex flex-wrap gap-2">
            <Input
              id={`${id}-code`}
              className="min-w-44 flex-1 font-mono"
              value={code}
              readOnly
              onFocus={(event) => event.currentTarget.select()}
            />
            <Button
              type="button"
              variant="outline"
              onClick={() => void copy(code, "Invite code")}
            >
              <CopyIcon aria-hidden="true" /> Copy code
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

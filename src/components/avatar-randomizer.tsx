import { useRef, useState } from "react"
import { toast } from "sonner"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import UserAvatar from "@/components/user-avatar"
import { ArrowsCounterClockwiseIcon } from "@phosphor-icons/react"

interface AvatarRandomizerProps {
  value: string
  fallback?: string
  onChange: (seed: string) => void | Promise<void>
}

export default function AvatarRandomizer({
  value,
  fallback = "default",
  onChange,
}: AvatarRandomizerProps) {
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const saveInFlight = useRef(false)
  const [previewSeed, setPreviewSeed] = useState(value.trim() || fallback)

  const randomize = () => {
    setPreviewSeed(crypto.randomUUID())
  }

  const handleOpenChange = (isOpen: boolean) => {
    if (saveInFlight.current) return
    if (isOpen) {
      setPreviewSeed(value.trim() || fallback)
    }

    setOpen(isOpen)
  }

  const handleSave = async () => {
    if (saveInFlight.current) return
    saveInFlight.current = true
    setSaving(true)
    try {
      await onChange(previewSeed)
      setOpen(false)
    } catch {
      toast.error("Unable to update avatar. Please try again.")
    } finally {
      saveInFlight.current = false
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <div className="relative">
        <Avatar size="2xl">
          <AvatarFallback className="p-0">
            <UserAvatar seed={value.trim() || fallback} />
          </AvatarFallback>
        </Avatar>

        <DialogTrigger asChild>
          <Button
            type="button"
            className="absolute right-0 bottom-0 rounded-full"
            size="icon-sm"
            variant="outline"
            aria-label="Change avatar"
          >
            <ArrowsCounterClockwiseIcon weight="bold" />
          </Button>
        </DialogTrigger>
      </div>

      <DialogContent
        className="sm:max-w-sm"
        aria-busy={saving}
        onEscapeKeyDown={(event) => {
          if (saveInFlight.current) event.preventDefault()
        }}
        onInteractOutside={(event) => {
          if (saveInFlight.current) event.preventDefault()
        }}
      >
        <DialogHeader>
          <DialogTitle>Change Avatar</DialogTitle>
          <DialogDescription>
            Randomize your avatar until you find one you like.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-6 py-6">
          <div className="size-40 overflow-hidden rounded-full">
            <UserAvatar seed={previewSeed} />
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={randomize}
            disabled={saving}
          >
            <ArrowsCounterClockwiseIcon weight="bold" />
            Randomize
          </Button>
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => setOpen(false)}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving}
          >
            {saving ? "Saving avatar..." : "Save Avatar"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

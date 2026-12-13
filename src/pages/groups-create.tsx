import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  CaretLeftIcon,
  CirclesThreePlusIcon,
  SpinnerIcon,
  UsersThreeIcon,
} from "@phosphor-icons/react"
import { Link, useNavigate } from "react-router-dom"
import { useId, useRef, useState, type SubmitEvent } from "react"
import { groupInvitePath, parseGroupInvite } from "@/lib/group-invite"
import { useAuth } from "@/providers/auth-provider"
import { useCreateGroup } from "@/hooks/use-connections"

function GroupsCreate() {
  const id = useId()
  const { user } = useAuth()
  const navigate = useNavigate()
  const { mutateAsync: createGroup } = useCreateGroup(user?.uid)
  const [name, setName] = useState("")
  const [code, setCode] = useState("")
  const [busy, setBusy] = useState(false)
  const inFlight = useRef(false)
  const [errors, setErrors] = useState({ create: "", join: "" })

  async function submit(event: SubmitEvent, action: "create" | "join") {
    event.preventDefault()
    if (inFlight.current) return
    if (action === "join") {
      const inviteCode = parseGroupInvite(code)
      if (inviteCode) navigate(groupInvitePath(inviteCode))
      else
        setErrors((current) => ({
          ...current,
          join: "Enter a valid group invite link or code.",
        }))
      return
    }
    inFlight.current = true
    setBusy(true)
    setErrors((current) => ({ ...current, create: "" }))
    try {
      await createGroup(name)
      navigate("/groups")
    } catch (error) {
      const message =
        error instanceof Error && !("code" in error)
          ? error.message
          : "Couldn't create the group. Please try again."
      setErrors((current) => ({ ...current, create: message }))
    } finally {
      inFlight.current = false
      setBusy(false)
    }
  }
  const panelClass =
    "flex flex-col gap-5 rounded-3xl border border-white/30 bg-card/75 p-6 shadow-lg shadow-primary/10 backdrop-blur-xl"
  const inputClass = "h-12 rounded-xl border-primary/15 bg-background/70"
  return (
    <div className="flex min-h-full w-full flex-col items-center pb-4">
      <header className="flex w-full shrink-0 items-center pb-4 font-heading text-2xl font-semibold tracking-tight text-primary-foreground">
        <Button asChild variant="ghost" size="icon" className="rounded-full">
          <Link to="/groups" aria-label="Back to Groups">
            <CaretLeftIcon aria-hidden="true" />
          </Link>
        </Button>
        <h1>Add Group</h1>
      </header>
      <div className="flex w-full max-w-lg flex-col gap-6">
        <form
          onSubmit={(event) => void submit(event, "create")}
          className={panelClass}
          aria-labelledby={`${id}-create-title`}
        >
          <div>
            <h2
              id={`${id}-create-title`}
              className="flex items-center gap-2 font-heading text-lg font-semibold"
            >
              <CirclesThreePlusIcon
                aria-hidden="true"
                className="size-6 text-primary"
              />
              Create a group
            </h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Start with a name. Invite your people later.
            </p>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-name`}>Group name</Label>
            <Input
              id={`${id}-name`}
              value={name}
              onChange={(event) => {
                setName(event.target.value)
                setErrors((current) => ({ ...current, create: "" }))
              }}
              placeholder="e.g. Room 204"
              maxLength={80}
              required
              disabled={busy}
              className={inputClass}
              aria-invalid={!!errors.create}
              aria-describedby={
                errors.create ? `${id}-create-error` : undefined
              }
            />
            {errors.create && (
              <p
                id={`${id}-create-error`}
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.create}
              </p>
            )}
          </div>
          <Button
            type="submit"
            disabled={!user || !name.trim() || busy}
            className="h-12 rounded-xl"
          >
            {busy ? (
              <SpinnerIcon className="animate-spin motion-reduce:animate-none" />
            ) : (
              <CirclesThreePlusIcon aria-hidden="true" />
            )}
            {busy ? "Creating..." : "Create Group"}
          </Button>
        </form>
        <div className="flex items-center gap-4 text-xs font-medium text-primary-foreground/70">
          <span className="h-px flex-1 bg-white/25" />
          or
          <span className="h-px flex-1 bg-white/25" />
        </div>
        <form
          onSubmit={(event) => void submit(event, "join")}
          className={panelClass}
          aria-labelledby={`${id}-join-title`}
        >
          <div>
            <h2
              id={`${id}-join-title`}
              className="flex items-center gap-2 font-heading text-lg font-semibold"
            >
              <UsersThreeIcon
                aria-hidden="true"
                className="size-6 text-primary"
              />
              Join a group
            </h2>
          </div>
          <div className="space-y-2">
            <Label htmlFor={`${id}-code`}>Invite link or code</Label>
            <Input
              id={`${id}-code`}
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                setErrors((current) => ({ ...current, join: "" }))
              }}
              placeholder="Paste your invite link or code"
              required
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              disabled={busy}
              className={inputClass}
              aria-invalid={!!errors.join}
              aria-describedby={errors.join ? `${id}-join-error` : undefined}
            />
            {errors.join && (
              <p
                id={`${id}-join-error`}
                role="alert"
                className="text-xs text-destructive"
              >
                {errors.join}
              </p>
            )}
          </div>
          <Button
            type="submit"
            variant="outline"
            disabled={!user || !code.trim() || busy}
            className="h-12 rounded-xl"
          >
            <UsersThreeIcon aria-hidden="true" />
            Open invitation
          </Button>
        </form>
      </div>
    </div>
  )
}

export default GroupsCreate

import { SearchInput } from "@/components/ui/search"
import { useId, useState, type SubmitEvent } from "react"
import { CircleNotchIcon, UserPlusIcon } from "@phosphor-icons/react"
import UserAvatar from "@/components/user-avatar"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { storeSendInvite } from "@/lib/invite"
import { useAuth } from "@/providers/auth-provider"
import { useConnections, useConnectionSearch } from "@/hooks/use-connections"

function FriendsInvite() {
  const { user } = useAuth()
  const codeId = useId()
  const { data: friends } = useConnections(user?.uid)
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [search, setSearch] = useState("")
  const [settledSearch, setDebouncedSearch] = useState("")
  const debouncedSearch = settledSearch.trim().toLowerCase()
  const nickname = search.trim().toLowerCase()
  const {
    data: matches,
    isFetching,
    isError,
    refetch,
  } = useConnectionSearch(debouncedSearch.toLowerCase(), user?.uid)

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault()
    const inviteCode = code.trim()
    if (
      !inviteCode ||
      inviteCode.length > 128 ||
      /[\\/\s]/.test(inviteCode) ||
      Array.from(inviteCode).some((character) => character.charCodeAt(0) < 32)
    ) {
      setError("Enter a valid personal code from your friend's QR code dialog.")
      return
    }
    if (inviteCode === user?.uid) {
      setError("You can't add yourself. Enter your friend's code instead.")
      return
    }
    try {
      storeSendInvite(inviteCode)
      setCode("")
      setError("")
    } catch {
      setError("Unable to open the invite. Please try again.")
    }
  }

  return (
    <div className="flex min-h-full flex-col gap-6">
      <header className="flex shrink-0 items-center justify-between gap-4 text-primary-foreground">
        <div>
          <h1 className="font-heading text-2xl font-semibold tracking-tight">
            Find Friends
          </h1>
          <p className="mt-1 text-sm text-primary-foreground/70">
            Find your people. Grow your connection.
          </p>
        </div>
      </header>
      <main className="flex flex-col gap-6 pb-4">
        <section className="min-h-25">
          <SearchInput
            value={search}
            onChange={setSearch}
            onSearch={setDebouncedSearch}
            placeholder="Search by nickname"
            aria-label="Search friends by nickname"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={40}
          />
          <div className="mt-4" aria-live="polite" aria-busy={isFetching}>
            {!nickname ? (
              <p className="px-4 text-sm text-primary-foreground/70">
                Search for a friend's nickname to find them.
              </p>
            ) : isFetching ? (
              <p
                role="status"
                className="flex items-center gap-2 px-4 text-sm text-primary-foreground/70"
              >
                <CircleNotchIcon
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
                Searching...
              </p>
            ) : isError ? (
              <div
                role="alert"
                className="flex items-center justify-between gap-3 px-4 text-sm text-primary-foreground"
              >
                <p>Couldn't search nicknames. Please try again.</p>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void refetch()}
                >
                  Retry
                </Button>
              </div>
            ) : matches?.length === 0 ? (
              <p
                role="status"
                className="px-4 text-sm text-primary-foreground/70"
              >
                No matching nicknames found.
              </p>
            ) : (
              <div
                className="flex flex-col gap-2"
                aria-label="Nickname search results"
              >
                {matches?.map((match) => {
                  const isConnected = friends?.find(
                    (friend) => friend.id === match.id
                  )
                  return (
                    <div
                      key={match.id}
                      role="button"
                      className="flex items-center gap-4 rounded-full border-t border-t-white/30 bg-muted/30 p-3 shadow-md backdrop-blur-lg transition-all active:translate-y-0.5"
                      aria-label={`Review invite for ${match.nickname}`}
                      onClick={() => {
                        if (isConnected) {
                          toast.warning(
                            "You already sent a request to this user. Please wait for their response."
                          )
                          return
                        }
                        try {
                          storeSendInvite(match.id)
                        } catch {
                          toast.error(
                            "Unable to open the invite. Please try again."
                          )
                        }
                      }}
                    >
                      <div className="size-12 shrink-0 overflow-hidden rounded-full bg-primary/10">
                        <UserAvatar seed={match.avatar || match.nickname} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-white">
                          {match.nickname}
                        </p>
                        <p className="truncate text-xs text-white/80">
                          {match.name || "Full name unavailable"}
                        </p>
                      </div>
                      <UserPlusIcon
                        aria-hidden="true"
                        className="mr-2 size-5 shrink-0 text-white/80"
                      />
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </section>
        <form
          onSubmit={handleSubmit}
          className="mt-12 flex flex-col gap-5 rounded-3xl border border-white/30 bg-card/75 p-6 shadow-lg shadow-primary/10"
        >
          <div className="flex items-center gap-3">
            <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
              <UserPlusIcon aria-hidden="true" className="size-6" />
            </span>
            <div>
              <h2 className="font-heading text-lg font-semibold tracking-tight">
                Add by code
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Have a friend's personal code? Enter it below.
              </p>
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor={codeId}>Personal code</Label>
            <Input
              id={codeId}
              value={code}
              onChange={(event) => {
                setCode(event.target.value)
                setError("")
              }}
              placeholder="Enter your friend's code"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              required
              aria-invalid={!!error}
              aria-describedby={`${codeId}-help${error ? ` ${codeId}-error` : ""}`}
              className="h-12 rounded-xl border-primary/15 bg-background/70 font-mono"
            />
            <p
              id={`${codeId}-help`}
              className="text-xs leading-relaxed text-muted-foreground"
            >
              Ask your friend for the personal code shown below their QR code.
              You'll review their profile before connecting.
            </p>
            {error && (
              <p
                id={`${codeId}-error`}
                role="alert"
                className="text-xs text-destructive"
              >
                {error}
              </p>
            )}
          </div>
          <Button
            type="submit"
            disabled={!code.trim() || !user}
            className="h-12 gap-2 rounded-xl"
          >
            <UserPlusIcon aria-hidden="true" className="size-5" />
            Review invite
          </Button>
        </form>
      </main>
    </div>
  )
}

export default FriendsInvite

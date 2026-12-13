import { UsersThreeIcon } from "@phosphor-icons/react"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link, useSearchParams } from "react-router-dom"
import AppLoader from "@/components/app-loader"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { groupInviteAuthSearch, isGroupInviteCode } from "@/lib/group-invite"
import { getGroupInvitation, requestGroupMembership } from "@/lib/groups"
import { useAuth } from "@/providers/auth-provider"

function SignedInInvitation({
  code,
  userId,
}: {
  code: string
  userId: string
}) {
  const queryClient = useQueryClient()
  const queryKey = ["group-invitation", userId, code]
  const invitation = useQuery({
    queryKey,
    queryFn: () => getGroupInvitation(code),
    retry: false,
  })
  const request = useMutation({
    mutationFn: () => requestGroupMembership(code),
    onMutate: () => queryClient.cancelQueries({ queryKey }),
    onSuccess: (data) => queryClient.setQueryData(queryKey, data),
  })

  if (invitation.isPending) return <p role="status">Opening your invitation…</p>
  if (invitation.isError && !invitation.data) {
    return (
      <>
        <h1 className="font-heading text-2xl font-semibold">
          Couldn't load the invitation
        </h1>
        <Button
          onClick={() => void invitation.refetch()}
          disabled={invitation.isFetching}
        >
          {invitation.isFetching ? "Retrying…" : "Try again"}
        </Button>
      </>
    )
  }
  if (!invitation.data) return <UnavailableInvitation />

  const { name, status, isMember } = invitation.data
  return (
    <>
      <h1 className="w-full font-heading text-2xl font-semibold wrap-break-word">
        {name}
      </h1>
      {isMember ? (
        <Button asChild className="w-full">
          <Link to={`/groups/${code}`} replace>
            Open group
          </Link>
        </Button>
      ) : status ? (
        <>
          <p role="status" className="text-muted-foreground">
            {status === "pending"
              ? "Your request is pending. The group owner needs to approve it."
              : status === "accepted"
                ? "Your request was approved. Check again to see if the group is ready to open."
                : "Your request was closed. Contact the group owner if you still want to join."}
          </p>
          {(status === "pending" || status === "accepted") && (
            <Button
              variant="outline"
              onClick={() => void invitation.refetch()}
              disabled={invitation.isFetching}
            >
              {invitation.isFetching ? "Checking…" : "Check status"}
            </Button>
          )}
          {invitation.isError && (
            <p role="alert" className="text-sm text-destructive">
              Couldn't refresh your request status. Try again.
            </p>
          )}
        </>
      ) : (
        <>
          <p className="text-muted-foreground">
            Ask the group owner to approve your request to join.
          </p>
          <Button
            className="w-full"
            onClick={() => request.mutate()}
            disabled={request.isPending}
          >
            {request.isPending ? "Sending request…" : "Request to join"}
          </Button>
          {request.isError && (
            <p role="alert" className="text-sm text-destructive">
              Couldn't send your request. Please try again.
            </p>
          )}
        </>
      )}
    </>
  )
}

function UnavailableInvitation() {
  return (
    <>
      <h1 className="font-heading text-2xl font-semibold">
        This group invite is unavailable
      </h1>
      <p className="text-muted-foreground">
        Ask a group member for a new link or code.
      </p>
    </>
  )
}

export default function GroupInvite() {
  const [searchParams] = useSearchParams()
  const code = searchParams.get("code")
  const { user, loading } = useAuth()

  if (loading) return <AppLoader message="Opening your invitation…" />

  return (
    <main className="flex h-full flex-col items-center gap-8 overflow-y-auto bg-linear-to-b from-primary to-accent to-80% p-6 sm:p-8">
      <img
        src="/dormsplit-logo-white.svg"
        alt="Dorm Split"
        className="w-40 self-start"
      />
      <Card className="my-auto w-full max-w-md shrink-0 rounded-3xl border border-primary/10 bg-card py-8 shadow-xl ring-0">
        <CardContent className="items-center gap-4 text-center">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
            <UsersThreeIcon
              className="size-8"
              weight="duotone"
              aria-hidden="true"
            />
          </div>
          {!isGroupInviteCode(code) ? (
            <UnavailableInvitation />
          ) : user ? (
            <SignedInInvitation
              key={`${user.uid}:${code}`}
              code={code}
              userId={user.uid}
            />
          ) : (
            <>
              <h1 className="font-heading text-2xl font-semibold">
                You're invited to a group
              </h1>
              <p className="text-muted-foreground">
                Sign in to see the group and request to join.
              </p>
              <Button asChild className="w-full">
                <Link
                  to={{
                    pathname: "/login",
                    search: groupInviteAuthSearch(code),
                  }}
                >
                  Log in
                </Link>
              </Button>
              <Button asChild variant="outline" className="w-full">
                <Link
                  to={{
                    pathname: "/signup",
                    search: groupInviteAuthSearch(code),
                  }}
                >
                  Create account
                </Link>
              </Button>
            </>
          )}
          <Button asChild variant="ghost">
            <Link to={user ? "/groups" : "/"}>
              {user ? "Back to Groups" : "Back to home"}
            </Link>
          </Button>
        </CardContent>
      </Card>
    </main>
  )
}

import { Navigate, Outlet, useSearchParams } from "react-router-dom"
import { useAuth } from "@/providers/auth-provider"
import AppLoader from "@/components/app-loader"
import { groupInvitePath, isGroupInviteCode } from "@/lib/group-invite"

export default function GuestRoute() {
  const { user, loading } = useAuth()
  const [searchParams] = useSearchParams()
  const inviteCode = searchParams.get("groupInvite")

  if (loading) return <AppLoader />
  if (user) {
    return (
      <Navigate
        to={
          isGroupInviteCode(inviteCode) ? groupInvitePath(inviteCode) : "/home"
        }
        replace
      />
    )
  }

  return <Outlet />
}

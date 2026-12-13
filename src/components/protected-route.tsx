import { Navigate, Outlet } from "react-router-dom"
import { useAuth } from "@/providers/auth-provider"
import AppLoader from "@/components/app-loader"

export default function ProtectedRoute() {
  const { user, loading } = useAuth()

  // Wait for Firebase to restore the session before redirecting on refresh.
  if (loading) return <AppLoader />
  if (!user) return <Navigate to="/login" replace />

  return <Outlet />
}

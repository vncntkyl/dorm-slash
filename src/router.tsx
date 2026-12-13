import { lazy, Suspense } from "react"
import { createBrowserRouter, Navigate } from "react-router-dom"
import App from "./App"
import RootLayout from "./layouts/root-layout"
import AuthLayout from "./layouts/auth-layout"
import ProtectedRoute from "./components/protected-route"
import GuestRoute from "./components/guest-route"
import AppLayout from "./layouts/app-layout"
import RouteErrorPage from "./pages/route-error"
import AppLoader from "./components/app-loader"

const HomePage = lazy(() => import("./pages/home"))
const RegisterPage = lazy(() => import("./pages/register"))
const AuthForm = lazy(() => import("./components/auth-form"))

const Profile = lazy(() => import("./pages/profile"))
const Invite = lazy(() => import("./pages/invite"))
const FriendsPage = lazy(() => import("./pages/friends"))
const FriendsInvite = lazy(() => import("./pages/friends-invite"))
const Appearance = lazy(() => import("./pages/appearance"))

const Groups = lazy(() => import("./pages/groups"))
const GroupsCreate = lazy(() => import("./pages/groups-create"))
const GroupsItem = lazy(() => import("./pages/groups-item"))
const GroupInvite = lazy(() => import("./pages/group-invite"))

const Activities = lazy(() => import("./pages/activities"))
const ActivityReceipt = lazy(() => import("./pages/activities-receipt"))

const BillsCreate = lazy(() => import("./pages/bills-create"))
const Bills = lazy(() => import("./pages/bills"))
const GroupBillsItem = lazy(() => import("./pages/group-bills-item"))
const GroupBills = lazy(() => import("./pages/group-bills"))

const Balances = lazy(() => import("./pages/balances"))
const BalanceItem = lazy(() => import("./pages/balance-item"))
const Settle = lazy(() => import("./pages/settle"))

const Notifications = lazy(() => import("./pages/notifications"))
const TransactionReceipt = lazy(() => import("./pages/transaction-receipt"))

export const router = createBrowserRouter([
  {
    element: (
      <Suspense fallback={<AppLoader message="Loading page..." />}>
        <RootLayout />
      </Suspense>
    ),
    errorElement: <RouteErrorPage />,
    children: [
      { path: "*", element: <RouteErrorPage notFound /> },
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { path: "/home", element: <HomePage /> },
              { path: "/groups", element: <Groups /> },
              { path: "/groups/create", element: <GroupsCreate /> },
              { path: "/groups/:id", element: <GroupsItem /> },
              { path: "/groups/:id/bills/", element: <GroupBills /> },
              {
                path: "/groups/:id/bills/:billId",
                element: <GroupBillsItem />,
              },
              { path: "/friends", element: <FriendsPage /> },
              { path: "/friends/invite", element: <FriendsInvite /> },
              { path: "/friends/:id", element: <FriendsPage /> },
              { path: "/activities", element: <Activities /> },
              {
                path: "/activities/:notificationId",
                element: <ActivityReceipt />,
              },
              { path: "/balances", element: <Balances /> },
              { path: "/balances/:friendId", element: <BalanceItem /> },
              { path: "/bills/", element: <Bills /> },
              { path: "/bills/create", element: <BillsCreate /> },
              { path: "/settle", element: <Settle /> },
              { path: "/settle/receipt", element: <TransactionReceipt /> },
              { path: "/profile", element: <Profile /> },
              { path: "/profile/notifications", element: <Notifications /> },
              { path: "/profile/appearance", element: <Appearance /> },
            ],
          },
        ],
      },
      {
        element: <GuestRoute />,
        children: [
          {
            element: <AuthLayout />,
            children: [
              { path: "/", element: <App /> },
              { path: "/login", element: <AuthForm mode="login" /> },
            ],
          },
          { path: "/signup", element: <RegisterPage /> },
          { path: "/register", element: <Navigate to="/signup" replace /> },
        ],
      },
      { path: "/invite", element: <Invite /> },
      { path: "/groups/join", element: <GroupInvite /> },
    ],
  },
])

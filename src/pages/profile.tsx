import AppLoader from "@/components/app-loader"
import AvatarRandomizer from "@/components/avatar-randomizer"
import PersonalQRCode from "@/components/personal-qr-code"
import QRScanner from "@/components/qr-code-scanner"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { changeAvatar } from "@/lib/user"
import { storePendingInvite } from "@/lib/invite"
import { useAuth } from "@/providers/auth-provider"
import {
  ArrowUpRightIcon,
  BellIcon,
  LockIcon,
  PaletteIcon,
  QrCodeIcon,
  SignOutIcon,
  type Icon,
} from "@phosphor-icons/react"
import { cn } from "cn"
import { useMemo, useRef, useState } from "react"
import { Link } from "react-router-dom"
import { toast } from "sonner"
import { type ToolbarAction, usePageActions } from "@/providers/toolbar-provider"

function Profile() {
  const { profile, user, loading, logout } = useAuth()
  const inFlight = useRef(false)
  const [scannerOpen, setScannerOpen] = useState(false)
  const [qrOpen, setQrOpen] = useState(false);

  async function handleLogout() {
    if (inFlight.current) return
    inFlight.current = true

    try {
      await logout()
      toast.success("Logged out successfully.")
      // ProtectedRoute redirects to /login once Firebase clears the session.
    } catch {
      toast.error("Unable to log out. Please try again.")
    } finally {
      inFlight.current = false
    }
  }

  const actions = useMemo<ToolbarAction[]>(
    () => [
      {
        id: "group-create",
        type: "button",
        label: "Show My QR",
        icon: QrCodeIcon,
        onClick: () => setQrOpen(true),},
    ],
    []
  )

  usePageActions(actions)

  if (loading || !profile || !user) return <AppLoader />
  return (
    <div className="flex min-h-full w-full flex-col items-center pb-4">
      <div className="flex w-full shrink-0 items-center gap-4 pb-8">
        <div className="rounded-full bg-primary p-2 shadow-lg ring-0 shadow-primary/15 ring-white/25">
          <AvatarRandomizer
            value={profile.avatar}
            fallback={profile.nickname}
            onChange={async (seed) => {
              await changeAvatar(seed)
              toast.success("Avatar updated successfully.")
            }}
          />
        </div>
        <div className="flex w-full min-w-0 items-center gap-4">
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="truncate font-heading text-2xl font-semibold tracking-tight">
                {profile.nickname}
              </h1>
            </div>

            <p className="truncate text-sm text-muted-foreground">
              {user.email}
            </p>
          </div>
          <PersonalQRCode open={qrOpen} setOpen={setQrOpen} />
        </div>
      </div>
      {/* {user.emailVerified ? "yes" : "no"} */}
      <Card className="w-full max-w-lg shrink-0 gap-4 rounded-3xl border border-white/30 bg-card/75 py-5 ring-0 backdrop-blur-xl">
        <CardHeader className="px-5">
          <CardTitle className="text-lg font-semibold tracking-tight">
            Profile Settings
          </CardTitle>
          <CardDescription className="text-xs">
            Manage your account and app settings here.
          </CardDescription>
        </CardHeader>
        <CardContent className="gap-1 px-3">
          <Dialog open={scannerOpen} onOpenChange={setScannerOpen}>
            <DialogTrigger asChild>
              <ProfileButton
                icon={QrCodeIcon}
                label="Scan Code"
                description="Connect with your dorm mates"
              />
            </DialogTrigger>
            <DialogContent className="max-h-[90dvh] gap-6 overflow-y-auto rounded-3xl border border-primary/10 bg-linear-to-b from-primary/5 to-popover p-6 sm:max-w-sm">
              <DialogHeader className="items-center pt-3 text-center">
                <DialogTitle className="font-heading text-2xl font-semibold tracking-tight">
                  Scan a QR Code
                </DialogTitle>
                <DialogDescription>
                  Add dorm mates with a scan.
                </DialogDescription>
              </DialogHeader>
              <QRScanner
                onScan={(content) => {
                  let code: string | null = null
                  try {
                    const inviteUrl = new URL(content)
                    if (
                      ["https:", "http:"].includes(inviteUrl.protocol) &&
                      inviteUrl.pathname === "/invite"
                    ) {
                      code = inviteUrl.searchParams.get("u")?.trim() || null
                    }
                  } catch {
                    // QR codes must contain a complete invite URL.
                  }
                  if (!code) {
                    toast.error("This QR code doesn't contain a valid invite.")
                    return false
                  }
                  if (code === user.uid) {
                    toast.error("You can't add yourself.")
                    return false
                  }
                  try {
                    storePendingInvite(code)
                    setScannerOpen(false)
                    return true
                  } catch {
                    toast.error("Unable to open the invite. Please try again.")
                    return false
                  }
                }}
              />
            </DialogContent>
          </Dialog>
          <ProfileButton
            icon={BellIcon}
            label="Notifications"
            description="Choose what keeps you in the loop"
            link="./notifications"
          />
          <ProfileButton
            icon={LockIcon}
            label="Security"
            description="Keep your account protected"
            link="./security"
            disabled
          />
          <ProfileButton
            icon={PaletteIcon}
            label="Appearance"
            description="Add your personal touch"
            link="./appearance"
          />
          <div className="mx-3 my-2 h-px bg-border/70" />
          <ProfileButton
            icon={SignOutIcon}
            label="Logout"
            destructive
            onClick={handleLogout}
          />
        </CardContent>
      </Card>
    </div>
  )
}

type ProfileButtonProps = {
  icon: Icon
  label: string
  description?: string
  destructive?: boolean
  link?: string
  onClick?: () => void
  className?: string
  disabled?: boolean
}

const ProfileButton = ({
  icon: Icon,
  label,
  description,
  destructive = false,
  link,
  onClick,
  className,
  disabled,
}: ProfileButtonProps) => {
  const content = (
    <>
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-2xl transition-colors",
          destructive
            ? "bg-destructive/10 text-destructive group-hover/profile-action:bg-destructive/15"
            : "bg-primary/8 text-primary group-hover/profile-action:bg-primary/15"
        )}
      >
        <Icon weight="duotone" className="size-5" aria-hidden="true" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 text-left">
        <span className="text-sm font-medium">{label}</span>
        {description && (
          <span className="text-xs leading-relaxed font-normal text-muted-foreground">
            {description}
          </span>
        )}
      </span>
      {link && (
        <ArrowUpRightIcon
          aria-hidden="true"
          className="size-4 shrink-0 text-muted-foreground/60 transition-transform group-hover/profile-action:translate-x-0.5 group-hover/profile-action:-translate-y-0.5 motion-reduce:transform-none"
        />
      )}
    </>
  )

  const buttonClassName = cn(
    "group/profile-action flex h-auto min-h-16 w-full items-center justify-start gap-3 rounded-2xl px-3 py-3 whitespace-normal transition-colors duration-200",
    destructive
      ? "text-destructive hover:bg-destructive/5 hover:text-destructive"
      : "text-foreground hover:bg-primary/5 hover:text-primary",
    className
  )

  if (link) {
    return (
      <Button
        variant="ghost"
        disabled={disabled}
        className={buttonClassName}
        asChild
      >
        <Link to={link} aria-disabled>{content}</Link>
      </Button>
    )
  }

  return (
    <Button
      type="button"
      variant="ghost"
      disabled={disabled}
      className={buttonClassName}
      onClick={onClick}
    >
      {content}
    </Button>
  )
}

export default Profile

import { useEffect, useId, useRef, useState } from "react"
import { GoogleLogoIcon } from "@phosphor-icons/react"
import { toast } from "sonner"
import { useForm } from "@tanstack/react-form"
import { Link, useNavigate, useSearchParams } from "react-router-dom"
import { FirebaseError } from "firebase/app"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldSet,
  FieldSeparator,
} from "@/components/ui/field"
import { useAuth } from "@/providers/auth-provider"
import { loginSchema, registerSchema } from "@/lib/auth-schemas"
import type { AuthFormValues } from "@/lib/auth-schemas"
import {
  groupInviteAuthSearch,
  groupInvitePath,
  isGroupInviteCode,
} from "@/lib/group-invite"

function errorMessage(error: unknown) {
  console.log(error)
  if (error instanceof FirebaseError) {
    switch (error.code) {
      case "auth/invalid-credential":
      case "auth/user-not-found":
      case "auth/wrong-password":
        return "The email or password is incorrect."
      case "auth/email-already-in-use":
        return "An account already exists with this email. Please log in."
      case "auth/weak-password":
        return "Choose a stronger password with at least 6 characters."
      case "auth/invalid-email":
        return "Enter a valid email address."
      case "auth/too-many-requests":
        return "Too many attempts. Please try again later."
      case "auth/network-request-failed":
        return "Check your connection and try again."
      case "auth/popup-blocked":
        return "Allow popups for this site, then try Google sign-in again."
      case "auth/account-exists-with-different-credential":
        return "An account with this email uses a different sign-in method. Please use that method."
      case "auth/operation-not-allowed":
        return "This sign-in method is not enabled. Please contact support."
      case "auth/unauthorized-domain":
        return "Google sign-in is not configured for this domain. Please contact support."
      default:
        return "We couldn't complete your request. Please try again."
    }
  }
  return error instanceof Error
    ? error.message
    : "Something went wrong. Please try again."
}

type FormField = {
  name: keyof AuthFormValues
  label: string
  type?: string
  autoComplete: string
  placeholder: string
}

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const registration = mode === "register"
  const { login, loginWithGoogle, register } = useAuth()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const inviteCode = searchParams.get("groupInvite")
  const returnTo = isGroupInviteCode(inviteCode)
    ? groupInvitePath(inviteCode)
    : "/home"
  const inviteSearch = isGroupInviteCode(inviteCode)
    ? groupInviteAuthSearch(inviteCode)
    : ""
  const heading = useRef<HTMLHeadingElement>(null)
  const id = useId()
  const [googlePending, setGooglePending] = useState(false)
  const googleInFlight = useRef(false)
  const form = useForm({
    defaultValues: {
      email: "",
      password: "",
      name: "",
      nickname: "",
      mobile_number: "",
      confirm_password: "",
    } satisfies AuthFormValues,
    validators: {
      onBlur: registration ? registerSchema : loginSchema,
      onChange: registration ? registerSchema : loginSchema,
      onSubmit: registration ? registerSchema : loginSchema,
    },
    onSubmit: async ({ value }) => {
      if (googleInFlight.current) return
      try {
        if (registration) {
          await register(registerSchema.parse(value))
        } else {
          const credentials = loginSchema.parse(value)
          await login(credentials.email, credentials.password)
        }
        toast.success(
          registration
            ? "Account created successfully."
            : "Logged in successfully."
        )
        navigate(returnTo, { replace: true })
      } catch (submitError) {
        toast.error(errorMessage(submitError))
      }
    },
  })

  async function handleGoogleLogin() {
    if (googleInFlight.current || form.state.isSubmitting) return
    googleInFlight.current = true
    setGooglePending(true)
    try {
      await loginWithGoogle()
      toast.success("Signed in with Google.")
      navigate(returnTo, { replace: true })
    } catch (error) {
      // Closing the popup is a cancellation, not a failed login.
      if (!(
        error instanceof FirebaseError &&
        ["auth/popup-closed-by-user", "auth/cancelled-popup-request"].includes(
          error.code
        )
      )) {
        toast.error(errorMessage(error))
      }
    } finally {
      googleInFlight.current = false
      setGooglePending(false)
    }
  }

  useEffect(() => {
    heading.current?.focus({ preventScroll: true })
  }, [])

  const fields: FormField[] = [
    ...(registration
      ? [
          {
            name: "name" as const,
            label: "Full name",
            autoComplete: "name",
            placeholder: "Your full name",
          },
          {
            name: "nickname" as const,
            label: "Nickname",
            autoComplete: "nickname",
            placeholder: "What should we call you?",
          },
        ]
      : []),
    {
      name: "email",
      label: "Email address",
      type: "email",
      autoComplete: "email",
      placeholder: "you@example.com",
    },
    ...(registration
      ? [
          {
            name: "mobile_number" as const,
            label: "Mobile number",
            type: "tel",
            autoComplete: "tel",
            placeholder: "+63 917 123 4567",
          },
        ]
      : []),
    {
      name: "password",
      label: "Password",
      type: "password",
      autoComplete: registration ? "new-password" : "current-password",
      placeholder: registration
        ? "At least 6 characters"
        : "Enter your password",
    },
    ...(registration
      ? [
          {
            name: "confirm_password" as const,
            label: "Confirm password",
            type: "password",
            autoComplete: "new-password",
            placeholder: "Re-enter your password",
          },
        ]
      : []),
  ]

  return (
    <div className="mx-auto w-full max-w-md pb-4">
      <Link
        to="/"
        className="inline-flex text-sm text-muted-foreground hover:text-foreground"
      >
        &larr; Back to home
      </Link>
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-heading text-xl font-semibold tracking-tight outline-none"
      >
        {registration ? "Join Us" : "Welcome back."}
      </h1>
      <p className="text-sm text-muted-foreground">
        {registration
          ? "Create your account and start feeling at home."
          : "Log in to your dorm account."}
      </p>
      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          event.stopPropagation()
          if (!form.state.isSubmitting && !googleInFlight.current)
            void form.handleSubmit()
        }}
        className="mt-2"
      >
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <div
              className="space-y-5"
              aria-busy={isSubmitting || googlePending}
            >
              <FieldSet disabled={isSubmitting || googlePending}>
                <FieldGroup className="gap-5">
                  {fields.map((config) => (
                    <form.Field key={config.name} name={config.name}>
                      {(field) => {
                        const invalid =
                          field.state.meta.isTouched &&
                          !field.state.meta.isValid
                        const fieldId = `${id}-${config.name}`
                        return (
                          <Field data-invalid={invalid}>
                            <FieldLabel htmlFor={fieldId}>
                              {config.label}
                            </FieldLabel>
                            <Input
                              id={fieldId}
                              name={field.name}
                              type={config.type ?? "text"}
                              autoComplete={config.autoComplete}
                              placeholder={config.placeholder}
                              value={field.state.value}
                              onBlur={field.handleBlur}
                              onChange={(event) => {
                                field.handleChange(event.target.value)
                              }}
                              aria-invalid={invalid}
                              aria-describedby={
                                invalid ? `${fieldId}-error` : undefined
                              }
                              required
                              className="h-12 rounded-xl px-4"
                            />
                            {invalid && (
                              <FieldError
                                id={`${fieldId}-error`}
                                errors={field.state.meta.errors}
                              />
                            )}
                          </Field>
                        )
                      }}
                    </form.Field>
                  ))}
                </FieldGroup>
              </FieldSet>
              <Button
                type="submit"
                disabled={isSubmitting || googlePending}
                className="h-12 w-full rounded-xl"
              >
                {isSubmitting
                  ? registration
                    ? "Creating account..."
                    : "Logging in..."
                  : registration
                    ? "Create account"
                    : "Log in"}
              </Button>
              {!registration && (
                <>
                  <FieldSeparator>or</FieldSeparator>
                  <Button
                    type="button"
                    variant="outline"
                    disabled={isSubmitting || googlePending}
                    onClick={() => void handleGoogleLogin()}
                    className="mt-6 h-12 w-full gap-2 rounded-xl"
                  >
                    <GoogleLogoIcon aria-hidden="true" className="size-5" />
                    {googlePending
                      ? "Connecting to Google..."
                      : "Continue with Google"}
                  </Button>
                </>
              )}
            </div>
          )}
        </form.Subscribe>
      </form>
      <p className="mt-6 text-center text-sm text-muted-foreground">
        {registration ? "Already have an account?" : "New here?"}{" "}
        <Link
          to={{
            pathname: registration ? "/login" : "/signup",
            search: inviteSearch,
          }}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {registration ? "Log in" : "Register"}
        </Link>
      </p>
    </div>
  )
}

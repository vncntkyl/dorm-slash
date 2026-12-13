import AuthForm from "@/components/auth-form"

export default function RegisterPage() {
  return (
    <main className="min-h-dvh bg-background px-7 pt-8 pb-[max(2rem,env(safe-area-inset-bottom))] sm:px-12 sm:pt-12">
      <AuthForm mode="register" />
    </main>
  )
}

import { createContext, useContext, useEffect, useState } from "react"
import type { ReactNode } from "react"
import { onAuthStateChanged } from "firebase/auth"
import type { User } from "firebase/auth"
import { doc, onSnapshot } from "firebase/firestore"
import { auth, db } from "@/firebase"
import { login, loginWithGoogle, logout, register } from "@/lib/auth"
import type { UserProfile } from "@/types/user"
import { publishFriendProfile } from "@/lib/user"

interface AuthContextValue {
  user: User | null
  profile: UserProfile | null
  loading: boolean
  error: Error | null
  login: typeof login
  loginWithGoogle: typeof loginWithGoogle
  register: typeof register
  logout: typeof logout
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<Error | null>(null)

  useEffect(() => {
    let unsubscribeProfile: (() => void) | undefined
    let generation = 0
    const unsubscribeAuth = onAuthStateChanged(
      auth,
      (nextUser) => {
        unsubscribeProfile?.()
        const currentGeneration = ++generation
        setUser(nextUser)
        setProfile(null)
        setError(null)
        setLoading(Boolean(nextUser))
        if (nextUser) {
          unsubscribeProfile = onSnapshot(
            doc(db, "users", nextUser.uid),
            (snapshot) => {
              if (currentGeneration !== generation) return
              const data = snapshot.exists()
                ? (snapshot.data() as UserProfile)
                : null
              setProfile(
                data
                  ? {
                      ...data,
                      nickname:
                        data.nickname?.trim() ||
                        (data.name?.trim().split(/\s+/)[0] || "User").slice(
                          0,
                          40
                        ),
                    }
                  : null
              )
              setLoading(false)
            },
            (profileError) => {
              if (currentGeneration !== generation) return
              setProfile(null)
              setError(profileError)
              setLoading(false)
            }
          )
        }
      },
      (authError) => {
        ++generation
        unsubscribeProfile?.()
        setUser(null)
        setProfile(null)
        setError(authError)
        setLoading(false)
      }
    )
    return () => {
      ++generation
      unsubscribeAuth()
      unsubscribeProfile?.()
    }
  }, [])

  useEffect(() => {
    if (!user || !profile) return
    let cancelled = false
    void publishFriendProfile(profile).catch((publishError: unknown) => {
      if (!cancelled)
        setError(
          publishError instanceof Error
            ? publishError
            : new Error("Unable to publish your friend profile.")
        )
    })
    return () => {
      cancelled = true
    }
  }, [user, profile])

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        error,
        login,
        loginWithGoogle,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error("useAuth must be used within an AuthProvider")
  return context
}

import {
  createUserWithEmailAndPassword,
  deleteUser,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth"
import { doc, runTransaction, setDoc } from "firebase/firestore"
import { auth, db } from "@/firebase"
import type { RegisterInput, UserProfile } from "@/types/user"
import { nicknameSchema } from "@/lib/auth-schemas"

export function login(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email.trim(), password)
}

export async function loginWithGoogle() {
  const provider = new GoogleAuthProvider()
  provider.setCustomParameters({ prompt: "select_account" })
  const credential = await signInWithPopup(auth, provider)
  const { user } = credential

  try {
    await runTransaction(db, async (transaction) => {
      const reference = doc(db, "users", user.uid)
      if ((await transaction.get(reference)).exists()) return
      const profile: UserProfile = {
        id: user.uid,
        auth_id: user.uid,
        name: user.displayName?.trim() || "Google user",
        nickname: (user.displayName?.trim().split(/\s+/)[0] || "User").slice(
          0,
          40
        ),
        avatar: "",
        mobile_number: user.phoneNumber ?? "",
        status: "active",
      }
      transaction.set(reference, profile)
    })
  } catch (error) {
    // Keep the Google account intact so profile creation can be retried.
    await signOut(auth).catch(() => undefined)
    throw error
  }
  return credential
}

export async function register(input: RegisterInput): Promise<UserProfile> {
  const nickname = nicknameSchema.parse(input.nickname)
  const name = input.name.trim()
  const mobile_number = input.mobile_number.trim()
  const avatar = input.avatar?.trim() ?? ""
  if (!name || !mobile_number)
    throw new Error("Name and mobile number are required.")
  if (/[\\/]/.test(avatar))
    throw new Error("Avatar must be a filename, not a path or URL.")

  const { user } = await createUserWithEmailAndPassword(
    auth,
    input.email.trim(),
    input.password
  )
  const profile: UserProfile = {
    id: user.uid,
    auth_id: user.uid,
    name,
    nickname,
    avatar,
    mobile_number,
    status: "active",
  }
  try {
    await setDoc(doc(db, "users", user.uid), profile)
  } catch (error) {
    // Remove the new Auth account if its profile cannot be saved.
    try {
      await deleteUser(user)
    } catch (cleanupError) {
      await signOut(auth).catch(() => undefined)
      throw new AggregateError(
        [error, cleanupError],
        "Profile creation failed and the Auth account could not be removed. Contact support before registering again.",
        { cause: cleanupError }
      )
    }
    throw error
  }
  return profile
}

export function logout() {
  return signOut(auth)
}

export function getUser() {
  const user = auth.currentUser

  if (!user) throw new Error("User not found. Please sign in.")

  return user
}

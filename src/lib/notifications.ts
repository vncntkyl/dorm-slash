import { auth, db, installations, messaging } from "@/firebase"

import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  Timestamp,
} from "firebase/firestore"

import {
  isSupported,
  onMessage,
  onRegistered,
  onUnregistered,
  register,
  unregister,
} from "firebase/messaging"
import { getId } from "firebase/installations"

import { toast } from "sonner"

const VAPID_KEY = import.meta.env.VITE_FIREBASE_VAPID_KEY

// Keep listeners alive while the application is running.
let stopRegisteredListener: (() => void) | undefined
let stopUnregisteredListener: (() => void) | undefined

// ------------------------------------
// SAVE DEVICE REGISTRATION
// ------------------------------------

async function saveDeviceRegistration(uid: string, installationId: string) {
  const deviceRef = doc(db, "users", uid, "pushDevices", installationId)

  await setDoc(
    deviceRef,
    {
      installationId,
      platform: "web",
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  )

  console.log("Device registration saved:", installationId)
}

// ------------------------------------
// START FCM REGISTRATION
// ------------------------------------

export async function registerNotifications(requestPermission = false) {
  const user = auth.currentUser

  if (!user) {
    throw new Error("You must be logged in.")
  }

  if (!(await isSupported())) {
    throw new Error("Push notifications are not supported.")
  }

  let permission = Notification.permission

  // Ask permission only when explicitly requested.
  if (permission === "default" && requestPermission) {
    permission = await Notification.requestPermission()
  }

  if (permission !== "granted") {
    throw new Error(
      permission === "denied"
        ? "Notification permission was denied."
        : "Notification permission has not been granted."
    )
  }

  const serviceWorkerRegistration = await navigator.serviceWorker.ready

  // Avoid registering duplicate listeners.
  stopRegisteredListener?.()
  stopUnregisteredListener?.()

  // Listen BEFORE calling register().
  stopRegisteredListener = onRegistered(messaging, async (installationId) => {
    console.log("Current Firebase Installation ID:", installationId)
    try {
      await saveDeviceRegistration(user.uid, installationId)
    } catch (error) {
      console.error("Failed to save device registration:", error)
    }
  })

  stopUnregisteredListener = onUnregistered(
    messaging,
    async (installationId) => {
      try {
        await deleteDoc(
          doc(db, "users", user.uid, "pushDevices", installationId)
        )

        console.log("Device registration removed:", installationId)
      } catch (error) {
        console.error("Failed to remove device registration:", error)
      }
    }
  )

  await register(messaging, {
    vapidKey: VAPID_KEY,
    serviceWorkerRegistration,
  })

  return {
    success: true,
    message: "Notification registration initiated.",
  }
}

// ------------------------------------
// UNREGISTER DEVICE
// ------------------------------------

export async function unregisterNotifications() {
  await unregister(messaging)

  console.log("Device unregistered from FCM.")
}

// ------------------------------------
// CHECK REGISTRATIONS
// ------------------------------------

interface Registration {
  installationId: string
  platform: string
  updatedAt: Timestamp
}
export async function getPushRegistrations() {
  try {
    const user = auth.currentUser

    if (!user) throw new Error("You must be signed in")

    const collectionRef = collection(db, "users", user.uid, "pushDevices")

    const registrationDocs = await getDocs(collectionRef)

    const registrations = registrationDocs.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as Registration),
    }))

    return registrations
  } catch (e) {
    console.log(e)
    if (e instanceof Error) {
      toast.error(e.message)
    }
    throw e
  }
}

export async function checkDeviceRegistration() {
  try {
    const fid = await getId(installations)
    const user = auth.currentUser

    if (!user) throw new Error("You must be signed in")

    const docRef = doc(db, "users", user.uid, "pushDevices", fid)

    const registration = await getDoc(docRef)

    return registration.exists()
  } catch (e) {
    console.log(e)
    if (e instanceof Error) {
      toast.error(e.message)
    }
    throw e
  }
}

// ------------------------------------
// FOREGROUND NOTIFICATIONS
// ------------------------------------

export function listenForNotifications(
  callback: Parameters<typeof onMessage>[1]
) {
  return onMessage(messaging, callback)
}

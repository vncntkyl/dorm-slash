import {
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from "firebase/firestore"
import { getUser } from "./auth"
import { db } from "@/firebase"
import type { AppActivity } from "./notification-service"

export type NotificationItem = AppActivity & { id: string }
export async function getNotifications(): Promise<NotificationItem[]> {
  const user = getUser()

  const collectionRef = collection(db, "users", user.uid, "notifications")

  const collectionQuery = query(collectionRef, orderBy("createdAt", "desc"))
  const notifications = await getDocs(collectionQuery)

  return notifications.docs.map((doc) => ({
    id: doc.id,
    ...(doc.data() as AppActivity),
  }))
}
export async function getNotification(
  notificationId: string
): Promise<NotificationItem> {
  const user = getUser()

  const docRef = doc(db, "users", user.uid, "notifications", notificationId)

  const snapshot = await getDoc(docRef)

  if (!snapshot.exists()) throw new Error("Notification is missing")

  return {
    id: snapshot.id,
    ...(snapshot.data() as AppActivity),
  }
}
export function subscribeNotifications(
  callback: (notifications: NotificationItem[]) => void
) {
  const user = getUser()

  const collectionRef = collection(db, "users", user.uid, "notifications")
  const collectionQuery = query(collectionRef, orderBy("createdAt", "desc"))
  return onSnapshot(collectionQuery, (snapshot) => {
    const notifications = snapshot.docs.map((doc) => ({
      id: doc.id,
      ...(doc.data() as AppActivity),
    }))
    callback(notifications)
  })
}

export async function readNotification(notificationId: string) {
  const user = getUser()

  const collectionRef = doc(
    db,
    "users",
    user.uid,
    "notifications",
    notificationId
  )

  await updateDoc(collectionRef, { readAt: serverTimestamp() })
  return "success"
}

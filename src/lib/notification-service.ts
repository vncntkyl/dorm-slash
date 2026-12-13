import { auth, db } from "@/firebase"
import {
  CheckCircleIcon,
  HandsClappingIcon,
  HandshakeIcon,
  ReceiptIcon,
  UsersFourIcon,
} from "@phosphor-icons/react"
import {
  collection,
  doc,
  serverTimestamp,
  writeBatch,
  type Timestamp,
} from "firebase/firestore"
import { toast } from "sonner"
const WORKER_URL = import.meta.env.VITE_WORKER_URL

const notificationTypes = [
  {
    key: "friend_request_received",
    icon: HandsClappingIcon,
    title: "New Friend Request",
    body: "{user} sent you a friend request.",
    url: "/friends",
  },
  {
    key: "friend_request_accepted",
    icon: HandsClappingIcon,
    title: "Friend Request Accepted",
    body: "{user} accepted your friend request.",
    url: "/friends",
  },
  {
    key: "group_join_request",
    icon: UsersFourIcon,
    title: "New Join Request",
    body: "{user} wants to join your group  {group}.",
    url: "/groups",
  },
  {
    key: "group_join_accepted",
    icon: UsersFourIcon,
    title: "You're in!",
    body: "Your request to join {group} group was accepted. Share bills now!",
    url: "/groups",
  },
  {
    key: "bill_created",
    icon: ReceiptIcon,
    title: "New Bill Added",
    body: "{user} added {bill} bill to {group} group.",
    url: "/groups/{groupId}/bills/{billId}",
  },
  {
    key: "bill_settled",
    icon: HandshakeIcon,
    title: "Bill Settled!",
    body: "{user} settled their bills with you.",
    url: "/settle?user={userId}",
  },
  {
    key: "bill_received",
    icon: CheckCircleIcon,
    title: "Payment Received!",
    body: "{user} has received your payment of {amount}.",
    url: "/activities",
  },
] as const

export const notificationTypesMap = new Map(
  notificationTypes.map((type) => {
    return [type.key, type]
  })
)

export type AppNotificationConfig = (typeof notificationTypes)[number]
export type AppNotificationType = (typeof notificationTypes)[number]["key"]

export interface AppActivity {
  type: AppNotificationType
  title: string
  body: string
  userId: string
  userAvatar: string
  userName: string
  url: string
  params: Record<string, string>
  createdAt: Timestamp
  readAt: Timestamp | null
}

export type ActivityRecord = Omit<AppActivity, "createdAt" | "readAt">

export async function createNotification(
  activity: ActivityRecord,
  recipientIds: string[]
) {
  try {
    const user = auth.currentUser
    if (!user) throw new Error("You need to sign in to create notification.")

    // Remove duplicate recipients and exclude the actor
    const recipients = [...new Set(recipientIds)].filter(
      (uid) => uid !== user.uid
    )

    const batch = writeBatch(db)

    const notifications = []

    for (const recipientId of recipients) {
      const notificationRef = doc(
        collection(db, "users", recipientId, "notifications")
      )

      batch.set(notificationRef, {
        ...activity,
        createdAt: serverTimestamp(),
        readAt: null,
      })

      notifications.push({
        recipientId,
        notificationId: notificationRef.id,
      })
    }
    await batch.commit()

    console.log("sending...", notifications)

    const results = await Promise.allSettled(
      notifications.map(({ recipientId, notificationId }) =>
        sendPushNotification({
          recipientId,
          notificationId,
        })
      )
    )
    console.log(results)
  } catch (e) {
    console.log(e)
    if (e instanceof Error) {
      toast.error(e.message)
    }
    throw e
  }
}

interface NotificationPayload {
  recipientId: string
  notificationId: string
}
/**Pushes the notification created after adding to firebase */
export async function sendPushNotification(payload: NotificationPayload) {
  const user = auth.currentUser

  if (!user) {
    throw new Error("User is not authenticated")
  }

  const idToken = await user.getIdToken()

  const response = await fetch(`${WORKER_URL}/send`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
    body: JSON.stringify(payload),
  })

  if (!response.ok) {
    throw new Error("Failed to send push notification")
  }

  return response.json()
}

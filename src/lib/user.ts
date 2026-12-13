import {
  addDoc,
  collection,
  collectionGroup,
  doc,
  getDoc,
  getDocs,
  query,
  where,
  writeBatch,
  orderBy,
  startAt,
  endAt,
  limit,
  runTransaction,
  serverTimestamp,
  type WithFieldValue,
  updateDoc,
  QueryDocumentSnapshot,
  onSnapshot,
} from "firebase/firestore"
import { auth, db } from "@/firebase"
import type {
  ConnectionData,
  ConnectionProfile,
  FriendProfile,
  UserConnection,
  UserProfile,
} from "@/types/user"
import {
  createNotification,
  notificationTypesMap,
  type ActivityRecord,
} from "./notification-service"
import { getUser } from "./auth"

export interface InviteUser {
  nickname: string
  avatar: string
}

export async function getUserProfile(): Promise<UserProfile> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")

  const reference = doc(db, "users", user.uid)

  const userSnapshot = await getDoc(reference)

  if (!userSnapshot.exists()) {
    throw new Error("User not found.")
  }

  return {
    ...(userSnapshot.data() as UserProfile),
    id: user.uid,
  }
}

/** Publish display-only profiles for signed-in nickname searches and invites. */
export async function publishFriendProfile(
  profile: UserProfile
): Promise<void> {
  const user = auth.currentUser
  if (!user || profile.auth_id !== user.uid)
    throw new Error("You must be signed in as this user.")
  const batch = writeBatch(db)
  batch.set(doc(db, "users", user.uid, "friend_profile", "public"), {
    name: profile.name,
    nickname: profile.nickname,
    avatar: profile.avatar,
    nickname_search: profile.nickname.toLowerCase(),
  })
  batch.set(doc(db, "invite_profiles", user.uid), {
    nickname: profile.nickname,
    avatar: profile.avatar,
  })
  await batch.commit()
}

/** Search only public nicknames; never load a directory for an empty query. */
export async function searchFriendsByNickname(
  value: string
): Promise<FriendProfile[]> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")
  const nickname = value.trim().toLowerCase()
  if (!nickname || nickname.length > 40) return []
  const results = await getDocs(
    query(
      collectionGroup(db, "friend_profile"),
      orderBy("nickname_search"),
      startAt(nickname),
      endAt(`${nickname}\uf8ff`),
      limit(20)
    )
  )
  return results.docs.flatMap((snapshot) => {
    const id = snapshot.ref.parent.parent?.id
    const data = snapshot.data()
    if (
      !id ||
      id === user.uid ||
      snapshot.id !== "public" ||
      typeof data.nickname !== "string" ||
      typeof data.avatar !== "string" ||
      typeof data.name !== "string"
    )
      return []
    return [
      { id, nickname: data.nickname, avatar: data.avatar, name: data.name },
    ]
  })
}

/**
 * Send a friend request to the selected user.
 * @param userId the friend to be added.
 */
export async function sendConnectionRequest(
  userId: string
): Promise<"sent" | "already-connected"> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")
  const uid = user.uid
  if (userId === uid) throw new Error("You can't add yourself.")
  if (await areAlreadyConnected(userId)) return "already-connected"

  const connections = collection(db, "connections")

  const connectionRequest: WithFieldValue<UserConnection> = {
    sender_id: uid,
    requested_by: "sender",
    receiver_id: userId,
    status: "pending",
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
  }
  await addDoc(connections, connectionRequest)

  const currentUserProfile = await getUserProfile()

  const activityConfig = notificationTypesMap.get("friend_request_received")!

  const activity: ActivityRecord = {
    type: activityConfig.key,
    title: activityConfig.title,
    body: activityConfig.body,
    url: "/friends",
    userId: currentUserProfile.id,
    userAvatar: currentUserProfile.avatar,
    userName: currentUserProfile.nickname,
    params: {
      user: currentUserProfile.nickname,
    },
  }

  await createNotification(activity, [userId])
  return "sent"
}

function getFriendshipData(
  sent: QueryDocumentSnapshot[],
  received: QueryDocumentSnapshot[],
  uid: string
) {
  const friendIds = new Set<string>()
  const connectionList = new Map<string, ConnectionData>()

  for (const snapshot of [...sent, ...received]) {
    const connection = snapshot.data()

    // Only include accepted friendships
    if (connection.status !== "accepted") continue

    const friendId =
      connection.sender_id === uid
        ? connection.receiver_id
        : connection.sender_id

    if (typeof friendId === "string" && friendId && friendId !== uid) {
      friendIds.add(friendId)

      connectionList.set(friendId, {
        connection_id: snapshot.id,
        sender_id: connection.sender_id,
        status: connection.status,
      })
    }
  }

  return { friendIds, connectionList }
}

async function getFriendProfiles(
  friendIds: Set<string>,
  connectionList: Map<string, ConnectionData>
) {
  const friends = await Promise.all(
    Array.from(friendIds, async (id): Promise<FriendProfile> => {
      const snapshot = await getDoc(
        doc(db, "users", id, "friend_profile", "public")
      )
      if (snapshot.exists()) {
        const data = snapshot.data()
        return {
          id,
          name: data.name,
          nickname: data.nickname,
          avatar: data.avatar,
        }
      }
      // Older accounts publish their full display profile on their next sign-in.
      const invite = await getInviteUser(id)
      return {
        id,
        name: "",
        nickname: invite?.nickname || "Friend",
        avatar: invite?.avatar || "",
      }
    })
  )
  return friends.map((item) => {
    const connectionDetails = connectionList.get(item.id)
    if (!connectionDetails) {
      throw new Error("Connection not found!")
    }
    return {
      ...item,
      ...connectionDetails,
    }
  })
}

/** Get unique accepted friends, whether the current user sent or received the connection. */
export async function getFriendships(): Promise<ConnectionProfile[]> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")
  const uid = user.uid
  const connections = collection(db, "connections")
  // Query each participant field separately; no composite indexes are needed.
  const [sent, received] = await Promise.all([
    getDocs(query(connections, where("sender_id", "==", uid))),
    getDocs(query(connections, where("receiver_id", "==", uid))),
  ])
  const friendIds = new Set<string>()
  const connectionList = new Map<string, ConnectionData>()
  for (const snapshot of [...sent.docs, ...received.docs]) {
    const connection = snapshot.data()
    const connectionId = snapshot.id
    // if (connection.status !== "accepted") continue
    const friendId =
      connection.sender_id === uid
        ? connection.receiver_id
        : connection.sender_id
    if (typeof friendId === "string" && friendId && friendId !== uid) {
      friendIds.add(friendId)
      connectionList.set(friendId, {
        connection_id: connectionId,
        sender_id: connection.sender_id,
        status: connection.status,
      })
    }
  }

  const mappedFriends = await getFriendProfiles(friendIds, connectionList)
  return mappedFriends
    .filter((friend) => friend.status !== "cancelled")
    .sort((first, second) => first.nickname.localeCompare(second.nickname))
}

/** Subscribe to connection changes */
export function subscribeFriendships(
  callback: (friends: ConnectionProfile[]) => void,
  onError?: (error: Error) => void
) {
  const user = getUser()

  if (!user) throw new Error("You must be signed in.")

  const uid = user.uid
  const connections = collection(db, "connections")

  let sentDocs: QueryDocumentSnapshot[] = []
  let receivedDocs: QueryDocumentSnapshot[] = []

  let sentLoaded = false
  let receivedLoaded = false
  let requestVersion = 0

  const update = async () => {
    if (!sentLoaded || !receivedLoaded) return

    const version = ++requestVersion

    try {
      const { friendIds, connectionList } = getFriendshipData(
        sentDocs,
        receivedDocs,
        uid
      )

      // Replace this with your existing profile-fetching logic
      const friends = await getFriendProfiles(friendIds, connectionList)

      // Prevent outdated async requests from overwriting newer data
      if (version !== requestVersion) return

      callback(friends)
    } catch (error) {
      onError?.(
        error instanceof Error
          ? error
          : new Error("Failed to retrieve friendships.")
      )
    }
  }

  const unsubscribeSent = onSnapshot(
    query(connections, where("sender_id", "==", uid)),
    (snapshot) => {
      sentDocs = snapshot.docs
      sentLoaded = true
      void update()
    },
    onError
  )

  const unsubscribeReceived = onSnapshot(
    query(connections, where("receiver_id", "==", uid)),
    (snapshot) => {
      receivedDocs = snapshot.docs
      receivedLoaded = true
      void update()
    },
    onError
  )

  return () => {
    // Invalidate pending async requests
    requestVersion++

    unsubscribeSent()
    unsubscribeReceived()
  }
}

/** Resolve the `u` search parameter without exposing the private user document. */
export async function getInviteUser(
  userId: string | null
): Promise<InviteUser | null> {
  if (
    !userId ||
    userId.length > 128 ||
    /[\\/]/.test(userId) ||
    Array.from(userId).some((character) => character.charCodeAt(0) < 32) ||
    userId.trim() !== userId
  )
    return null
  const snapshot = await getDoc(doc(db, "invite_profiles", userId))
  if (!snapshot.exists()) return null
  const data = snapshot.data()
  if (
    typeof data.nickname !== "string" ||
    !data.nickname.trim() ||
    typeof data.avatar !== "string"
  )
    return null
  return { nickname: data.nickname, avatar: data.avatar }
}

/** Publish only the two fields needed by invite recipients. */
export async function publishInviteProfile(
  avatarOverride?: string
): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")
  await runTransaction(db, async (transaction) => {
    const reference = doc(db, "users", user.uid)
    const snapshot = await transaction.get(reference)
    if (!snapshot.exists()) throw new Error("Your profile could not be found.")
    const data = snapshot.data()
    const nickname =
      data.nickname?.trim() ||
      (data.name?.trim().split(/\s+/)[0] || "User").slice(0, 40)
    const avatar = avatarOverride ?? data.avatar ?? ""
    // Backfill legacy nicknames while keeping the public projection consistent.
    if (avatarOverride !== undefined || data.nickname !== nickname) {
      transaction.update(reference, { nickname, avatar })
    }
    transaction.set(doc(db, "invite_profiles", user.uid), { nickname, avatar })
  })
}

/** Check accepted connections in either direction, including legacy records. */
export async function areAlreadyConnected(otherUid: string): Promise<boolean> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")
  const connections = collection(db, "connections")
  const [sent, received] = await Promise.all([
    getDocs(query(connections, where("sender_id", "==", user.uid))),
    getDocs(query(connections, where("receiver_id", "==", user.uid))),
  ])
  return [...sent.docs, ...received.docs].some((snapshot) => {
    const connection = snapshot.data()
    return (
      connection.status === "accepted" &&
      (connection.sender_id === user.uid
        ? connection.receiver_id === otherUid
        : connection.sender_id === otherUid)
    )
  })
}

/** Accept a user friend request, rechecking existing friendships before writing. */
export async function acceptFriendRequest(
  senderUid: string
): Promise<"accepted" | "already-connected"> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")
  const currentUserId = user.uid
  if (senderUid === currentUserId) throw new Error("You can't add yourself.")
  if (await areAlreadyConnected(senderUid)) return "already-connected"

  const reference = collection(db, "connections")

  const connection: WithFieldValue<UserConnection> = {
    sender_id: senderUid,
    receiver_id: currentUserId,
    requested_by: "sender",
    created_at: serverTimestamp(),
    updated_at: serverTimestamp(),
    status: "accepted",
  }

  await addDoc(reference, connection)
  return "accepted"
}
/** Remove a friend request */
export async function removeFriendRequest(connectionId: string) {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")

  const reference = doc(db, "connections", connectionId)
  await updateDoc(reference, {
    status: "cancelled",
    updated_at: serverTimestamp(),
  })
  return "cancelled"
}
export async function updateFriendRequest(
  connectionId: string,
  status: string
) {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in.")

  const reference = doc(db, "connections", connectionId)
  await updateDoc(reference, { status, updated_at: serverTimestamp() })
  const connectionSnapshot = await getDoc(reference)

  if (!connectionSnapshot.exists()) throw new Error("Friend not found.")

  const connection = connectionSnapshot.data() as ConnectionProfile
  const currentUserProfile = await getUserProfile()

  const activityConfig = notificationTypesMap.get("friend_request_accepted")!

  const activity: ActivityRecord = {
    type: activityConfig.key,
    title: activityConfig.title,
    body: activityConfig.body,
    url: "/friends",
    userId: currentUserProfile.id,
    userAvatar: currentUserProfile.avatar,
    userName: currentUserProfile.nickname,
    params: {
      user: currentUserProfile.nickname,
    },
  }

  await createNotification(activity, [connection.sender_id])
  return "success"
}
/** Save the avatar seed for the current user's profile. */
export async function changeAvatar(seed: string): Promise<void> {
  const user = auth.currentUser
  if (!user) throw new Error("You must be signed in to change your avatar.")

  const avatar = seed.trim()
  if (!avatar || avatar.length > 200 || /[\\/]/.test(avatar)) {
    throw new Error("Choose a valid avatar before saving.")
  }

  await publishInviteProfile(avatar)
}

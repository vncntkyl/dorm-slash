import {
  arrayUnion,
  collection,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  where,
} from "firebase/firestore"
import { auth, db } from "@/firebase"
import type {
  FriendProfile,
  Group,
  GroupRequest,
  GroupWithMembers,
  JoinRequest,
} from "@/types/user"
import { getUserProfile } from "./user"
import {
  createNotification,
  notificationTypesMap,
  type ActivityRecord,
} from "./notification-service"
import { getUser } from "./auth"
import { isGroupInviteCode } from "./group-invite"

export async function createGroup(value: string) {
  const user = auth.currentUser
  if (!user) throw new Error("Sign in to create a group.")
  const name = value.trim()
  if (!name || name.length > 80)
    throw new Error("Enter a group name of 1-80 characters.")
  const reference = doc(collection(db, "groups"))
  await setDoc(reference, {
    name,
    owner_id: user.uid,
    member_ids: [user.uid],
    created_at: serverTimestamp(),
  })
  return reference.id
}

export async function getGroups() {
  const user = auth.currentUser
  if (!user) throw new Error("Sign in to view your groups.")
  const snapshots = await getDocs(
    query(
      collection(db, "groups"),
      where("member_ids", "array-contains", user.uid)
    )
  )
  return snapshots.docs.map((snapshot) => ({
    id: snapshot.id,
    name: snapshot.data().name as string,
    member_ids: snapshot.data().member_ids as string[],
  }))
}

export async function getGroupMembers(
  memberIds: string[]
): Promise<FriendProfile[]> {
  const members = await Promise.all(
    memberIds.map(async (member) => {
      const memberSnapshot = await getDoc(
        doc(db, "users", member, "friend_profile", "public")
      )

      if (!memberSnapshot.exists()) throw new Error("Member cannot be found.")

      const memberData = memberSnapshot.data() as FriendProfile
      return {
        ...memberData,
        id: member,
      }
    })
  )
  return members.filter((member): member is FriendProfile => member !== null)
}

export async function getGroupJoinRequests(
  groupId: string
): Promise<JoinRequest[]> {
  const requestSnapshots = await getDocs(
    query(
      collection(db, "groups", groupId, "join_requests"),
      where("status", "==", "pending")
    )
  )

  const requests = await Promise.all(
    requestSnapshots.docs.map(async (requestDoc) => {
      const requestData = requestDoc.data() as GroupRequest

      const userSnapshot = await getDoc(
        doc(db, "users", requestData.user_id, "friend_profile", "public")
      )

      if (!userSnapshot.exists()) return null

      return {
        id: requestDoc.id,
        user: userSnapshot.data() as FriendProfile,
        created_at: requestData.created_at,
        status: requestData.status,
      } satisfies JoinRequest
    })
  )
  return requests.filter((request): request is JoinRequest => request !== null)
}

async function mapGroupData(
  groupId: string,
  groupData: Group,
  userId: string
): Promise<GroupWithMembers> {
  if (!groupData.member_ids.includes(userId)) {
    throw new Error("Sorry you do not belong to this group.")
  }

  const [members, requests] = await Promise.all([
    getGroupMembers(groupData.member_ids),
    groupData.owner_id === userId
      ? getGroupJoinRequests(groupId)
      : Promise.resolve([]),
  ])

  return {
    name: groupData.name,
    owner_id: groupData.owner_id,
    created_at: groupData.created_at,
    members,
    join_requests: requests,
  }
}

export async function getGroup(groupId?: string): Promise<GroupWithMembers> {
  const user = getUser()

  if (!groupId) throw new Error("Sign in to view your group")

  const snapshot = await getDoc(doc(db, "groups", groupId))

  if (!snapshot.exists()) {
    throw new Error("Group cannot be found. Please try again later")
  }

  return mapGroupData(groupId, snapshot.data() as Group, user.uid)
}

export function subscribeGroupChanges(
  callback: (group: GroupWithMembers) => void,
  groupId?: string,
  onError?: (error: Error) => void
) {
  const user = getUser()

  if (!groupId) throw new Error("Sign in to view your group")

  const docRef = doc(db, "groups", groupId)

  return onSnapshot(
    docRef,
    async (snapshot) => {
      try {
        if (!snapshot.exists()) {
          throw new Error("Group not found.")
        }

        const group = await mapGroupData(
          groupId,
          snapshot.data() as Group,
          user.uid
        )

        callback(group)
      } catch (error) {
        onError?.(
          error instanceof Error
            ? error
            : new Error("Failed to retrieve group.")
        )
      }
    },
    (error) => {
      onError?.(error)
    }
  )
}
function groupInviteRefs(code: string) {
  const user = getUser()
  if (!isGroupInviteCode(code))
    throw new Error("Enter a valid group invite code.")
  const groupRef = doc(db, "groups", code)
  const requestRef = doc(groupRef, "join_requests", user.uid)
  return { user, groupRef, requestRef }
}

export async function getGroupInvitation(code: string) {
  const { user, groupRef, requestRef } = groupInviteRefs(code)
  const [group, request] = await Promise.all([
    getDoc(groupRef),
    getDoc(requestRef),
  ])
  if (!group.exists()) return null

  const data = group.data() as Group
  return {
    name: data.name,
    isMember: data.member_ids.includes(user.uid),
    status: (request.data() as GroupRequest | undefined)?.status,
  }
}

export async function requestGroupMembership(code: string) {
  const { user, groupRef, requestRef } = groupInviteRefs(code)
  const result = await runTransaction(db, async (transaction) => {
    const group = await transaction.get(groupRef)
    if (!group.exists())
      throw new Error("This group invite is no longer available.")
    const { name, member_ids, owner_id } = group.data() as Group
    if (member_ids.includes(user.uid)) {
      return { invitation: { name, isMember: true, status: undefined } }
    }
    const existing = await transaction.get(requestRef)
    if (existing.exists()) {
      return {
        invitation: {
          name,
          isMember: false,
          status: (existing.data() as GroupRequest).status,
        },
      }
    }
    transaction.set(requestRef, {
      user_id: user.uid,
      status: "pending",
      created_at: serverTimestamp(),
    })
    return {
      invitation: { name, isMember: false, status: "pending" as const },
      ownerId: owner_id,
    }
  })

  if (result.ownerId) {
    void notifyGroupRequest(
      "group_join_request",
      code,
      result.invitation.name,
      result.ownerId
    )
  }
  return result.invitation
}

export async function updateJoinRequest(
  groupId: string,
  userId: string,
  status: "accepted" | "rejected"
) {
  const user = getUser()
  const groupRef = doc(db, "groups", groupId)
  const requestRef = doc(groupRef, "join_requests", userId)
  const groupName = await runTransaction(db, async (transaction) => {
    const group = (await transaction.get(groupRef)).data() as Group | undefined
    if (!group || group.owner_id !== user.uid) {
      throw new Error("Only the group owner can review join requests.")
    }
    const request = (await transaction.get(requestRef)).data() as
      GroupRequest | undefined
    if (request?.status !== "pending") {
      throw new Error("This join request is no longer pending.")
    }
    transaction.update(requestRef, { status, updated_at: serverTimestamp() })
    if (status === "accepted") {
      transaction.update(groupRef, {
        member_ids: arrayUnion(userId),
        updated_at: serverTimestamp(),
      })
    }
    return group.name
  })

  if (status === "accepted") {
    void notifyGroupRequest("group_join_accepted", groupId, groupName, userId)
  }
  return status
}

async function notifyGroupRequest(
  type: "group_join_request" | "group_join_accepted",
  groupId: string,
  groupName: string,
  recipientId: string
) {
  try {
    const profile = await getUserProfile()
    const config = notificationTypesMap.get(type)!
    const activity: ActivityRecord = {
      type,
      title: config.title,
      body: config.body,
      url: `/groups/${groupId}`,
      userId: profile.id,
      userAvatar: profile.avatar,
      userName: profile.nickname,
      params: { user: profile.nickname, group: groupName },
    }
    await createNotification(activity, [recipientId])
  } catch (error) {
    console.error("Unable to send the group join notification.", error)
  }
}

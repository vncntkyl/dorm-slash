import type { Timestamp } from "firebase/firestore"

export type UserStatus = "active" | "inactive" | "suspended"

export type ConnectionStatus =
  "pending" | "accepted" | "rejected" | "blocked" | "cancelled"

export interface UserProfile {
  id: string
  auth_id: string
  name: string
  nickname: string
  avatar: string
  mobile_number: string
  status: UserStatus
}

export interface RegisterInput {
  email: string
  password: string
  name: string
  nickname: string
  mobile_number: string
  avatar?: string
}

export interface UserConnection {
  sender_id: string
  receiver_id: string
  requested_by: "sender" | "receiver"
  status: ConnectionStatus
  created_at: Timestamp
  updated_at: Timestamp
}

export interface FriendProfile {
  id: string
  name: string
  nickname: string
  avatar: string
}
export type ConnectionData = Pick<UserConnection, "sender_id" | "status"> & {
  connection_id: string
}
export type ConnectionProfile = FriendProfile & ConnectionData

export interface Group {
  member_ids: string[]
  name: string
  owner_id: string
  created_at: Timestamp
}

export interface GroupRequest {
  user_id: string
  status: ConnectionStatus
  created_at: Timestamp
}

export interface JoinRequest {
  id: string;
  user: FriendProfile
  status: ConnectionStatus
  created_at: Timestamp
}

export type GroupWithMembers = Omit<Group, "member_ids"> & {
  members: FriendProfile[]
  join_requests:JoinRequest[]
}

import {
  createGroup,
  getGroup,
  getGroups,
  subscribeGroupChanges,
  updateJoinRequest,
} from "@/lib/groups"
import {
  getFriendships,
  removeFriendRequest,
  searchFriendsByNickname,
  subscribeFriendships,
  updateFriendRequest,
} from "@/lib/user"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"
import { toast } from "sonner"
export const useConnections = (userId?: string) => {
  const queryClient = useQueryClient()

  const queryKey = ["connections", userId]

  const query = useQuery({
    queryKey,
    queryFn: getFriendships,
    staleTime: 60 * 10 * 1000,
    enabled: !!userId,
  })

  useEffect(() => {
    const unsubscribe = subscribeFriendships((friends) => {
      queryClient.setQueryData(queryKey, friends)
    })

    return unsubscribe
  }, [queryClient])
  return query
}

export const useConnectionSearch = (query: string, userId?: string) => {
  return useQuery({
    queryKey: ["friend-search", userId, query],
    queryFn: () => searchFriendsByNickname(query),
    enabled: !!userId,
    retry: false,
  })
}

export const useGroups = (userId?: string) => {
  return useQuery({
    queryKey: ["groups", { userId }],
    queryFn: getGroups,
    enabled: !!userId,
    staleTime: 60 * 10 * 1000,
  })
}

export const useGroup = (groupId?: string) => {
  const queryClient = useQueryClient()

  const queryKey = ["groups", { groupId }]

  const query = useQuery({
    queryKey,
    queryFn: async () => getGroup(groupId),
    staleTime: 60 * 10 * 1000,
    enabled: !!groupId,
  })

  useEffect(() => {
    if(!groupId) return;
    
    const unsubscribe = subscribeGroupChanges((group) => {
      queryClient.setQueryData(queryKey, group)
    }, groupId)

    return unsubscribe
  }, [queryClient])
  return query
}
export const useCreateGroup = (userId?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (value: string) => createGroup(value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["groups", { userId }] })
      toast.success("Group created! Invite your people when you're ready.")
    },
  })
}

export const useCancelFriendRequest = (userId?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (connectionId: string) =>
      removeFriendRequest(connectionId),
    onSuccess: (data) => {
      console.log(data)
      queryClient.invalidateQueries({ queryKey: ["connections", userId] })
      toast.success("Request removed")
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })
}

export const useUpdateFriendRequest = (userId?: string) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      connectionId,
      status,
    }: {
      connectionId: string
      status: string
    }) => updateFriendRequest(connectionId, status),
    onSuccess: (data, request) => {
      console.log(data)
      queryClient.invalidateQueries({ queryKey: ["connections", userId] })
      toast.success(
        request.status === "accepted"
          ? `You are now friends!`
          : "Friend request rejected."
      )
    },
  })
}

export const useUpdateJoinRequest = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async ({
      groupId,
      userId,
      status,
    }: {
      groupId: string
      userId: string
      status: "accepted" | "rejected"
    }) => updateJoinRequest(groupId, userId, status),
    onSuccess: (_, request) => {
      queryClient.invalidateQueries({
        queryKey: ["groups", { userId: request.userId }],
      })
      queryClient.invalidateQueries({
        queryKey: ["groups", { groupId: request.groupId }],
      })
      toast.success(
        request.status === "accepted"
          ? `Member has been added to your group.`
          : "Join request rejected."
      )
    },
    onError: (error) => {
      toast.error(error.message)
    },
  })
}

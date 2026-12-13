import {
  getNotification,
  getNotifications,
  readNotification,
  subscribeNotifications,
} from "@/lib/activities"
import { getUser } from "@/lib/auth"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect } from "react"

export const useNotifications = () => {
  const queryClient = useQueryClient()
  const user = getUser()

  const queryKey = ["notifications", user.uid]

  const query = useQuery({
    queryKey,
    queryFn: getNotifications,
  })

  useEffect(() => {
    const unsubscribe = subscribeNotifications((notifications) => {
      queryClient.setQueryData(queryKey, notifications)
    })

    return unsubscribe
  }, [queryClient])
  return query
}
export const useNotification = (notificationId?: string) => {
  const user = getUser()

  const queryKey = ["notifications", user.uid, notificationId]

  return useQuery({
    queryKey,
    queryFn: async () => getNotification(notificationId!),
    enabled: !!notificationId,
    staleTime: 10 * 60 * 1000,
  })
}

export const useReadNotification = () => {
  const queryClient = useQueryClient()
  const user = getUser()
  return useMutation({
    mutationFn: async ({ notificationId }: { notificationId: string }) =>
      readNotification(notificationId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["notifications", user.uid] })
    },
  })
}

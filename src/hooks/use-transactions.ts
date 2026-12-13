import { auth } from "@/firebase"
import { getUser } from "@/lib/auth"
import {
  createBill,
  getBill,
  getBills,
  getGroupBills,
  getPayment,
  getPersonalBills,
  receivePayment,
  settleBill,
} from "@/lib/bills"
import type { Bill } from "@/types/bills"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"

export const useBill = (groupId?: string, billId?: string) => {
  return useQuery({
    queryKey: ["bills", { groupId }, { billId }],
    queryFn: async () => getBill(groupId!, billId!),
    staleTime: 10 * 60 * 1000,
    enabled: !!groupId && !!billId,
  })
}

export const useBills = () => {
  const user = getUser()
  return useQuery({
    queryKey: ["bills", { user: user.uid }],
    queryFn: getBills,
    staleTime: 10 * 60 * 1000,
    enabled: !!user.uid,
  })
}

export const useBillPayment = (
  groupId?: string,
  billId?: string,
  payerId?: string
) => {
  return useQuery({
    queryKey: ["bills", { groupId, billId, payerId }],
    queryFn: async () => getPayment(groupId!, billId!, payerId!),
    enabled: !!groupId && !!billId && !!payerId,
    staleTime: 10 * 60 * 1000,
  })
}

export const usePersonalBills = () => {
  const user = auth.currentUser

  return useQuery({
    queryKey: ["bills", user?.uid],
    queryFn: getPersonalBills,
    enabled: !!user,
    staleTime: 10 * 60 * 1000,
  })
}
export const useGroupBills = (group_id?: string) => {
  const user = auth.currentUser

  return useQuery({
    queryKey: ["bills", { groupId: group_id }],
    queryFn: async () => getGroupBills(group_id!),
    enabled: !!user && Boolean(group_id),
    staleTime: 10 * 60 * 1000,
  })
}
export const useCreateBill = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: Omit<Bill, "id">) => createBill(data),
    onSuccess: (_, data) => {
      toast.success("Bill created successfully!")
      queryClient.invalidateQueries({
        queryKey: ["bills", { groupId: data.group_id }],
      })
    },
    onError: (error) => {
      console.log(error)
      toast.error(error.message)
    },
  })
}

export const useSettleBill = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (bills: Record<string, string[]>) => {
      await Promise.all(
        Object.entries(bills).map(([groupId, billIds]) =>
          settleBill(groupId, billIds)
        )
      )
    },
    onSuccess: (_, data) => {
      toast.success("Bill settled!")
      queryClient.invalidateQueries({
        queryKey: ["bills", { groupId: data.group_id }],
      })
    },
    onError: (error) => {
      console.log(error)
      toast.error(error.message)
    },
  })
}

export const useReceivePayment = () => {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      groupId,
      billId,
      payerId,
      paymentId,
      notificationRef,
    }: {
      groupId: string
      billId: string
      payerId: string
      paymentId: string
      notificationRef: string
    }) => receivePayment(groupId, billId, paymentId, payerId, notificationRef),
    onSuccess: (_, { groupId, billId, payerId }) => {
      toast.success("Bill settled!")
      queryClient.invalidateQueries({
        queryKey: ["bills", { groupId }],
      })
      queryClient.invalidateQueries({
        queryKey: ["bills", { groupId, billId, payerId }],
      })
    },
    onError: (error) => {
      console.log(error)
      toast.error(error.message)
    },
  })
}

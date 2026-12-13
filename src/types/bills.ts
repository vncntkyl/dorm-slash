import {
  BasketIcon,
  CalendarDotsIcon,
  ChartPieSliceIcon,
  DropIcon,
  GlobeIcon,
  HandshakeIcon,
  HouseIcon,
  LightningIcon,
  ListIcon,
  PackageIcon,
  BroomIcon,
  WashingMachineIcon,
} from "@phosphor-icons/react"
import { differenceInCalendarDays, max, min, startOfDay } from "date-fns"
import type { FieldValue, Timestamp } from "firebase/firestore"
import type { FriendProfile } from "./user"

export const billCategories = [
  {
    icon: HouseIcon,
    key: "rent",
    label: "Rent",
  },
  {
    icon: LightningIcon,
    key: "electricity",
    label: "Electricity",
  },
  {
    icon: DropIcon,
    key: "water",
    label: "Water",
  },
  {
    icon: GlobeIcon,
    key: "internet",
    label: "Internet",
  },
  {
    icon: BasketIcon,
    key: "grocery",
    label: "Grocery",
  },
  {
    icon: BroomIcon,
    key: "utilities",
    label: "Utilities",
  },
  {
    icon: WashingMachineIcon,
    key: "laundry",
    label: "Laundry",
  },
  {
    icon: PackageIcon,
    key: "other",
    label: "Other",
  },
] as const

export type BillPeriod = {
  from: Date
  to?: Date
}

export const splitMethodOptions = [
  {
    icon: HandshakeIcon,
    method: "equal",
    label: "Equal",
    header: "Members Included",
    description: "Divide equally among selected members.",
  },
  {
    icon: ChartPieSliceIcon,
    method: "weighted",
    label: "Weighted",
    header: "Members' Shares",
    description: "Split by custom shares or proportions.",
  },
  {
    icon: CalendarDotsIcon,
    method: "presence",
    label: "Presence-based",
    header: "Members' Away Dates",
    description: "Divide each day among roomates present.",
  },
  {
    icon: ListIcon,
    method: "custom",
    label: "Customized",
    header: "Members' Amounts",
    description: "Set how much each member pays.",
  },
] as const
export type BillStatus = "paid" | "unpaid" | "partial" | "cancelled"

export type BillCategory = (typeof billCategories)[number]["key"]

export type SplitMethod = (typeof splitMethodOptions)[number]["method"]

export type WeightedOption = {
  share: number
}

export type PresenceOption = {
  away_dates: BillPeriod
}
export type BillMember = {
  id: string
  amount: number
  paid_amount: number
  options: WeightedOption | PresenceOption | null
  payment_received: boolean
  payment_sent: boolean
  payment_status: BillStatus
}
export type Bill = {
  id: string
  name: string
  category: BillCategory
  other_category?: string
  amount: number
  paid_by_id: string
  paid_amount: number
  billing_period: BillPeriod
  due_date?: Date
  split_method: SplitMethod
  payment_status: BillStatus
  created_at: Timestamp | FieldValue
  updated_at: Timestamp | FieldValue
  group_id: string
  member_ids: BillMember["id"][]
  members: BillMember[]
}

export interface Payment {
  id: string
  bill_id: string
  amount: number
  paid_by_id: string
  received_by_id: string | null
  created_at: Timestamp
  updated_at: Timestamp
}
export interface PersonalTransaction {
  group: {
    id: string
    name: string
    member_ids: string[]
  }
  bills: Bill[]
  payments: any[]
}
export interface GroupBalance {
  group: {
    id: string
    name: string
    members: number
  }
  totalOwed: number
  totalOwedToMe: number
  netBalance: number
}
export interface FriendBalance extends Omit<GroupBalance, "group"> {
  friend_id: string
  billCount: number
}

export type BalanceTransaction = {
  bill: Bill
  direction: "you_owe" | "they_owe_you"
  amount: number
}

export type BalanceWithFriend = FriendBalance & FriendProfile

export type FriendBalanceBreakdown = Omit<FriendBalance, "billCount"> & {
  transactions: BalanceTransaction[]
}
export type BalanceWithFriendBreakdown = FriendBalanceBreakdown & FriendProfile

type PersonalBillStatus = "owe" | "owed" | "settled" | "unpaid"

export interface PersonalBillBalance {
  status: PersonalBillStatus
  amount: number
}

export type BillForm = Pick<
  Bill,
  | "name"
  | "category"
  | "other_category"
  | "amount"
  | "paid_amount"
  | "billing_period"
  | "due_date"
  | "split_method"
  | "paid_by_id"
  | "payment_status"
  | "group_id"
> & {
  members: Omit<
    BillMember,
    "paid_amount" | "payment_received" | "payment_sent"
  >[]
}
export const defaultBill: BillForm = {
  name: "",
  category: "electricity",
  amount: 0,
  paid_amount: 0,
  billing_period: {
    from: new Date(),
    to: new Date(),
  },
  due_date: new Date(),
  split_method: "equal",
  paid_by_id: "",
  payment_status: "unpaid",
  group_id: "",
  members: [],
}

export function getMemberOptions(
  method: BillForm["split_method"],
  existing: WeightedOption | PresenceOption | null
): WeightedOption | PresenceOption | null {
  switch (method) {
    case "weighted":
      return existing && "weight" in existing ? existing : { share: 1 }

    case "presence":
      return existing && "away_dates" in existing
        ? existing
        : {
            away_dates: {
              from: new Date(),
              to: new Date(),
            },
          }

    default:
      return null
  }
}

export function calculateWeightedSplit(
  amount: number,
  members: BillForm["members"]
): BillForm["members"] {
  const totalShares = members.reduce(
    (sum, member) =>
      sum +
      (member.options && "share" in member.options ? member.options.share : 0),
    0
  )

  return members.map((member) => {
    const share =
      member.options && "share" in member.options ? member.options.share : 0

    return {
      ...member,
      amount: totalShares > 0 ? (share / totalShares) * amount : 0,
    }
  })
}

export function calculateEqualSplit(
  amount: number,
  members: BillForm["members"]
): BillForm["members"] {
  const splitAmount = members.length > 0 ? amount / members.length : 0

  return members.map((member) => ({
    ...member,
    amount: splitAmount,
    options: null,
  }))
}

export function calculatePresenceSplit(
  amount: number,
  billingPeriod: BillPeriod,
  members: BillForm["members"]
): BillForm["members"] {
  const periodFrom = startOfDay(billingPeriod.from)
  const periodTo = startOfDay(billingPeriod.to ?? billingPeriod.from)

  if (periodFrom > periodTo) {
    return members.map((member) => ({ ...member, amount: 0 }))
  }

  const periodDays = differenceInCalendarDays(periodTo, periodFrom)

  const memberDays = members.map((member) => {
    let daysPresent = periodDays

    if (member.options && "away_dates" in member.options) {
      const awayFrom = startOfDay(member.options.away_dates.from)
      const awayTo = startOfDay(
        member.options.away_dates.to ?? member.options.away_dates.from
      )

      const overlapFrom = max([periodFrom, awayFrom])
      const overlapTo = min([periodTo, awayTo])

      if (overlapFrom <= overlapTo) {
        const awayDays = differenceInCalendarDays(overlapTo, overlapFrom) + 1

        daysPresent -= awayDays
      }
    }

    return {
      ...member,
      daysPresent: Math.max(0, daysPresent),
    }
  })

  const totalMemberDays = memberDays.reduce(
    (total, member) => total + member.daysPresent,
    0
  )

  return memberDays.map(({ daysPresent, ...member }) => ({
    ...member,
    amount: totalMemberDays > 0 ? (daysPresent / totalMemberDays) * amount : 0,
  }))
}

import { useAuth } from "@/providers/auth-provider"
import {
  calculatePresenceSplit,
  calculateWeightedSplit,
  type BillForm,
  type SplitMethod,
} from "@/types/bills"
import type { FriendProfile } from "@/types/user"
import UserAvatar from "../user-avatar"
import { cn } from "cn"
import type { Dispatch, SetStateAction } from "react"
import { InputGroup, InputGroupAddon, InputGroupInput } from "../ui/input-group"
import { formatAmount } from "@/lib/utils"
import { AwayDatesPicker } from "../ui/away-dates-picker"

interface SplitMemberProps {
  member: FriendProfile
  splitMethod: SplitMethod
  billMember?: BillForm["members"][number]
  billingPeriod: BillForm["billing_period"]
  setBill: Dispatch<SetStateAction<BillForm>>
}
function SplitMember({
  member,
  splitMethod,
  billMember,
  billingPeriod,
  setBill,
}: SplitMemberProps) {
  const { user } = useAuth()
  return (
    <div
      className={cn(
        "flex w-full items-center justify-between gap-2",
        splitMethod === "presence" && "flex-col items-start"
      )}
    >
      <div className="flex items-center gap-2">
        <div className="size-10 shrink-0 overflow-hidden rounded-full bg-primary/10">
          <UserAvatar seed={member.avatar || member.nickname} />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">
            {user?.uid === member.id ? "You" : member.nickname}
          </p>
          <p className="text-xs text-muted-foreground">
            {formatAmount(
              billMember?.amount
                ? isNaN(Number(billMember?.amount))
                  ? 0
                  : billMember.amount
                : 0
            )}
          </p>
        </div>
      </div>
      {splitMethod === "presence" && (
        <AwayDatesPicker
          value={
            billMember?.options && "away_dates" in billMember.options
              ? billMember.options.away_dates
              : undefined
          }
          periodFrom={billingPeriod.from}
          periodTo={billingPeriod.to ?? billingPeriod.from}
          onChange={(dates) => {
            setBill((prev) => {
              const updatedMembers = prev.members.map((m) =>
                m.id === member.id
                  ? {
                      ...m,
                      options: {
                        away_dates: dates ?? {
                          from: prev.billing_period.from,
                          to: prev.billing_period.from,
                        },
                      },
                    }
                  : m
              )

              return {
                ...prev,
                members: calculatePresenceSplit(
                  prev.amount,
                  prev.billing_period,
                  updatedMembers
                ),
              }
            })
          }}
        />
      )}
      {splitMethod === "custom" && (
        <div>
          <InputGroup className="w-30">
            <InputGroupAddon>₱</InputGroupAddon>
            <InputGroupInput
              type="number"
              value={billMember?.amount}
              onChange={(e) => {
                setBill((prev) => ({
                  ...prev,
                  members: prev.members.map((m) =>
                    m.id === member.id
                      ? { ...m, amount: e.target.valueAsNumber }
                      : m
                  ),
                }))
              }}
            />
          </InputGroup>
        </div>
      )}
      {splitMethod === "weighted" && (
        <div>
          <InputGroup className="w-25">
            <InputGroupInput
              type="number"
              min={0}
              step="any"
              value={
                billMember?.options && "share" in billMember.options
                  ? billMember.options.share
                  : 0
              }
              onChange={(e) => {
                const share = e.target.valueAsNumber

                setBill((prev) => {
                  const updatedMembers = prev.members.map((m) =>
                    m.id === member.id
                      ? {
                          ...m,
                          options: { share },
                        }
                      : m
                  )

                  return {
                    ...prev,
                    members: calculateWeightedSplit(
                      prev.amount,
                      updatedMembers
                    ),
                  }
                })
              }}
            />
            <InputGroupAddon align="inline-end">
              share
              {billMember?.options && "share" in billMember.options
                ? billMember.options.share > 1
                  ? "s"
                  : ""
                : ""}
            </InputGroupAddon>
          </InputGroup>
        </div>
      )}
    </div>
  )
}

export default SplitMember

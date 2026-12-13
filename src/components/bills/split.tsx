import {
  calculateEqualSplit,
  calculatePresenceSplit,
  calculateWeightedSplit,
  splitMethodOptions,
  type BillForm,
  type SplitMethod,
} from "@/types/bills"
import { useMemo, type Dispatch, type SetStateAction } from "react"
import { Label } from "../ui/label"
import { RadioGroup, RadioGroupItem } from "../ui/radio-group"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldLabel,
  FieldTitle,
} from "../ui/field"
import SplitMember from "./split-member"
import { formatAmount } from "@/lib/utils"
import type { FriendProfile } from "@/types/user"
import { differenceInCalendarDays } from "date-fns"
import { Checkbox } from "../ui/checkbox"
import { WalletIcon } from "@phosphor-icons/react"
import { useAuth } from "@/providers/auth-provider"

interface BillFormProps {
  bill: BillForm
  members: FriendProfile[]
  setBill: Dispatch<SetStateAction<BillForm>>
}
function Split({ bill, setBill, members }: BillFormProps) {
  const { user } = useAuth()
  const distributionSummary = useMemo(() => {
    const total = Number(bill.amount)
    const members = bill.members

    switch (bill.split_method) {
      case "equal": {
        const count = members.length
        const perMember = count > 0 ? total / count : 0

        return {
          label: "per member",
          value: formatAmount(perMember),
        }
      }

      case "weighted": {
        const totalShares = members.reduce((sum, member) => {
          const options = member.options

          return sum + (options && "share" in options ? options.share : 0)
        }, 0)

        return {
          label: "Total shares",
          value: `${isNaN(totalShares) ? "Loading" : totalShares} shares`,
          description: `across members`,
        }
      }

      case "custom": {
        const distributed = members.reduce(
          (sum, member) => sum + (member.amount || 0),
          0
        )

        const remaining = total - distributed

        return {
          label: remaining < 0 ? "Overallocated" : "Remaining",
          value: formatAmount(Math.abs(remaining)),
          description:
            remaining === 0
              ? "Fully distributed"
              : remaining < 0
                ? "over the bill amount"
                : "left to distribute",
        }
      }

      case "presence": {
        const totalDays = Math.max(
          0,
          differenceInCalendarDays(
            bill.billing_period.to ?? bill.billing_period.from,
            bill.billing_period.from
          )
        )

        return {
          label: "Billing period",
          value: `${totalDays} days`,
        }
      }

      default:
        return {
          label: "Total amount",
          value: formatAmount(total),
          description: "To distribute",
        }
    }
  }, [bill])
  const selectedSplitMethod = splitMethodOptions.find(
    (method) => method.method === bill.split_method
  )

  return (
    <div
      key="details"
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow"
    >
      <div className="rounded-xl border bg-card p-3">
        <div className="flex items-center gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <WalletIcon className="size-5" />
          </div>

          <div className="flex-1 space-y-0.5">
            <Label htmlFor="paid-by-me" className="cursor-pointer font-medium">
              I paid for this bill
            </Label>
            <p className="text-xs text-muted-foreground">
              Mark this if you covered the full bill amount.
            </p>
          </div>

          <Checkbox
            id="paid-by-me"
            disabled
            checked={bill.paid_by_id === user?.uid}
            onCheckedChange={(checked) => {
              setBill((prev) => ({
                ...prev,
                paid_by_id: checked ? user!.uid : "",
                paid_amount: checked ? prev.amount : 0,
                payment_status: checked ? "paid" : "unpaid",
              }))
            }}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">How do we split?</Label>
        <RadioGroup
          value={bill.split_method}
          onValueChange={(value) => {
            const splitMethod = value as SplitMethod

            setBill((prev) => {
              let members = prev.members

              if (splitMethod === "weighted") {
                members = prev.members.map((member) => ({
                  ...member,
                  options:
                    member.options && "share" in member.options
                      ? member.options
                      : { share: 1 },
                }))

                members = calculateWeightedSplit(prev.amount, members)
              }

              if (splitMethod === "equal") {
                members = calculateEqualSplit(prev.amount, members)
              }

              if (splitMethod === "presence") {
                members = prev.members.map((member) => ({
                  ...member,
                  options:
                    member.options && "away_dates" in member.options
                      ? member.options
                      : {
                          away_dates: {
                            from: prev.billing_period.from,
                            to: prev.billing_period.from,
                          },
                        },
                }))

                members = calculatePresenceSplit(
                  prev.amount,
                  prev.billing_period,
                  members
                )
              }

              if (splitMethod === "custom") {
                members = prev.members.map((member) => ({
                  ...member,
                  options: null,
                }))
              }

              return {
                ...prev,
                split_method: splitMethod,
                members,
              }
            })
          }}
          className="max-w-sm"
        >
          {splitMethodOptions.map(({ icon: Icon, ...option }) => {
            return (
              <FieldLabel
                key={option.method}
                htmlFor={`${option.method}-method`}
              >
                <Field orientation="horizontal">
                  <FieldContent className="flex-row items-center gap-2">
                    <div className="rounded-full bg-primary/10 p-1">
                      <Icon size={20} weight="duotone" />
                    </div>
                    <div>
                      <FieldTitle>{option.label} Split</FieldTitle>
                      <FieldDescription className="text-xs">
                        {option.description}
                      </FieldDescription>
                    </div>
                  </FieldContent>
                  <RadioGroupItem
                    className="sr-only"
                    value={option.method}
                    id={`${option.method}-method`}
                  />
                </Field>
              </FieldLabel>
            )
          })}
        </RadioGroup>
      </div>
      <div className="space-y-2">
        <header className="flex items-start justify-between">
          <Label>
            {selectedSplitMethod?.header ?? "Members' Distribution"}
          </Label>

          <div className="flex flex-col items-end">
            <p className="text-sm font-medium">{distributionSummary.value}</p>
            <p className="text-end text-xs text-muted-foreground">
              {distributionSummary.label} {distributionSummary.description}
            </p>
          </div>
        </header>
        <div className="flex flex-col gap-4">
          {bill.members.map((member) => {
            const profile = members.find((item) => item.id === member.id)!
            return (
              <SplitMember
                key={member.id}
                member={profile}
                splitMethod={selectedSplitMethod?.method ?? "equal"}
                billMember={member}
                billingPeriod={bill.billing_period}
                setBill={setBill}
              />
            )
          })}
        </div>
      </div>
    </div>
  )
}

export default Split

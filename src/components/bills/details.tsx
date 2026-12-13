import {
  billCategories,
  calculateEqualSplit,
  type BillCategory,
  type BillForm,
} from "@/types/bills"
import { type Dispatch, type SetStateAction } from "react"
import { Label } from "../ui/label"
import { Input } from "../ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../ui/select"
import { InputGroup, InputGroupAddon, InputGroupInput } from "../ui/input-group"
import { DatePicker } from "../ui/date-picker"
import { useGroups } from "@/hooks/use-connections"
import { useAuth } from "@/providers/auth-provider"
import { CirclesFourIcon } from "@phosphor-icons/react"

interface BillFormProps {
  bill: BillForm
  setBill: Dispatch<SetStateAction<BillForm>>
}
function Details({ bill, setBill }: BillFormProps) {
  const { user } = useAuth()
  const { data: groups = [], isLoading } = useGroups(user?.uid)
  return (
    <div
      key="details"
      className="flex flex-col gap-4 rounded-xl border bg-card p-4 shadow"
    >
      <div className="space-y-2">
        <Label htmlFor="category">Group</Label>
        <div className="space-y-2">
          <Select
            disabled={isLoading}
            value={bill.group_id}
            onValueChange={(value) =>
              setBill((prev) => {
                return {
                  ...prev,
                  group_id: value,
                }
              })
            }
          >
            <SelectTrigger className="h-10 w-full border-muted-foreground/30 bg-white py-5 capitalize">
              <SelectValue placeholder="Select group" />
            </SelectTrigger>
            <SelectContent>
              {groups.map((group) => {
                return (
                  <SelectItem
                    key={group.id}
                    value={group.id}
                    className="h-12 capitalize"
                  >
                    <CirclesFourIcon />
                    {group.name}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">Bill Name</Label>
        <Input
          id="name"
          value={bill.name ?? ""}
          className="h-10 border-muted-foreground/30 bg-white"
          placeholder="e.g. Globe Internet"
          onChange={(e) =>
            setBill((prev) => {
              return {
                ...prev,
                name: e.target.value,
              }
            })
          }
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="category">Category</Label>
        <div className="space-y-2">
          <Select
            value={bill.category}
            onValueChange={(value) =>
              setBill((prev) => {
                return {
                  ...prev,
                  category: value as BillCategory,
                }
              })
            }
          >
            <SelectTrigger className="h-10 w-full border-muted-foreground/30 bg-white py-5 capitalize">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {billCategories.map((category) => {
                return (
                  <SelectItem
                    key={category.key}
                    value={category.key}
                    className="h-10 capitalize"
                  >
                    <category.icon />
                    {category.label}
                  </SelectItem>
                )
              })}
            </SelectContent>
          </Select>
          {bill.category === "other" && (
            <Input
              id="category"
              value={bill.other_category}
              className="h-10 border border-muted-foreground/30 bg-white"
              placeholder="e.g. Utilities"
              onChange={(e) =>
                setBill((prev) => {
                  return {
                    ...prev,
                    other_category: e.target.value,
                  }
                })
              }
            />
          )}
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="due_date">Due Date</Label>
        <DatePicker
          className="h-10 border-muted-foreground/30 bg-white"
          value={bill.due_date}
          onChange={(date) => {
            if (!date) return

            setBill((prev) => {
              return {
                ...prev,
                due_date: date,
              }
            })
          }}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <InputGroup className="h-10 border-muted-foreground/30 bg-white">
          <InputGroupAddon>₱</InputGroupAddon>
          <InputGroupInput
            id="amount"
            type="number"
            value={bill.amount}
            onChange={(e) => {
              const amount = e.target.valueAsNumber

              setBill((prev) => ({
                ...prev,
                amount,
                members:
                  prev.split_method === "equal"
                    ? calculateEqualSplit(amount, prev.members)
                    : prev.members,
              }))
            }}
          />
        </InputGroup>
      </div>
      <div className="space-y-2 pt-2">
        <Label htmlFor="billing_period">Billing Period</Label>
        <div className="space-y-2">
          <div>
            <p className="text-xs text-muted-foreground">From</p>
            <DatePicker
              className="h-10 border-muted-foreground/30 bg-white"
              value={bill.billing_period.from}
              onChange={(date) => {
                if (!date) return

                setBill((prev) => {
                  return {
                    ...prev,
                    billing_period: {
                      ...prev.billing_period,
                      from: date,
                    },
                  }
                })
              }}
            />
          </div>
          <div>
            <p className="text-xs text-muted-foreground">To</p>
            <DatePicker
              className="h-10 border-muted-foreground/30 bg-white"
              minDate={bill.billing_period.from}
              value={bill.billing_period.to}
              onChange={(date) => {
                if (!date) return

                setBill((prev) => {
                  return {
                    ...prev,
                    billing_period: {
                      ...prev.billing_period,
                      to: date,
                    },
                  }
                })
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default Details

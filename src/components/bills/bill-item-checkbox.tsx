import { cn, formatAmount } from "@/lib/utils"
import { billCategories, type Bill } from "@/types/bills"
import { getPersonalBillStatus } from "@/lib/bills"
import { ReceiptIcon } from "@phosphor-icons/react"
import { format } from "date-fns"
import type { Timestamp } from "firebase/firestore"
import { Checkbox } from "../ui/checkbox"
import { Label } from "../ui/label"

interface BillItemCheckboxProps {
  bill: Bill
  userId: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}
const statusConfig = {
  owe: {
    label: "You owe",
    className:
      "bg-[#F5EAF0] text-[#89516C] dark:bg-[#89516C]/20 dark:text-[#E5B4C8]",
  },
  owed: {
    label: "Owed to you",
    className:
      "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
  },
  settled: {
    label: "Settled",
    className:
      "bg-violet-50 text-violet-700 dark:bg-violet-500/10 dark:text-violet-300",
  },
  unpaid: {
    label: "Unpaid",
    className:
      "bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  },
}

function BillItemCheckbox({
  bill,
  userId,
  checked,
  onCheckedChange,
}: BillItemCheckboxProps) {
  const { status } = getPersonalBillStatus(bill, userId)
  const config = statusConfig[status]

  const member = bill.members.find((m) => m.id === userId)

  const category = billCategories.find((c) => c.key === bill.category)

  const amount =
    status === "owed"
      ? bill.members
          .filter((m) => m.id !== userId)
          .reduce(
            (total, m) => total + Math.max(0, m.amount - (m.paid_amount ?? 0)),
            0
          )
      : member
        ? Math.max(0, member.amount - (member.paid_amount ?? 0))
        : bill.amount

  const Icon = category?.icon ?? ReceiptIcon

  return (
    <Label
      htmlFor={bill.id}
      className="flex w-full items-center gap-3 p-4 px-0 text-left transition-colors hover:bg-muted/50"
    >
      <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-primary/10 text-violet-700 dark:bg-violet-500/15 dark:text-violet-300">
        <Icon size={22} weight="duotone" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm leading-tight font-semibold text-violet-950 capitalize dark:text-violet-100">
          {bill.name}
        </p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          {format(
            (bill.created_at as unknown as Timestamp).toDate(),
            "MMM dd, yyyy"
          )}
        </p>
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <div className="flex flex-col items-end gap-0.5">
          <p className="text-sm font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">
            {formatAmount(amount)}
          </p>
          <span
            className={cn(
              "inline-flex rounded-full px-2 py-0.5 text-[10px] font-medium",
              config.className
            )}
          >
            {config.label}
          </span>
        </div>
        <Checkbox
          id={bill.id}
          checked={checked}
          onCheckedChange={onCheckedChange}
        />
      </div>
    </Label>
  )
}

export default BillItemCheckbox

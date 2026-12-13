import { format, isAfter, isBefore, startOfDay } from "date-fns"
import { CalendarIcon, XIcon } from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"

import type { BillPeriod } from "@/types/bills"

interface AwayDatesPickerProps {
  value?: BillPeriod
  onChange: (dates: BillPeriod | undefined) => void
  periodFrom: Date
  periodTo: Date
}

export function AwayDatesPicker({
  value,
  onChange,
  periodFrom,
  periodTo,
}: AwayDatesPickerProps) {
  const from = startOfDay(periodFrom)
  const to = startOfDay(periodTo)

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          className="w-full justify-start text-left font-normal"
        >
          <CalendarIcon className="mr-2 h-4 w-4" />

          {value?.from
            ? value.to
              ? `${format(value.from, "MMM d")} - ${format(value.to, "MMM d")}`
              : format(value.from, "MMM d, yyyy")
            : "Select away dates"}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <div className="p-3">
          <div className="mb-2">
            <p className="text-sm font-medium">Away dates</p>
            <p className="text-xs text-muted-foreground">
              Select the period this member will be away.
            </p>
          </div>

          <Calendar
            mode="range"
            selected={value}
            onSelect={(range) => {
              onChange(
                range?.from
                  ? {
                      from: range.from,
                      to: range.to,
                    }
                  : undefined
              )
            }}
            disabled={(date) =>
              isBefore(startOfDay(date), from) || isAfter(startOfDay(date), to)
            }
          />

          {value?.from && (
            <div className="mt-2 border-t pt-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium">Selected period</p>

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={() => onChange(undefined)}
                >
                  <XIcon className="mr-1 h-3 w-3" />
                  Clear
                </Button>
              </div>

              <p className="mt-1 text-sm text-muted-foreground">
                {format(value.from, "MMM d, yyyy")}
                {value.to && ` – ${format(value.to, "MMM d, yyyy")}`}
              </p>
            </div>
          )}
        </div>
      </PopoverContent>
    </Popover>
  )
}

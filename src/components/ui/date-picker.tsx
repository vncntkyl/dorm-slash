import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Calendar } from "@/components/ui/calendar"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { CalendarIcon, XIcon } from "@phosphor-icons/react"
import type { Matcher } from "react-day-picker"
import { useMemo, useState } from "react"

type DatePickerCalendarProps = React.ComponentProps<typeof Calendar>

interface DatePickerProps {
  value?: Date
  onChange: (date: Date | undefined) => void

  minDate?: Date
  maxDate?: Date
  disabledDates?: Date[]

  placeholder?: string
  disabled?: boolean
  clearable?: boolean
  className?: string

  calendarProps?: Omit<
    DatePickerCalendarProps,
    "mode" | "selected" | "onSelect" | "disabled"
  >
}

export function DatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  disabledDates = [],
  placeholder = "Pick a date",
  disabled = false,
  clearable = true,
  className,
  calendarProps,
}: DatePickerProps) {
  const [open, setOpen] = useState(false)

  const disabledMatchers = useMemo<Matcher[]>(() => {
    const matchers: Matcher[] = []

    if (minDate) {
      matchers.push({ before: minDate })
    }

    if (maxDate) {
      matchers.push({ after: maxDate })
    }

    matchers.push(...disabledDates)

    return matchers
  }, [minDate, maxDate, disabledDates])

  const handleSelect = (date: Date | undefined) => {
    onChange(date)
    if (date) setOpen(false)
  }

  const handleClear = () => {
    onChange(undefined)
    setOpen(false)
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="outline"
          disabled={disabled}
          className={cn(
            "w-full justify-start text-left font-normal",
            !value && "text-muted-foreground",
            className
          )}
        >
          <CalendarIcon className="mr-2 size-4 shrink-0" />

          <span className="flex-1 truncate">
            {value ? format(value, "PPP") : placeholder}
          </span>

          {clearable && value && !disabled && (
            <span
              role="button"
              tabIndex={0}
              aria-label="Clear date"
              className="ml-auto rounded-sm p-1 hover:bg-accent"
              onClick={(event) => {
                event.stopPropagation()
                handleClear()
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault()
                  event.stopPropagation()
                  handleClear()
                }
              }}
            >
              <XIcon className="size-3.5" />
            </span>
          )}
        </Button>
      </PopoverTrigger>

      <PopoverContent className="w-auto p-0" align="start">
        <Calendar
          mode="single"
          selected={value}
          onSelect={handleSelect}
          disabled={disabledMatchers}
          {...calendarProps}
        />

        {clearable && value && (
          <div className="border-t p-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="w-full"
              onClick={handleClear}
            >
              Clear date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  )
}

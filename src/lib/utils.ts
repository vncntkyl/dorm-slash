import { format, getHours, getYear } from "date-fns"
import { Timestamp } from "firebase/firestore"
import { useState } from "react"

export { cn } from "cn"

export function formatAmount(amount: string | number) {
  if (isNaN(Number(amount))) throw new Error("Wrong type")
  return Intl.NumberFormat("en-PH", {
    style: "currency",
    currency: "PHP",
    minimumFractionDigits: 2,
  }).format(Number(amount))
}

export function formatDateRange(from?: Date | string, to?: Date | string) {
  if (!from || !to) return "No dates given"

  const fromDate =
    from instanceof Timestamp ? new Date(from.toDate()) : new Date(from)
  const toDate = to instanceof Timestamp ? new Date(to.toDate()) : new Date(to)

  if (getYear(fromDate) === getYear(toDate)) {
    return `${format(fromDate, "MMM dd")} - ${format(toDate, "MMM dd, yyyy")}`
  }

  return `${format(fromDate, "MMM dd, yyyy")} - ${format(toDate, "MMM dd, yyyy")}`
}

export function findUndefined(obj: Record<string, any>, path = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) => {
    const currentPath = path ? `${path}.${key}` : key

    if (value === undefined) {
      return [currentPath]
    }

    if (value && typeof value === "object" && !Array.isArray(value)) {
      return findUndefined(value, currentPath)
    }

    if (Array.isArray(value)) {
      return value.flatMap((item, index) =>
        item && typeof item === "object"
          ? findUndefined(item, `${currentPath}[${index}]`)
          : item === undefined
            ? [`${currentPath}[${index}]`]
            : []
      )
    }

    return []
  })
}

export function replacePlaceholders(
  template: string,
  params: Record<string, string>
): string {
  return template.replace(/\{(\w+)\}/g, (match, key) => {
    return params[key] ?? match
  })
}

export function useGreeting() {
  const [greeting] = useState(() => {
    const hour = getHours(new Date())

    if (hour < 12) return "Good Morning"
    if (hour < 18) return "Good Afternoon"

    return "Good Evening"
  })

  return greeting
}

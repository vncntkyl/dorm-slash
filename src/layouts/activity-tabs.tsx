import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState } from "react"
import NotificationsActivityTab from "./notifications-actvity-tab"
import { Badge } from "@/components/ui/badge"
import TransactionsActivityTab from "./transactions-activity-tab"

const tabs = [
  { value: "notifications", label: "Notifications" },
  { value: "transactions", label: "Transactions" },
] as const
function ActivityTabs() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]["value"]>(
    sessionStorage.getItem("activity-tab")
      ? (sessionStorage.getItem(
          "activity-tab"
        ) as (typeof tabs)[number]["value"])
      : "notifications"
  )
  const [counts, setCounts] = useState({
    notifications: 0,
    transactions: 0,
  })

  return (
    <Tabs
      className="w-full gap-4"
      value={activeTab}
      onValueChange={(value) => {
        setActiveTab(value as (typeof tabs)[number]["value"])
        sessionStorage.setItem("activity-tab", value)
      }}
    >
      <TabsList className="w-full gap-2 bg-transparent">
        {tabs.map(({ value, label }) => {
          return (
            <TabsTrigger
              key={value}
              value={value}
              className="h-10 rounded-full px-4 ring-0 outline-none! focus-visible:ring-0 focus-visible:outline-0 data-active:border-transparent data-active:text-primary"
            >
              {label}
              {counts[value] > 0 && (
                <Badge
                  className="px-1.5"
                  aria-label={`${value} ${label.toLowerCase()}`}
                >
                  {counts[value]}
                </Badge>
              )}
            </TabsTrigger>
          )
        })}
      </TabsList>
      <NotificationsActivityTab
        setCount={(count) =>
          setCounts((prev) => ({
            ...prev,
            notifications: count,
          }))
        }
      />
      <TransactionsActivityTab
        setCount={(count) =>
          setCounts((prev) => ({
            ...prev,
            transactions: count,
          }))
        }
      />
    </Tabs>
  )
}

export default ActivityTabs

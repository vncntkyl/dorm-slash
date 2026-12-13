import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useState } from "react"
import GroupMembersTab from "./group-members-tab"
import GroupOverviewTab from "./group-overview-tab"

const tabs = [
  { value: "overview", label: "Overview" },
  { value: "activity", label: "Activity" },
  { value: "members", label: "Members" },
] as const
function GroupTabs() {
  const [activeTab, setActiveTab] =
    useState<(typeof tabs)[number]["value"]>("overview")

  return (
    <Tabs
      className="w-full gap-4"
      value={activeTab}
      onValueChange={(value) =>
        setActiveTab(value as (typeof tabs)[number]["value"])
      }
    >
      <TabsList className="w-full gap-2 bg-transparent">
        {tabs.map(({ value, label }) => {
          return (
            <TabsTrigger
              key={value}
              value={value}
              className="transition-all h-10 rounded-full focus-visible:ring-0 focus-visible:outline-0 data-active:border-transparent data-active:text-primary"
            >
              {label}
            </TabsTrigger>
          )
        })}
      </TabsList>
      <GroupOverviewTab />
      <TabsContent value="activity">Upcoming</TabsContent>
      <GroupMembersTab />
    </Tabs>
  )
}

export default GroupTabs

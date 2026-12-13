import BillListItem from "@/components/bills/bill-list-item"
import PageHeader from "@/components/page-header"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useGroupBills } from "@/hooks/use-transactions"
import { getGroupBalance } from "@/lib/bills"
import { useAuth } from "@/providers/auth-provider"
import type { Bill } from "@/types/bills"
import { format } from "date-fns"
import { Timestamp } from "firebase/firestore"
import { useMemo, useState } from "react"
import { useParams } from "react-router-dom"

const tabs = [
  { value: "all", label: "All" },
  { value: "paid", label: "Paid" },
  { value: "unpaid", label: "Unpaid" },
] as const

type Tab = (typeof tabs)[number]["value"]
function GroupBills() {
  const { user } = useAuth()
  const { id } = useParams()
  const { data: billData = [], isLoading } = useGroupBills(id)
  const [activeTab, setActiveTab] = useState<Tab>(
    sessionStorage.getItem("t") ? (sessionStorage.getItem("t") as Tab) : "all"
  )

  const groupedBills = useMemo(() => {
    if (isLoading) return {}

    return billData.reduce(
      (acc, item) => {
        const createdAt = (item.created_at as Timestamp).toDate()

        const dateKey = format(createdAt, "yyyy-MM-dd")

        if (!acc[dateKey]) {
          acc[dateKey] = []
        }

        acc[dateKey].push(item)

        return acc
      },
      {} as Record<string, Bill[]>
    )
  }, [billData, isLoading])

  return (
    <div>
      <PageHeader header="Group Bills" to={`/groups/${id}`} />
      <main className="pt-2">
        <Tabs
          className="w-full gap-4"
          value={activeTab}
          onValueChange={(value) => {
            sessionStorage.setItem("t", value)
            setActiveTab(value as Tab)
          }}
        >
          <TabsList className="w-full gap-2 bg-transparent">
            {tabs.map(({ value, label }) => {
              return (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-10 rounded-full border-white/50 px-4 text-white/70 focus-visible:ring-0 focus-visible:outline-0 data-active:border-transparent data-active:text-primary"
                >
                  {label}
                </TabsTrigger>
              )
            })}
          </TabsList>
          <TabsContent value={activeTab} className="flex flex-col gap-4">
            {Object.entries(groupedBills).map(([date, bills]) => {
              let filteredBills = bills

              if (activeTab !== "all") {
                filteredBills = bills.filter((bill) => {
                  const balance = getGroupBalance([bill], user!.uid)

                  if (activeTab === "paid") {
                    return balance.totalOwed === 0
                  }

                  if (activeTab === "unpaid") {
                    return balance.totalOwed > 0
                  }

                  return true
                })
              }
              return (
                <div key={date} className="space-y-4">
                  <Label className="pl-1 text-primary brightness-50">
                    {format(new Date(date), "PP")}
                  </Label>
                  <Card className="relative gap-1 overflow-hidden rounded-2xl border-none! bg-linear-to-br from-violet-100/90 via-violet-100/70 to-indigo-100/80 p-4 py-2 shadow-md shadow-violet-500/5 backdrop-blur-xl dark:border-white/10 dark:from-violet-950/60 dark:via-[#25194A]/80 dark:to-indigo-950/60">
                    {/* Decorative glow */}
                    <div className="pointer-events-none absolute -top-16 -right-16 size-40 rounded-full bg-violet-400/20 blur-3xl" />
                    <div className="pointer-events-none absolute -bottom-16 -left-10 size-36 rounded-full bg-indigo-400/20 blur-3xl" />
                    <CardHeader className="sr-only">
                      <CardTitle>Recent Bills</CardTitle>
                      <CardDescription>Displaying recent bills</CardDescription>
                    </CardHeader>
                    <CardContent className="px-0">
                      {isLoading ? (
                        <p className="text-sm text-muted-foreground">
                          Loading bills...
                        </p>
                      ) : filteredBills.length ? (
                        <div className="divide-y-2">
                          {filteredBills.slice(0, 5).map((bill) => (
                            <BillListItem
                              key={bill.id}
                              bill={bill}
                              userId={user!.uid}
                            />
                          ))}
                        </div>
                      ) : (
                        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
                          No active bills. Everyone is all caught up!
                        </p>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )
            })}
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}

export default GroupBills

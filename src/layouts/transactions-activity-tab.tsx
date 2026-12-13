import TransactionItem from "@/components/transaction-item"
import { TabsContent } from "@/components/ui/tabs"
import { useNotifications } from "@/hooks/use-activities"
import { useEffect, useMemo } from "react"

function TransactionsActivityTab({
  setCount,
}: {
  setCount: (count: number) => void
}) {
  const { data: notifications = [], isLoading } = useNotifications()

  const transactions = useMemo(() => {
    if (!notifications.length || isLoading) return []
    return notifications.filter((notification) =>
      notification.type.startsWith("bill")
    )
  }, [notifications, isLoading])

  useEffect(() => {
    if (!transactions.length || isLoading) return

    const unreadNotifications = transactions.filter((notification) => {
      return notification.readAt === null
    })
    setCount(unreadNotifications.length)
  }, [transactions, isLoading])
  return (
    <TabsContent value="transactions" className="space-y-2">
      {transactions.map((notification) => {
        return (
          <TransactionItem key={notification.id} notification={notification} />
        )
      })}
    </TabsContent>
  )
}

export default TransactionsActivityTab

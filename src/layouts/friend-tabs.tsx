import CancelInviteDialog from "@/components/cancel-invite-dialog"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import UpdateInviteDialog from "@/components/update-invite-dialog"
import UserAvatar from "@/components/user-avatar"
import { useAuth } from "@/providers/auth-provider"
import type { ConnectionProfile } from "@/types/user"
import { useMemo, useState } from "react"

interface FriendTabsProps {
  friends: ConnectionProfile[]
}

const tabs = [
  { value: "accepted", label: "All Friends" },
  { value: "pending", label: "Requests" },
  { value: "sent", label: "Sent" },
] as const

function FriendTabs({ friends }: FriendTabsProps) {
  const { user } = useAuth()


  const [activeTab, setActiveTab] =
    useState<(typeof tabs)[number]["value"]>("accepted")

  const friendsByTab = useMemo(() => {
    const lists: Record<(typeof tabs)[number]["value"], ConnectionProfile[]> = {
      accepted: [],
      pending: [],
      sent: [],
    }

    for (const friend of friends) {
      if (friend.status === "accepted") {
        lists.accepted.push(friend)
      } else if (friend.status === "pending") {
        lists[friend.sender_id === user?.uid ? "sent" : "pending"].push(friend)
      }
    }

    return lists
  }, [friends, user?.uid])




  return (
    <div className="pt-4">
      <Tabs
        value={activeTab}
        onValueChange={(value) =>
          setActiveTab(value as (typeof tabs)[number]["value"])
        }
      >
        <TabsList className="gap-2 bg-transparent">
          {tabs.map(({ value, label }) => {
            const count = friendsByTab[value].length

            return (
              <TabsTrigger
                key={value}
                value={value}
                className="h-10 rounded-full border-white/50 px-4 text-white/70 focus-visible:ring-0 focus-visible:outline-0 data-active:border-transparent data-active:text-primary"
              >
                {label}
                {count > 0 && (
                  <Badge
                    variant="secondary"
                    className="px-1.5"
                    aria-label={`${count} ${label.toLowerCase()}`}
                  >
                    {count}
                  </Badge>
                )}
              </TabsTrigger>
            )
          })}
        </TabsList>

        {tabs.map(({ value, label }) => {
          const tabFriends = friendsByTab[value]

          return (
            <TabsContent key={value} value={value} className="pt-2">
              {tabFriends.length > 0 ? (
                <div className="space-y-2" aria-label={label}>
                  {tabFriends.map((friend) => (
                    <div
                      key={friend.id}
                      className="flex items-center gap-4 rounded-full border-t border-t-white/50 bg-muted/30 p-3 shadow-md backdrop-blur-lg"
                    >
                      <div className="size-12 shrink-0 overflow-hidden rounded-full bg-primary/10">
                        <UserAvatar seed={friend.avatar || friend.nickname} />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-white">
                          {friend.nickname}
                        </p>
                        <p className="truncate text-xs text-white/80">
                          {friend.name || "Full name unavailable"}
                        </p>
                      </div>
                      <div className="flex">
                        {activeTab === "pending" ? (
                          <>
                            <UpdateInviteDialog friend={friend} action="Accept" status="accepted"/>
                            <UpdateInviteDialog friend={friend} action="Reject" status="rejected"/>
                          </>
                        ) : activeTab === "sent" ? (
                          <CancelInviteDialog friend={friend}/>
                        ) : (
                          <></>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-2xl px-4 py-8 text-center text-sm text-white/65">
                  {value === "accepted"
                    ? "Your accepted friends will appear here."
                    : value === "pending"
                      ? "You don't have any friend requests right now."
                      : "You haven't sent any friend requests."}
                </p>
              )}
            </TabsContent>
          )
        })}
      </Tabs>
    </div>
  )
}

export default FriendTabs

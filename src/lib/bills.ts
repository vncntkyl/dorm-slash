import { auth, db } from "@/firebase"
import type {
  BalanceTransaction,
  Bill,
  FriendBalance,
  FriendBalanceBreakdown,
  GroupBalance,
  Payment,
  PersonalBillBalance,
  PersonalTransaction,
} from "@/types/bills"
import {
  and,
  collection,
  doc,
  getDoc,
  getDocs,
  or,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
} from "firebase/firestore"
import { getGroups } from "./groups"
import { toast } from "sonner"
import { getUserProfile } from "./user"
import {
  createNotification,
  notificationTypesMap,
  type ActivityRecord,
} from "./notification-service"
import { getUser } from "./auth"
import { formatAmount } from "./utils"

export async function getBills(): Promise<Bill[]> {
  const user = auth.currentUser

  if (!user) throw new Error("Please sign in.")

  const userId = user.uid

  const groups = await getGroups()
  try {
    const results = await Promise.all(
      groups.map(async (group) => {
        const billsRef = collection(db, "groups", group.id, "bills")

        // Bills where the user is participating.
        const memberQuery = query(
          billsRef,
          where("member_ids", "array-contains", userId)
        )

        // Also include bills paid by the user.
        const payerQuery = query(
          billsRef,
          where("paid_by_id", "==", userId),
          orderBy("created_at", "desc")
        )

        const [memberSnapshot, payerSnapshot] = await Promise.all([
          getDocs(memberQuery),
          getDocs(payerQuery),
        ])

        const uniqueBills = new Map<string, Bill>()

        ;[...memberSnapshot.docs, ...payerSnapshot.docs].forEach((doc) => {
          uniqueBills.set(doc.id, {
            ...doc.data(),
            id: doc.id,
            group_id: group.id,
          } as Bill)
        })

        return Array.from(uniqueBills.values())
      })
    )
    return results.flat()
  } catch (e) {
    if (e instanceof Error) {
      toast.error(e.message)
      console.log(e.message)
    }
    return []
  }
}
export async function getBill(groupId: string, billId: string) {
  try {
    const user = auth.currentUser

    if (!user) throw new Error("Please sign in to create bill.")
    const reference = doc(db, "groups", groupId, "bills", billId)

    const billSnapshot = await getDoc(reference)

    if (!billSnapshot.exists()) {
      throw new Error("Bill does not exists.")
    }

    return billSnapshot.data() as Bill
  } catch (e) {
    if (e instanceof Error) {
      toast.error(e.message)
    } else {
      console.log(e)
    }
  }
}
export async function createBill(data: Omit<Bill, "id">) {
  const user = auth.currentUser

  if (!user) throw new Error("Please sign in to create bill.")

  const batch = writeBatch(db)
  try {
    const groupSnapshot = await getDoc(doc(db, "groups", data.group_id))

    if (!groupSnapshot.exists()) {
      throw new Error("Group is missing.")
    }
    const groupMembers = groupSnapshot.data().member_ids as string[]
    const groupName = groupSnapshot.data().name as string
    const billsCollectionRef = collection(db, "groups", data.group_id, "bills")

    const billRef = doc(billsCollectionRef)

    batch.set(billRef, data)

    if (data.paid_by_id.trim().length !== 0) {
      const paymentsCollectionRef = collection(
        db,
        "groups",
        data.group_id,
        "payments"
      )

      const paymentRef = doc(paymentsCollectionRef)

      batch.set(paymentRef, {
        bill_id: billRef.id,
        amount: data.amount,
        paid_by_id: data.paid_by_id,
        received_by_id: null,
        created_at: Timestamp.now(),
      })
    }

    const currentUserProfile = await getUserProfile()

    const activityConfig = notificationTypesMap.get("bill_created")!

    const activity: ActivityRecord = {
      type: activityConfig.key,
      title: activityConfig.title,
      body: activityConfig.body,
      url: `/groups/${data.group_id}/bills/${billRef.id}`,
      userId: currentUserProfile.id,
      userAvatar: currentUserProfile.avatar,
      userName: currentUserProfile.nickname,
      params: {
        user: currentUserProfile.nickname,
        bill: data.name,
        group: groupName,
      },
    }

    const recipients = groupMembers.filter((id) => id !== user.uid)
    await createNotification(activity, recipients)
    await batch.commit()

    return billRef.id
  } catch (error) {
    if (error instanceof Error) {
      throw new Error(error.message)
    }
  }
}

export async function getGroupBills(groupId: string) {
  const user = auth.currentUser

  if (!user) {
    throw new Error("Please sign in to view bills.")
  }

  const billsSnapshot = await getDocs(
    query(
      collection(db, "groups", groupId, "bills"),
      orderBy("created_at", "desc")
    )
  )

  return billsSnapshot.docs.map((doc) => ({
    ...(doc.data() as Bill),
    id: doc.id,
  }))
}

export async function getPersonalBills() {
  const user = auth.currentUser

  if (!user) {
    throw new Error("Please sign in to view bills.")
  }

  console.log(await user?.getIdToken())

  const groups = await getGroups()

  const transactions = await Promise.all(
    groups.map(async (group) => {
      const billsQuery = query(
        collection(db, "groups", group.id, "bills"),
        where("member_ids", "array-contains", user.uid)
      )

      const paymentsQuery = query(
        collection(db, "groups", group.id, "payments"),
        or(
          where("paid_by_id", "==", user.uid),
          where("received_by_id", "==", user.uid)
        )
      )

      const [billSnapshots, paymentSnapshots] = await Promise.all([
        getDocs(billsQuery),
        getDocs(paymentsQuery),
      ])

      const bills = billSnapshots.docs.map((snapshot) => ({
        ...(snapshot.data() as Bill),
        id: snapshot.id,
      }))

      const payments = paymentSnapshots.docs.map((snapshot) => ({
        ...(snapshot.data() as Payment),
        id: snapshot.id,
      }))

      return {
        group,
        bills,
        payments,
      }
    })
  )

  return transactions
}

export async function settleBill(groupId: string, billIds: string[]) {
  const user = auth.currentUser

  if (!user) {
    throw new Error("Please sign in to view bills.")
  }

  const response = await Promise.all(
    billIds.map(async (billId) => {
      const reference = doc(db, "groups", groupId, "bills", billId)

      await runTransaction(db, async (transaction) => {
        const snapshot = await transaction.get(reference)

        if (!snapshot.exists()) {
          throw new Error(`Bill not found.`)
        }
        const bill = snapshot.data() as Bill

        let amount = 0
        const members = bill.members.map((member) => {
          if (member.id !== user.uid) return member

          amount = member.amount
          return {
            ...member,
            paid_amount: member.amount,
            payment_sent: true,
            payment_status: "paid",
          }
        })

        transaction.update(reference, {
          members,
          updated_at: serverTimestamp(),
        })
        const paymentReference = doc(
          collection(db, "groups", groupId, "payments")
        )

        transaction.set(paymentReference, {
          bill_id: billId,
          created_at: serverTimestamp(),
          amount,
          paid_by_id: user.uid,
          received_by_id: null,
        })

        const currentUserProfile = await getUserProfile()

        const activityConfig = notificationTypesMap.get("bill_settled")!

        const activity: ActivityRecord = {
          type: activityConfig.key,
          title: activityConfig.title,
          body: activityConfig.body,
          url: `/groups/${groupId}/bills/${billId}`,
          userId: currentUserProfile.id,
          userAvatar: currentUserProfile.avatar,
          userName: currentUserProfile.nickname,
          params: {
            user: currentUserProfile.nickname,
          },
        }

        await createNotification(activity, [bill.paid_by_id])
      })
      return "success"
    })
  )
  return response
}

export async function getPayment(
  groupId: string,
  billId: string,
  payerId: string
) {
  const collectionRef = collection(db, "groups", groupId, "payments")

  const collectionQuery = query(
    collectionRef,
    and(where("bill_id", "==", billId), where("paid_by_id", "==", payerId))
  )

  const snapshots = await getDocs(collectionQuery)

  if (snapshots.empty) {
    return null
  }
  const [payment] = snapshots.docs.map((doc) => {
    return {
      id: doc.id,
      ...(doc.data() as Omit<Payment, "id">),
    }
  })
  return payment
}

export async function receivePayment( 
  groupId: string,
  billId: string,
  paymentId: string,
  payerId: string,
  notificationRef: string
) {
  const user = getUser()

  const paymentRef = doc(db, "groups", groupId, "payments", paymentId)
  const billRef = doc(db, "groups", groupId, "bills", billId)

  await runTransaction(db, async (transaction) => {
    // Read both documents first
    const [paymentSnapshot, billSnapshot] = await Promise.all([
      transaction.get(paymentRef),
      transaction.get(billRef),
    ])

    if (!paymentSnapshot.exists()) {
      throw new Error("Payment not found.")
    }

    if (!billSnapshot.exists()) {
      throw new Error("Bill not found.")
    }

    const payment = paymentSnapshot.data() as Payment
    const bill = billSnapshot.data() as Bill

    // Validate payment details
    if (payment.bill_id !== billId) {
      throw new Error("Payment does not belong to this bill.")
    }

    if (bill.paid_by_id !== user.uid) {
      throw new Error("You are not authorized to confirm this payment.")
    }

    const updatedMembers = bill.members.map((member) => {
      if (member.id === payerId) {
        return {
          ...member,
          payment_received: true,
        }
      }

      return member
    })

    // Update bill and payment atomically
    transaction.update(billRef, {
      members: updatedMembers,
      updated_at: serverTimestamp(),
    })

    transaction.update(paymentRef, {
      status: "confirmed",
      received_by_id: user.uid,
      updated_at: serverTimestamp(),
    })

    const currentUserProfile = await getUserProfile()

    const activityConfig = notificationTypesMap.get("bill_received")!

    const activity: ActivityRecord = {
      type: activityConfig.key,
      title: activityConfig.title,
      body: activityConfig.body,
      url: `/groups/${groupId}/bills/${billId}`,
      userId: currentUserProfile.id,
      userAvatar: currentUserProfile.avatar,
      userName: currentUserProfile.nickname,
      params: {
        user: currentUserProfile.nickname,
        amount: formatAmount(payment.amount),
        notificationRef,
      },
    }

    console.log(activity)
    await createNotification(activity, [payerId])
  })
}

// HELPER FUNCTIONS

export function getPersonalOutstanding(transactions: PersonalTransaction[]) {
  const user = auth.currentUser

  if (!user) throw new Error("Please sign in to create bill.")

  let totalOwed = 0
  let totalOwedToMe = 0

  transactions.forEach(({ bills }) => {
    bills.forEach((bill) => {
      // Your unpaid share of a bill paid by someone else
      if (bill.paid_by_id && bill.paid_by_id !== user.uid) {
        const yourShare = bill.members.find((member) => member.id === user.uid)

        if (yourShare?.payment_status === "unpaid") {
          totalOwed += yourShare.amount
        }
      }

      // Unpaid shares of a bill you paid for
      if (bill.paid_by_id === user.uid) {
        bill.members.forEach((member) => {
          if (member.id !== user.uid && member.payment_status === "unpaid") {
            totalOwedToMe += member.amount
          }
        })
      }
    })
  })

  return {
    totalOwed,
    totalOwedToMe,
    netBalance: totalOwedToMe - totalOwed,
  }
}

export function getGroupBalances(
  transactions: PersonalTransaction[],
  userId: string
): GroupBalance[] {
  return transactions.map(({ group, bills }) => {
    let totalOwed = 0
    let totalOwedToMe = 0

    bills.forEach((bill) => {
      // Ignore bills that haven't been paid to the provider.
      if (!bill.paid_by_id) return

      bill.members.forEach((member) => {
        const outstanding = member.amount - (member.paid_amount ?? 0)

        if (outstanding <= 0) return

        // You owe another member.
        if (member.id === userId && bill.paid_by_id !== userId) {
          totalOwed += outstanding
        }

        // Another member owes you.
        if (bill.paid_by_id === userId && member.id !== userId) {
          totalOwedToMe += outstanding
        }
      })
    })

    return {
      group: {
        ...group,
        members: group.member_ids.length,
      },
      totalOwed,
      totalOwedToMe,
      netBalance: totalOwedToMe - totalOwed,
    }
  })
}

export function getPersonalBillStatus(
  bill: Bill,
  userId: string,
): PersonalBillBalance {
  if (!bill.paid_by_id) {
    return {
      status: "unpaid",
      amount: 0,
    }
  }

  if (bill.paid_by_id !== userId) {
    const userShare = bill.members.find((member) => member.id === userId)

    const outstanding = Math.max(
      0,
      (userShare?.amount ?? 0) - (userShare?.paid_amount ?? 0)
    )

    return {
      status: outstanding > 0 ? "owe" : "settled",
      amount: outstanding,
    }
  }

  const outstanding = bill.members
    .filter((member) => member.id !== userId)
    .reduce(
      (total, member) =>
        total + Math.max(0, member.amount - (member.paid_amount ?? 0)),
      0
    )

  return {
    status: outstanding > 0 ? "owed" : "settled",
    amount: outstanding,
  }
}

export function getGroupBalance(
  bills: Bill[],
  userId: string
): Omit<GroupBalance, "group"> {
  let totalOwed = 0
  let totalOwedToMe = 0

  bills.forEach((bill) => {
    // Ignore bills that haven't been paid to the provider.
    if (!bill.paid_by_id) return

    bill.members.forEach((member) => {
      const outstanding = Math.max(0, member.amount - (member.paid_amount ?? 0))

      if (outstanding === 0) return

      // You owe another member.
      if (member.id === userId && bill.paid_by_id !== userId) {
        totalOwed += outstanding
      }

      // Another member owes you.
      if (bill.paid_by_id === userId && member.id !== userId) {
        totalOwedToMe += outstanding
      }
    })
  })

  return {
    totalOwed,
    totalOwedToMe,
    netBalance: totalOwedToMe - totalOwed,
  }
}

export function getFriendBalances(
  bills: Bill[],
  userId: string
): FriendBalance[] {
  const balances: Record<string, FriendBalance> = {}

  bills.forEach((bill) => {
    // Only count bills already paid to the provider.
    if (!bill.paid_by_id) return

    // console.log(bill, bill.paid_by_id === userId);

    bill.members.forEach((member) => {
      const outstanding = Math.max(0, member.amount - (member.paid_amount ?? 0))

      if (outstanding === 0) return

      let friendId: string | null = null
      let isOwedToMe = false

      // Current user owes the person who paid.
      if (member.id === userId && bill.paid_by_id !== userId) {
        friendId = bill.paid_by_id
      }

      // Another member owes the current user.
      if (bill.paid_by_id === userId && member.id !== userId) {
        friendId = member.id
        isOwedToMe = true
      }

      if (!friendId) return

      if (!balances[friendId]) {
        balances[friendId] = {
          friend_id: friendId,
          totalOwed: 0,
          totalOwedToMe: 0,
          netBalance: 0,
          billCount: 0,
        }
      }

      const balance = balances[friendId]

      if (isOwedToMe) {
        balance.totalOwedToMe += outstanding
      } else {
        balance.totalOwed += outstanding
      }

      balance.billCount += 1

      balance.netBalance = balance.totalOwedToMe - balance.totalOwed
    })
  })

  return Object.values(balances)
}

export function getFriendBalanceBreakdown(
  bills: Bill[],
  userId: string,
  friendId: string
): FriendBalanceBreakdown {
  let totalOwed = 0
  let totalOwedToMe = 0

  const transactions: BalanceTransaction[] = []

  bills.forEach((bill) => {
    // Ignore bills not yet paid to the provider.
    if (!bill.paid_by_id) return

    // Friend paid for the bill, so you owe them.
    if (bill.paid_by_id === friendId) {
      const member = bill.members.find((m) => m.id === userId)

      if (!member) return

      const outstanding = Math.max(0, member.amount - (member.paid_amount ?? 0))


      totalOwed += outstanding

      transactions.push({
        bill,
        direction: "you_owe",
        amount: outstanding,
      })
    }

    // You paid for the bill, so your friend owes you.
    if (bill.paid_by_id === userId) {
      const member = bill.members.find((m) => m.id === friendId)

      if (!member) return

      if(member.amount === 0) return;

      const outstanding = Math.max(0, member.amount - (member.paid_amount ?? 0))

      totalOwedToMe += outstanding

      transactions.push({
        bill,
        direction: "they_owe_you",
        amount: outstanding,
      })
    }
  })

  return {
    friend_id: friendId,
    totalOwed,
    totalOwedToMe,
    netBalance: totalOwedToMe - totalOwed,
    transactions: transactions.sort((a, b) => {
      const dateA = (a.bill.created_at as Timestamp).toMillis()

      const dateB = (b.bill.created_at as Timestamp).toMillis()

      return dateB - dateA
    }),
  }
}

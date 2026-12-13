import { useQuery, useQueryClient } from "@tanstack/react-query"
import { onSnapshot, type Query, type DocumentData } from "firebase/firestore"
import { useEffect } from "react"

export function useFirestoreSubscription<T>(
  queryKey: unknown[],
  firestoreQuery: Query<DocumentData> | null,
  enabled = true
) {
  const queryClient = useQueryClient()

  const query = useQuery<T[]>({
    queryKey,
    queryFn: () => Promise.resolve([]),
    enabled: false,
    initialData: [],
  })

  useEffect(() => {
    if (!enabled || !firestoreQuery) return

    const unsubscribe = onSnapshot(
      firestoreQuery,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...doc.data(),
        })) as T[]

        queryClient.setQueryData(queryKey, data)
      },
      (error) => {
        console.error("Firestore subscription error:", error)
      }
    )

    return unsubscribe
  }, [queryClient, firestoreQuery, enabled])

  return query
}

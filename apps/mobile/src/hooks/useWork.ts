import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { useAuthStore } from '../store/auth'

export interface Work {
  /** Ζώα με ενεργή πρόσβαση στον ιατρικό φάκελο («Ασθενείς μου»). */
  patients: number
  /** Μέλος προσωπικού κλινικής με συνδεδεμένο λογαριασμό («Τα ραντεβού μου»). */
  staff: boolean
  clinic: string | null
}

/**
 * Ποιοι χώροι εργασίας αφορούν τον χρήστη (GET /staff/me/work) — ίδιο με το
 * web/src/hooks/useWork.ts. Μία κλήση ανά 5', σιωπηλή σε σφάλμα.
 */
export function useWork() {
  const { isAuthenticated } = useAuthStore()
  return useQuery<Work>({
    queryKey: ['my-work'],
    queryFn: () => api.get('/staff/me/work').then(r => r.data?.data ?? { patients: 0, staff: false, clinic: null }),
    enabled: isAuthenticated,
    staleTime: 5 * 60 * 1000,
    retry: false,
  })
}

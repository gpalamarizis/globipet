import { ASSUME_DELIVERED_DAYS } from './merchant.js'

/**
 * Κανόνες υπαναχώρησης / επιστροφής προϊόντος (routes/returns.ts).
 * Χωρίς εξαρτήσεις από routes, ώστε να τους χρησιμοποιούν και οι
 * παραγγελίες (routes/orders.ts) και οι αποδόσεις (lib/payouts.ts).
 */
export const RETURN_WINDOW_DAYS = 14
export const RETURN_REASONS = ['changed_mind', 'defective', 'damaged', 'wrong_item', 'not_as_described', 'other'] as const
export const RETURN_OPEN = ['requested', 'approved', 'refund_pending']
const DAY = 86_400_000

/** Αρχή της προθεσμίας υπαναχώρησης για μια αποστολή (null: δεν έχει σταλεί). */
export function returnWindowStart(sh: { status: string; delivered_at: Date | null; shipped_at: Date | null }): Date | null {
  if (sh.delivered_at) return sh.delivered_at
  if (sh.shipped_at) return new Date(sh.shipped_at.getTime() + ASSUME_DELIVERED_DAYS * DAY)
  return null
}

/** Μπορεί ο πελάτης να ζητήσει επιστροφή τώρα; (χωρίς έλεγχο ανοιχτού αιτήματος) */
export function canRequestReturn(sh: { status: string; delivered_at: Date | null; shipped_at: Date | null; provider_payout: number }, now = Date.now()): boolean {
  if (!['shipped', 'delivered'].includes(sh.status)) return false
  if (!(Number(sh.provider_payout) > 0.005)) return false // ήδη επιστραμμένη
  const start = returnWindowStart(sh)
  if (!start) return false
  // Πριν από την (υποθετική) παράδοση: επιτρέπεται — ο πελάτης την παρέλαβε νωρίτερα.
  return now <= start.getTime() + RETURN_WINDOW_DAYS * DAY
}


/**
 * Μεταφορικά — υπολογίζονται στον server.
 *
 * Κάθε έμπορος στέλνει χωριστά, άρα το μεταφορικό και το όριο δωρεάν
 * αποστολής εφαρμόζονται ΑΝΑ ΕΜΠΟΡΟ. Το μεταφορικό αποδίδεται ολόκληρο
 * στον έμπορο (χωρίς προμήθεια) — εκείνος πληρώνει τη μεταφορική.
 *
 * Ίδιες τιμές με apps/web/src/lib/shipping.ts και apps/mobile/src/lib/shipping.ts.
 */
export const SHIPPING_METHODS: Record<string, number> = {
  boxnow: 2.50,
  acs:    3.99,
  elta:   4.50,
}
/** Δωρεάν αποστολή για υποσύνολο έμπορου ΑΝΩ του ορίου (όχι ίσο). */
export const FREE_SHIPPING_THRESHOLD = 50

const round2 = (n: number) => Math.round(n * 100) / 100

export function methodPrice(method: string | undefined): number {
  const price = SHIPPING_METHODS[String(method || '').toLowerCase()]
  // Άγνωστη μέθοδος → η φθηνότερη, ποτέ δωρεάν.
  return price ?? Math.min(...Object.values(SHIPPING_METHODS))
}

export function shippingCostFor(method: string | undefined, subtotal: number): number {
  if (subtotal > FREE_SHIPPING_THRESHOLD) return 0
  return methodPrice(method)
}

/**
 * Μεταφορικά ανά έμπορο. `lines`: γραμμές με τον έμπορο και το ποσό μετά την
 * έκπτωση. Γραμμές χωρίς έμπορο (παλιά προϊόντα) μετρούν ως μία ομάδα ''.
 */
export function shippingBySeller(lines: { provider_email?: string | null; final: number }[], method: string | undefined) {
  const subtotals = new Map<string, number>()
  for (const l of lines) {
    const k = l.provider_email || ''
    subtotals.set(k, (subtotals.get(k) ?? 0) + (Number(l.final) || 0))
  }
  const byProvider: Record<string, number> = {}
  let total = 0
  for (const [k, sub] of subtotals) {
    const c = shippingCostFor(method, round2(sub))
    byProvider[k] = c
    total += c
  }
  return { byProvider, subtotals: Object.fromEntries([...subtotals].map(([k, v]) => [k, round2(v)])), total: round2(total), sellers: subtotals.size }
}

/** Σύνολο μεταφορικών για κάθε μέθοδο (προεπισκόπηση ταμείου). */
export function shippingQuote(lines: { provider_email?: string | null; final: number }[]) {
  const out: Record<string, number> = {}
  for (const m of Object.keys(SHIPPING_METHODS)) out[m] = shippingBySeller(lines, m).total
  return out
}

import prisma from './prisma.js'
import { PAYOUT_HOLD_DAYS, ASSUME_DELIVERED_DAYS } from './merchant.js'
import { RETURN_OPEN } from './returnRules.js'

/**
 * Καθολικό αποδόσεων: τι οφείλει η GlobiPet σε κάθε έμπορο/πάροχο.
 *
 * Πηγές (το ποσό είναι ήδη μετά την προμήθεια):
 *   - shipment   αποστολή προϊόντων (αμοιβή + μεταφορικό). Αποδίδεται
 *                PAYOUT_HOLD_DAYS ημέρες μετά την παράδοση (υπαναχώρηση).
 *                Αν ο έμπορος δεν σημείωσε «Παραδόθηκε», η παράδοση
 *                θεωρείται ASSUME_DELIVERED_DAYS μετά την αποστολή.
 *   - booking    ολοκληρωμένη και πληρωμένη κράτηση υπηρεσίας.
 *   - telehealth ολοκληρωμένη και πληρωμένη τηλεσυνεδρία.
 *
 * Κατάσταση γραμμής:
 *   eligible   μπορεί να αποδοθεί τώρα
 *   held       σε αναμονή (δεν στάλθηκε / μέσα στην περίοδο υπαναχώρησης)
 *   review     θέλει έλεγχο από admin (π.χ. μερική επιστροφή χρημάτων στην παραγγελία)
 * Ό,τι έχει ήδη αποδοθεί (payout_items) δεν εμφανίζεται.
 */
export type LedgerLine = {
  source_type: 'shipment' | 'booking' | 'telehealth'
  source_id: string
  provider_email: string
  amount: number
  state: 'eligible' | 'held' | 'review'
  available_at: string | null
  label: string
  date: string
  order_id?: string
}

const DAY = 86_400_000
const r2 = (n: number) => Math.round(n * 100) / 100

export async function ledger(providerEmail?: string): Promise<LedgerLine[]> {
  const byProvider = providerEmail ? { provider_email: providerEmail } : {}
  const now = Date.now()

  const [shipments, bookings, sessions, paid] = await Promise.all([
    prisma.orderShipment.findMany({ where: { ...byProvider, status: { not: 'cancelled' } } }),
    prisma.booking.findMany({
      where: { ...byProvider, status: 'completed', payment_status: { in: ['paid', 'partially_refunded'] }, provider_payout_amount: { gt: 0 } },
      select: { id: true, provider_email: true, provider_payout_amount: true, service: { select: { title: true } }, booking_date: true, updated_at: true },
    }),
    prisma.telehealthConsultation.findMany({
      where: { ...byProvider, status: 'completed', payment_status: { in: ['paid', 'partially_refunded'] }, provider_payout_amount: { gt: 0 } },
      select: { id: true, provider_email: true, provider_payout_amount: true, scheduled_date: true, created_at: true },
    }),
    prisma.payoutItem.findMany({ select: { source_type: true, source_id: true } }),
  ])
  const done = new Set(paid.map(p => `${p.source_type}:${p.source_id}`))

  const orders = shipments.length
    ? await prisma.order.findMany({ where: { id: { in: [...new Set(shipments.map(s => s.order_id))] } }, select: { id: true, payment_status: true } })
    : []
  const payState = new Map(orders.map(o => [o.id, o.payment_status]))

  // Ανοιχτό αίτημα επιστροφής (routes/returns): η αποστολή μένει σε αναμονή.
  const openReturns = shipments.length
    ? new Set((await prisma.returnRequest.findMany({
        where: { shipment_id: { in: shipments.map(s => s.id) }, status: { in: RETURN_OPEN } },
        select: { shipment_id: true },
      })).map(r => r.shipment_id))
    : new Set<string>()

  const out: LedgerLine[] = []
  for (const s of shipments) {
    if (done.has(`shipment:${s.id}`)) continue
    // Μηδενισμένη από επιστροφή (μη διαθέσιμο / υπαναχώρηση): τίποτα προς απόδοση.
    if (!(Number(s.provider_payout) > 0.005)) continue
    const ps = payState.get(s.order_id)
    if (ps === 'refunded' || ps === 'unpaid' || !ps) continue
    const delivered = s.delivered_at?.getTime()
      ?? (s.shipped_at ? s.shipped_at.getTime() + ASSUME_DELIVERED_DAYS * DAY : null)
    const availableAt = delivered != null ? delivered + PAYOUT_HOLD_DAYS * DAY : null
    const state: LedgerLine['state'] = ps !== 'paid' ? 'review'
      : openReturns.has(s.id) ? 'held'
      : availableAt != null && availableAt <= now ? 'eligible' : 'held'
    out.push({
      source_type: 'shipment', source_id: s.id, provider_email: s.provider_email,
      amount: r2(s.provider_payout), state,
      available_at: availableAt != null ? new Date(availableAt).toISOString() : null,
      label: `#${s.order_id.slice(0, 8)}`, date: s.created_at.toISOString(), order_id: s.order_id,
    })
  }
  for (const b of bookings) {
    if (done.has(`booking:${b.id}`)) continue
    out.push({
      source_type: 'booking', source_id: b.id, provider_email: b.provider_email,
      amount: r2(Number(b.provider_payout_amount) || 0), state: 'eligible',
      available_at: b.updated_at.toISOString(), label: b.service?.title || 'Κράτηση', date: b.booking_date,
    })
  }
  for (const c of sessions) {
    if (done.has(`telehealth:${c.id}`)) continue
    out.push({
      source_type: 'telehealth', source_id: c.id, provider_email: c.provider_email,
      amount: r2(Number(c.provider_payout_amount) || 0), state: 'eligible',
      available_at: c.created_at.toISOString(), label: 'Τηλεϊατρική', date: c.scheduled_date,
    })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

/** Σύνολα ανά κατάσταση. */
export function totals(lines: LedgerLine[]) {
  const t = { eligible: 0, held: 0, review: 0 }
  for (const l of lines) t[l.state] = r2(t[l.state] + l.amount)
  return t
}

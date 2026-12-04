import type { Prisma } from '@prisma/client'
import { revokeForRefundTx } from './loyalty.js'

/**
 * Τελική εγγραφή μιας επιστροφής που ΕΓΙΝΕ (ή κρίθηκε ότι έγινε) σε
 * παραγγελία / κράτηση / συνεδρία τηλεϊατρικής — ΕΝΑ σημείο για όλες τις ροές:
 *   · POST /admin/refund (routes/admin.ts)
 *   · «Σήμανση ως λυμένο» επιστροφής admin (routes/admin-refunds.ts)
 *   · εργασία κολλημένων επιστροφών admin (lib/cancellation.ts)
 *   · εξωτερική επιστροφή από τον πίνακα της Viva (lib/externalRefund.ts)
 *
 * Πριν, μόνο το /admin/refund και η εξωτερική επιστροφή μείωναν αμοιβή
 * παρόχου/προμήθεια· η «Σήμανση ως λυμένο» και η εργασία των κολλημένων
 * έγραφαν μόνο payment_status (ο πάροχος έμενε να εισπράξει ολόκληρη την
 * αμοιβή μιας επιστραμμένης πληρωμής) και δεν ακύρωναν τίποτα.
 *
 * ΤΙ ΚΑΝΕΙ — μέσα στη συναλλαγή βάσης του καλούντος (`tx`):
 *   1. Μετάβαση payment_status `fromStatus` → `toStatus` ΥΠΟ ΣΥΝΘΗΚΗ (ίδια
 *      κατάσταση, ίδια πληρωμή — updateMany). Αν δεν περάσει (count ≠ 1):
 *      τίποτα άλλο, `applied: false`.
 *   2. Στην ΙΔΙΑ εγγραφή: αμοιβή παρόχου και προμήθεια × keep, όπου
 *      keep = (ό,τι έμενε πληρωμένο − ποσό επιστροφής) / ό,τι έμενε πληρωμένο
 *      (πλήρης επιστροφή → 0).
 *   3. ΠΛΗΡΗΣ επιστροφή ακυρώνει ό,τι δεν έχει ολοκληρωθεί, υπό συνθήκη
 *      (ίδια κατάσταση ζωής — μια ταυτόχρονη «Ολοκληρώθηκε» δεν
 *      αντικαθίσταται): παραγγελία pending/confirmed/processing → cancelled·
 *      κράτηση/συνεδρία όχι completed/no_show/cancelled → cancelled.
 *   4. Παραγγελία, ΠΛΗΡΗΣ επιστροφή, που ακυρώθηκε ΑΠΟ ΑΥΤΗ τη μετάβαση
 *      (βήμα 3): επαναφορά του αποθέματος που δεσμεύτηκε για ΑΥΤΗ την πληρωμή
 *      (καταγραφή order_stock_reserved του orders.ts claimOrderPayment).
 *      Ήδη ακυρωμένη (από άλλη ροή, που χειρίστηκε ή όχι το απόθεμα) ή
 *      απεσταλμένη / παραδομένη: καμία επαναφορά — αλλιώς διπλή επαναφορά.
 *
 * ΜΙΑ ΦΟΡΑ: όλα εξαρτώνται από τη μετάβαση του βήματος 1, που περνά μόνο μία
 * φορά (μετά η εγγραφή δεν είναι πια σε `fromStatus`). Καμία κίνηση χρημάτων.
 */
export type SettleResource = 'order' | 'booking' | 'telehealth'

/** Ίδιο με routes/orders.ts ORDER_STOCK_RESERVED_ACTION (χωρίς κυκλική εισαγωγή). */
const ORDER_STOCK_RESERVED = 'order_stock_reserved'
/** Πλήρης επιστροφή ακυρώνει μόνο ό,τι δεν έχει ολοκληρωθεί. */
export const ORDER_CANCELLABLE = ['pending', 'confirmed', 'processing']
export const SESSION_FINAL = ['completed', 'no_show', 'cancelled']

const round2 = (n: number) => Math.round(n * 100) / 100

export interface RefundSettlement {
  type: SettleResource
  id: string
  /** payment_ref της εγγραφής (η πληρωμή που επιστράφηκε) — μέρος της συνθήκης. */
  paymentRef: string
  /** payment_status που πρέπει να έχει τώρα η εγγραφή (refunding, paid, partially_refunded). */
  fromStatus: string
  toStatus: 'refunded' | 'partially_refunded'
  /** Ό,τι έμενε πληρωμένο ΠΡΙΝ από αυτή την επιστροφή. */
  remainingBefore: number
  /** Το ποσό αυτής της επιστροφής. */
  amount: number
  /**
   * Μόνο παραγγελία: η επιστροφή αφορά ΣΥΓΚΕΚΡΙΜΕΝΕΣ αποστολές (έμπορος
   * «μη διαθέσιμο», υπαναχώρηση — lib/shipmentRefund). Αυτές μηδενίζονται·
   * οι αποστολές των άλλων εμπόρων μένουν ανέγγιχτες. Χωρίς αυτό: από την
   * καταγραφή διεκδίκησης (shipment_ids), αλλιώς αναλογικά σε όλες.
   */
  shipmentIds?: string[]
}

export interface SettleResult {
  applied: boolean
  cancelled: boolean
  stockRestored: boolean
  /** Κατάσταση ζωής (status) πριν τη μετάβαση. */
  previousLifeStatus: string | null
  keep: number
}

/** Ποσοστό της αμοιβής/προμήθειας που μένει μετά την επιστροφή (0…1). */
export function refundKeepRatio(remainingBefore: number, amount: number, full: boolean): number {
  if (full) return 0
  if (!(remainingBefore > 0.005) || !Number.isFinite(amount)) return 0
  return Math.min(1, Math.max(0, (remainingBefore - Math.max(0, amount)) / remainingBefore))
}

const MODEL: Record<SettleResource, 'order' | 'booking' | 'telehealthConsultation'> = {
  order: 'order', booking: 'booking', telehealth: 'telehealthConsultation',
}

export async function settleRefundTx(tx: Prisma.TransactionClient, s: RefundSettlement): Promise<SettleResult> {
  const model = (tx as any)[MODEL[s.type]]
  const none: SettleResult = { applied: false, cancelled: false, stockRestored: false, previousLifeStatus: null, keep: 1 }
  const rec = await model.findUnique({
    where: { id: s.id },
    select: { status: true, payment_status: true, payment_ref: true, provider_payout_amount: true, platform_fee_amount: true },
  })
  if (!rec || rec.payment_status !== s.fromStatus || rec.payment_ref !== s.paymentRef) return none

  const full = s.toStatus === 'refunded'
  const keep = refundKeepRatio(s.remainingBefore, s.amount, full)
  const data: any = { payment_status: s.toStatus }
  const shipmentIds = s.type === 'order' && !full
    ? (s.shipmentIds ?? await claimedShipmentIds(tx, s.id, s.paymentRef))
    : (s.shipmentIds ?? null)
  if (shipmentIds?.length && !full) {
    // Στοχευμένη επιστροφή: αφαιρείται ακριβώς ό,τι αντιστοιχούσε σε αυτές τις αποστολές.
    const sh = await tx.orderShipment.findMany({
      where: { id: { in: shipmentIds }, order_id: s.id },
      select: { provider_payout: true, platform_fee: true },
    })
    const payout = sh.reduce((a, r) => a + Number(r.provider_payout || 0), 0)
    const fee = sh.reduce((a, r) => a + Number(r.platform_fee || 0), 0)
    if (rec.provider_payout_amount != null) data.provider_payout_amount = Math.max(0, round2(Number(rec.provider_payout_amount) - payout))
    if (rec.platform_fee_amount != null) data.platform_fee_amount = Math.max(0, round2(Number(rec.platform_fee_amount) - fee))
  } else {
    if (rec.provider_payout_amount != null) data.provider_payout_amount = round2(Number(rec.provider_payout_amount) * keep)
    if (rec.platform_fee_amount != null) data.platform_fee_amount = round2(Number(rec.platform_fee_amount) * keep)
  }
  const moved = await model.updateMany({
    where: { id: s.id, payment_status: s.fromStatus, payment_ref: s.paymentRef },
    data,
  })
  if (moved.count !== 1) return none

  let cancelled = false
  if (full) {
    const cancellable = s.type === 'order' ? ORDER_CANCELLABLE.includes(rec.status) : !SESSION_FINAL.includes(rec.status)
    if (cancellable) {
      const c = await model.updateMany({
        where: { id: s.id, status: rec.status, payment_ref: s.paymentRef },
        data: { status: 'cancelled' },
      })
      cancelled = c.count === 1
    }
  }

  let stockRestored = false
  if (full && s.type === 'order' && cancelled === true) {
    const reservedRow = await tx.auditLog.findFirst({
      where: {
        action: ORDER_STOCK_RESERVED, resource: 'order', resource_id: s.id,
        metadata: { path: ['transaction_id'], equals: s.paymentRef },
      },
      select: { metadata: true },
    })
    const items = ((reservedRow?.metadata ?? {}) as any).items ?? {}
    for (const [pid, q] of Object.entries(items)) {
      const qty = Math.floor(Number(q))
      if (!pid || !Number.isFinite(qty) || qty <= 0) continue
      await tx.product.updateMany({ where: { id: pid }, data: { stock: { increment: qty } } })
      stockRestored = true
    }
  }
  // Αποστολές εμπόρων της παραγγελίας (marketplace): στην ΙΔΙΑ συναλλαγή.
  //  · Πλήρης επιστροφή → όσες δεν έχουν σταλεί γίνονται «Ακυρώθηκε» (ο
  //    έμπορος δεν τις στέλνει, και δεν μετρούν στις αποδόσεις του).
  //  · Κάθε επιστροφή → αμοιβή/προμήθεια κάθε αποστολής × keep (πλήρης → 0),
  //    ώστε το ledger των αποδόσεων (lib/payouts) να συμφωνεί με την παραγγελία.
  //  · Αποστολή που έχει ήδη αποδοθεί στον έμπορο: καταγραφή για συμψηφισμό.
  if (s.type === 'order') {
    await settleShipmentsTx(tx, s.id, full, keep, s.paymentRef, shipmentIds && !full ? shipmentIds : undefined)
  }
  // Πόντοι επιβράβευσης αυτής της πληρωμής, αναλογικά (πλήρης → όλοι): στην ΙΔΙΑ
  // συναλλαγή, μία φορά (εξαρτάται από τη μετάβαση του βήματος 1)· σε SAVEPOINT,
  // ώστε σφάλμα εκεί να μην ακυρώνει την επιστροφή (lib/loyalty revokeForRefundTx).
  await revokeForRefundTx(tx, {
    source: s.type, ref: `${s.id}:${s.paymentRef}`, amount: s.amount, full,
    refundRef: `settle:${s.type}:${s.id}:${s.paymentRef}:${s.fromStatus}>${s.toStatus}:${round2(s.remainingBefore)}:${round2(s.amount)}`,
  })
  return { applied: true, cancelled, stockRestored, previousLifeStatus: rec.status, keep }
}

/** Αποστολές που δεν έχουν φύγει ακόμη από τον έμπορο. */
export const SHIPMENT_UNSHIPPED = ['pending', 'processing']

/**
 * Επιστροφή χρημάτων → αποστολές της παραγγελίας (βλ. settleRefundTx).
 * Επιστρέφει πόσες ακυρώθηκαν.
 */
export async function settleShipmentsTx(
  tx: Prisma.TransactionClient, orderId: string, full: boolean, keep: number, paymentRef: string,
  onlyIds?: string[],
): Promise<number> {
  // Στοχευμένη: μόνο οι αποστολές της επιστροφής, πλήρως (keep 0)· οι άλλες ανέγγιχτες.
  if (onlyIds?.length) { full = true; keep = 0 }
  const rows = await tx.orderShipment.findMany({
    where: { order_id: orderId, status: { not: 'cancelled' }, ...(onlyIds?.length ? { id: { in: onlyIds } } : {}) },
    select: { id: true, status: true, provider_email: true, provider_payout: true, platform_fee: true },
  })
  if (!rows.length) return 0
  const paid = await tx.payoutItem.findMany({
    where: { source_type: 'shipment', source_id: { in: rows.map(r => r.id) } },
    select: { source_id: true, payout_id: true, amount: true },
  })
  const paidById = new Map(paid.map(p => [p.source_id, p]))
  let cancelled = 0
  for (const r of rows) {
    const data: any = {
      provider_payout: round2(Number(r.provider_payout) * keep),
      platform_fee: round2(Number(r.platform_fee) * keep),
    }
    if (full && SHIPMENT_UNSHIPPED.includes(r.status)) { data.status = 'cancelled'; cancelled++ }
    await tx.orderShipment.update({ where: { id: r.id }, data })
    const p = paidById.get(r.id)
    if (p) {
      await tx.auditLog.create({
        data: {
          action: 'refund_after_payout', resource: 'order_shipment', resource_id: r.id,
          actor_id: null, actor_email: 'system@globipet', actor_role: 'system',
          subject_email: r.provider_email, outcome: 'failure',
          error_message: 'Refund on a shipment already paid out to the merchant — offset it in the next payout',
          metadata: {
            order_id: orderId, payout_id: p.payout_id, paid_amount: p.amount,
            new_provider_payout: data.provider_payout, payment_ref: paymentRef,
          } as any,
        },
      })
    }
  }
  return cancelled
}

/** Ίδιο με routes/admin-refunds.ts ADMIN_REFUND_CLAIM_ACTION (χωρίς κυκλική εισαγωγή). */
const CLAIM_ACTION = 'admin_refund_claim'

/**
 * Οι αποστολές μιας στοχευμένης επιστροφής (lib/shipmentRefund), από την
 * τελευταία καταγραφή διεκδίκησης αυτής της συναλλαγής — ώστε και η «Σήμανση
 * ως λυμένο» / η εργασία των κολλημένων να μηδενίζουν τις σωστές αποστολές.
 */
async function claimedShipmentIds(tx: Prisma.TransactionClient, orderId: string, paymentRef: string): Promise<string[] | null> {
  const row = await tx.auditLog.findFirst({
    where: {
      action: CLAIM_ACTION, resource: 'order', resource_id: orderId,
      metadata: { path: ['transaction_id'], equals: paymentRef },
    },
    orderBy: { created_at: 'desc' },
    select: { metadata: true },
  })
  const ids = ((row?.metadata ?? {}) as any).shipment_ids
  return Array.isArray(ids) && ids.length ? ids.map(String) : null
}

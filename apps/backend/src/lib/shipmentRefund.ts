import prisma from './prisma.js'
import { audit } from './audit.js'
import { refundVivaTransaction, isRefundOutcomeUnknown } from './viva.js'
import { withRefundLock } from './refundLock.js'
import { REFUND_IN_PROGRESS_MESSAGE } from './cancellation.js'
import { settleRefundTx, type SettleResult } from './refundSettlement.js'
import { ADMIN_REFUND_CLAIM_ACTION, adminRefundLockKey, adminRefundDone } from '../routes/admin-refunds.js'

/**
 * ΕΠΙΣΤΡΟΦΗ ΧΡΗΜΑΤΩΝ ΓΙΑ ΜΙΑ ΑΠΟΣΤΟΛΗ ΕΜΠΟΡΟΥ (marketplace)
 *
 *   Χρήσεις: ο έμπορος δηλώνει «μη διαθέσιμο» (routes/provider.ts) και η
 *   εγκεκριμένη υπαναχώρηση / επιστροφή προϊόντος (routes/returns.ts).
 *
 *   Ίδια ροή με την επιστροφή του διαχειριστή (routes/admin.ts POST /refund),
 *   με τις ΙΔΙΕΣ καταγραφές — ώστε η σελίδα «Αποτυχημένες επιστροφές», η
 *   «Σήμανση ως λυμένο» και η εργασία των κολλημένων να τη χειρίζονται χωρίς
 *   αλλαγή:
 *     1. Ατομική διεκδίκηση paid → refunding (+ ADMIN_REFUND_CLAIM_ACTION με
 *        shipment_ids — βλ. lib/refundSettlement claimedShipmentIds).
 *     2. Κλείδωμα ανά συναλλαγή → κλήση Viva (ποσό αυτής της αποστολής) →
 *        καταγραφή 'refund'.
 *     3. Τελική εγγραφή σε μία συναλλαγή (settleRefundTx): η αποστολή
 *        μηδενίζεται (και ακυρώνεται αν δεν έχει σταλεί), οι αποστολές των
 *        άλλων εμπόρων μένουν ανέγγιχτες.
 *   Άγνωστη έκβαση στη Viva → μένει refunding (ποτέ πίσω σε paid).
 *
 * ΠΕΡΙΟΡΙΣΜΟΣ (σκόπιμος)
 *   Μόνο από payment_status «paid»: η πρώτη επιστροφή μιας συναλλαγής. Οι
 *   ροές αποκατάστασης υποθέτουν μία επιστροφή ανά συναλλαγή Viva (βλ.
 *   adminRefundDone). Δεύτερη επιστροφή στην ίδια παραγγελία (άλλος έμπορος)
 *   → 409 και ειδοποίηση στον διαχειριστή, που την κάνει από τις Επιστροφές.
 *   Παραδόσεις συνδρομής (Stripe) → ο διαχειριστής, από το Stripe.
 */

export type ShipmentRefundResult =
  | { ok: true; amount: number; full: boolean; cancelled: boolean }
  | { ok: false; code: number; message: string; in_progress?: boolean; needs_admin?: boolean }

const r2 = (n: number) => Math.round(n * 100) / 100

/** Ό,τι πλήρωσε ο πελάτης για αυτή την αποστολή: προϊόντα (μετά τις εκπτώσεις γραμμής) + μεταφορικά του εμπόρου. */
export function shipmentCustomerAmount(sh: { subtotal: number; shipping_cost: number }): number {
  return r2(Number(sh.subtotal || 0) + Number(sh.shipping_cost || 0))
}

export async function refundShipment(req: any, opts: {
  shipmentId: string
  /** Μόνο προϊόντα (χωρίς μεταφορικά) — π.χ. υπαναχώρηση όπου ο πελάτης πληρώνει την επιστροφή. Προεπιλογή: όλα. */
  amount?: number
  reason: string
  /** Ετικέτα για την καταγραφή: ποια ροή ζήτησε την επιστροφή. */
  origin: 'merchant_unavailable' | 'return_approved'
}): Promise<ShipmentRefundResult> {
  const sh = await prisma.orderShipment.findUnique({ where: { id: opts.shipmentId } })
  if (!sh) return { ok: false, code: 404, message: 'Η αποστολή δεν βρέθηκε' }
  const order = await prisma.order.findUnique({
    where: { id: sh.order_id },
    select: { id: true, user_email: true, total_amount: true, payment_status: true, payment_ref: true, payment_method: true },
  })
  if (!order) return { ok: false, code: 404, message: 'Η παραγγελία δεν βρέθηκε' }

  const actor = String(req?.user?.email ?? '')
  const needsAdmin = async (why: string): Promise<ShipmentRefundResult> => {
    await audit(req, {
      action: 'shipment_refund_needs_admin', resource: 'order_shipment', resource_id: sh.id,
      subject_email: order.user_email, outcome: 'failure', error_message: why,
      metadata: { order_id: order.id, origin: opts.origin, amount: opts.amount ?? shipmentCustomerAmount(sh), reason: opts.reason.slice(0, 500) },
    })
    return { ok: false, code: 409, needs_admin: true, message: 'Η επιστροφή χρημάτων για αυτή την παραγγελία γίνεται από τη GlobiPet — ενημερώθηκε και θα την ολοκληρώσει.' }
  }

  if (order.payment_status === 'refunding') return { ok: false, code: 409, message: 'Η επιστροφή είναι ήδη σε εξέλιξη', in_progress: true }
  if (order.payment_status === 'refunded') return { ok: false, code: 409, message: 'Η παραγγελία έχει ήδη επιστραφεί' }
  if (order.payment_method === 'stripe_subscription') return needsAdmin('Subscription delivery (Stripe) — refund from Stripe')
  if (order.payment_status === 'partially_refunded') return needsAdmin('Second refund on the same Viva transaction — refund from Admin → Refunds')
  if (order.payment_status !== 'paid') return { ok: false, code: 400, message: 'Η παραγγελία δεν είναι πληρωμένη' }
  if (!order.payment_ref) return needsAdmin('No payment reference — manual refund in Viva')

  const paid = Number(order.total_amount)
  const want = opts.amount != null ? r2(opts.amount) : shipmentCustomerAmount(sh)
  const amount = Math.min(want, paid)
  if (!(amount > 0)) return { ok: false, code: 400, message: 'Μη έγκυρο ποσό επιστροφής' }
  const full = amount >= paid - 0.005
  const newStatus = full ? 'refunded' : 'partially_refunded'
  const txn = String(order.payment_ref)

  const claimed = await prisma.order.updateMany({
    where: { id: order.id, payment_status: 'paid', payment_ref: order.payment_ref },
    data: { payment_status: 'refunding' },
  })
  if (claimed.count === 0) return { ok: false, code: 409, message: 'Η επιστροφή είναι ήδη σε εξέλιξη', in_progress: true }
  await audit(req, {
    action: ADMIN_REFUND_CLAIM_ACTION, resource: 'order', resource_id: order.id, subject_email: order.user_email,
    metadata: { transaction_id: txn, amount, full, new_status: newStatus, admin: actor, origin: opts.origin, shipment_ids: [sh.id] },
  })
  const backToPaid = () => prisma.order.updateMany({
    where: { id: order.id, payment_status: 'refunding', payment_ref: order.payment_ref },
    data: { payment_status: 'paid' },
  })

  type Out = { out: 'refunded' | 'already' | 'failed' | 'unknown'; error?: string; done?: any }
  let lock: { locked: true; value: Out } | { locked: false }
  try {
    lock = await withRefundLock(adminRefundLockKey('order', order.id, txn), async (): Promise<Out> => {
      const done = await adminRefundDone('order', order.id, txn)
      if (done) return { out: 'already', done }
      try {
        const r = await refundVivaTransaction(txn, full ? undefined : amount)
        await audit(req, {
          action: 'refund', resource: 'order', resource_id: order.id, subject_email: order.user_email,
          metadata: {
            amount, full, reason: opts.reason.slice(0, 500), origin: opts.origin, shipment_ids: [sh.id],
            viva_refund_transaction: r.transactionId, transaction_id: txn, admin: actor,
          },
        })
        return { out: 'refunded' }
      } catch (err: any) {
        const error = String(err?.message ?? err).slice(0, 500)
        if (!isRefundOutcomeUnknown(err)) return { out: 'failed', error }
        await audit(req, {
          action: 'refund', resource: 'order', resource_id: order.id, outcome: 'failure', status_code: 502, error_message: error,
          metadata: { amount, full, new_status: newStatus, error, transaction_id: txn, admin: actor, origin: opts.origin, shipment_ids: [sh.id], unknown_outcome: true },
        })
        return { out: 'unknown', error }
      }
    })
  } catch (err: any) {
    console.error('[shipment-refund] lock error', order.id, err?.message)
    await backToPaid().catch(() => {})
    return { ok: false, code: 503, message: 'Προσωρινό σφάλμα — δοκίμασε ξανά σε λίγο' }
  }
  if (!lock.locked) {
    await backToPaid()
    return { ok: false, code: 409, message: 'Η επιστροφή είναι ήδη σε εξέλιξη', in_progress: true }
  }
  const { out, error, done } = lock.value
  if (out === 'unknown') return { ok: false, code: 502, message: REFUND_IN_PROGRESS_MESSAGE, in_progress: true }
  if (out === 'failed') {
    await backToPaid()
    await audit(req, {
      action: 'refund', resource: 'order', resource_id: order.id, outcome: 'failure',
      metadata: { amount, error, transaction_id: txn, admin: actor, origin: opts.origin, shipment_ids: [sh.id] },
    })
    return { ok: false, code: 502, message: 'Η επιστροφή απορρίφθηκε από το Viva — η GlobiPet ενημερώθηκε.' }
  }

  const doneAmount = done && done.amount != null && Number.isFinite(Number(done.amount)) ? Number(done.amount) : null
  const finalAmount = doneAmount ?? amount
  const finalFull = done ? (typeof done.full === 'boolean' ? done.full : finalAmount >= paid - 0.005) : full
  let settled: SettleResult | null = null
  await prisma.$transaction(async (tx) => {
    settled = await settleRefundTx(tx, {
      type: 'order', id: order.id, paymentRef: txn, fromStatus: 'refunding',
      toStatus: finalFull ? 'refunded' : 'partially_refunded',
      remainingBefore: paid, amount: finalFull ? paid : finalAmount,
      shipmentIds: [sh.id],
    })
  })
  const st = settled as SettleResult | null
  if (st?.stockRestored) {
    await audit(req, { action: 'order_stock_restored', resource: 'order', resource_id: order.id, metadata: { transaction_id: txn, admin: actor } })
  }
  return { ok: true, amount: finalAmount, full: finalFull, cancelled: !!st?.cancelled }
}

import type { FastifyPluginAsync } from 'fastify'
import prisma from '../lib/prisma.js'
import { audit } from '../lib/audit.js'
import { langOfUser, notifyTitle } from '../lib/notifyText.js'
import { broadcastToUser } from './notifications.js'
import { sendPushToUser } from '../lib/push.js'
import { ASSUME_DELIVERED_DAYS } from '../lib/merchant.js'
import { refundShipment, shipmentCustomerAmount } from '../lib/shipmentRefund.js'

/**
 * ΥΠΑΝΑΧΩΡΗΣΗ / ΕΠΙΣΤΡΟΦΗ ΠΡΟΪΟΝΤΟΣ (marketplace)
 *
 *  ΠΕΛΑΤΗΣ
 *    GET  /returns/my                  τα αιτήματά μου
 *    POST /returns                     νέο αίτημα { shipment_id, reason, details }
 *    POST /returns/:id/cancel          ακύρωση (όσο δεν έχει γίνει επιστροφή χρημάτων)
 *
 *  ΕΜΠΟΡΟΣ (ο πωλητής της αποστολής)
 *    GET  /returns/provider            τα αιτήματα για τις αποστολές μου (?status=open|all)
 *    POST /returns/:id/approve         αποδοχή { note } — ο πελάτης στέλνει πίσω το προϊόν
 *    POST /returns/:id/reject          απόρριψη { note } (υποχρεωτική αιτιολογία)
 *    POST /returns/:id/refund          παραλαβή + επιστροφή χρημάτων (lib/shipmentRefund)
 *
 * ΚΑΝΟΝΕΣ
 *   · Ολόκληρη η αποστολή ενός εμπόρου (όχι μεμονωμένα είδη).
 *   · Μέσα σε RETURN_WINDOW_DAYS από την παράδοση (ή, χωρίς σήμανση
 *     παράδοσης, από την αποστολή + ASSUME_DELIVERED_DAYS) — ίδιο με την
 *     περίοδο αναμονής των αποδόσεων (lib/payouts).
 *   · Ένα ανοιχτό αίτημα ανά αποστολή (μοναδικός δείκτης στη βάση).
 *   · Ποσό: ό,τι πλήρωσε ο πελάτης για την αποστολή (προϊόντα + αρχικά
 *     μεταφορικά), όπως ορίζει η υπαναχώρηση (Οδηγία 2011/83/ΕΕ, άρθ. 13).
 *   · Όσο υπάρχει ανοιχτό αίτημα, η αποστολή δεν αποδίδεται στον έμπορο.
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

async function notify(email: string, type: string, message: string, link: string) {
  try {
    const lang = await langOfUser(email)
    const notification = await prisma.notification.create({
      data: { user_email: email, title: notifyTitle(type, lang), message: message.slice(0, 500), type, link },
    })
    broadcastToUser(email, { type: 'notification', notification })
    void sendPushToUser(email, { title: notification.title, body: notification.message, url: link })
  } catch (err: any) {
    console.error('[returns] notify failed', type, err?.message)
  }
}

const returnsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', (app as any).authenticate)

  // ── ΠΕΛΑΤΗΣ ─────────────────────────────────────────────────────────
  app.get('/my', async (req: any) => {
    const { email } = req.user as any
    const data = await prisma.returnRequest.findMany({ where: { user_email: email }, orderBy: { created_at: 'desc' } })
    return { data: data.map(({ provider_email, ...r }) => r) }
  })

  app.post('/', async (req: any, reply) => {
    const { email } = req.user as any
    const b = (req.body ?? {}) as any
    const reason = String(b.reason ?? '')
    if (!(RETURN_REASONS as readonly string[]).includes(reason)) return reply.code(400).send({ message: 'Διάλεξε αιτία επιστροφής', field: 'reason' })
    const details = b.details ? String(b.details).trim().slice(0, 2000) : null
    if (reason === 'other' && !details) return reply.code(400).send({ message: 'Περίγραψε την αιτία', field: 'details' })

    const sh = await prisma.orderShipment.findUnique({ where: { id: String(b.shipment_id ?? '') } })
    if (!sh) return reply.code(404).send({ message: 'Η αποστολή δεν βρέθηκε' })
    const order = await prisma.order.findUnique({ where: { id: sh.order_id }, select: { id: true, user_email: true, payment_status: true } })
    if (!order || order.user_email !== email) return reply.code(404).send({ message: 'Η αποστολή δεν βρέθηκε' })
    if (!['paid', 'partially_refunded'].includes(order.payment_status)) return reply.code(409).send({ message: 'Η παραγγελία δεν μπορεί να επιστραφεί' })
    if (!canRequestReturn(sh)) {
      return reply.code(409).send({ message: `Η επιστροφή είναι δυνατή μόνο για προϊόντα που στάλθηκαν, μέσα σε ${RETURN_WINDOW_DAYS} ημέρες από την παράδοση` })
    }
    try {
      const rr = await prisma.returnRequest.create({
        data: { order_id: order.id, shipment_id: sh.id, user_email: email, provider_email: sh.provider_email, reason, details },
      })
      await audit(req, { action: 'return_requested', resource: 'return_request', resource_id: rr.id, metadata: { shipment_id: sh.id, order_id: order.id, reason } })
      await notify(sh.provider_email, 'return_requested', `#${order.id.slice(0, 8)} · ${reason}`, '/provider?tab=returns')
      const { provider_email, ...pub } = rr
      return reply.code(201).send({ data: pub })
    } catch (err: any) {
      if (err?.code === 'P2002') return reply.code(409).send({ message: 'Υπάρχει ήδη ανοιχτό αίτημα επιστροφής για αυτή την αποστολή' })
      throw err
    }
  })

  app.post('/:id/cancel', async (req: any, reply) => {
    const { email } = req.user as any
    const r = await prisma.returnRequest.updateMany({
      where: { id: String(req.params.id), user_email: email, status: { in: ['requested', 'approved'] } },
      data: { status: 'cancelled' },
    })
    if (r.count === 0) return reply.code(409).send({ message: 'Το αίτημα δεν μπορεί πλέον να ακυρωθεί' })
    await audit(req, { action: 'return_cancelled', resource: 'return_request', resource_id: String(req.params.id) })
    return { success: true }
  })

  // ── ΕΜΠΟΡΟΣ ──────────────────────────────────────────────────────────
  app.get('/provider', async (req: any) => {
    const { email } = req.user as any
    const open = (req.query as any)?.status !== 'all'
    const rows = await prisma.returnRequest.findMany({
      where: { provider_email: email, ...(open ? { status: { in: RETURN_OPEN } } : {}) },
      orderBy: { created_at: 'desc' }, take: 200,
    })
    const shipments = rows.length
      ? await prisma.orderShipment.findMany({
          where: { id: { in: rows.map(r => r.shipment_id) } },
          select: { id: true, items: true, subtotal: true, shipping_cost: true, status: true, delivered_at: true, shipped_at: true },
        })
      : []
    const orders = rows.length
      ? await prisma.order.findMany({ where: { id: { in: [...new Set(rows.map(r => r.order_id))] } }, select: { id: true, user_name: true } })
      : []
    const shById = new Map(shipments.map(s => [s.id, s]))
    const nameById = new Map(orders.map(o => [o.id, o.user_name]))
    const counts = await prisma.returnRequest.groupBy({ by: ['status'], where: { provider_email: email }, _count: { _all: true } })
    return {
      data: rows.map(r => {
        const sh = shById.get(r.shipment_id)
        return {
          ...r,
          customer_name: nameById.get(r.order_id) ?? '',
          items: sh?.items ?? [],
          amount: sh ? shipmentCustomerAmount(sh) : null,
          delivered_at: sh?.delivered_at ?? null,
        }
      }),
      counts: Object.fromEntries(counts.map(c => [c.status, c._count._all])),
    }
  })

  /** Αίτημα του εμπόρου σε συγκεκριμένη κατάσταση, αλλιώς null. */
  async function mine(req: any, statuses: string[]) {
    const { email } = req.user as any
    const rr = await prisma.returnRequest.findUnique({ where: { id: String(req.params.id) } })
    if (!rr || rr.provider_email !== email) return { rr: null, code: 404, message: 'Το αίτημα δεν βρέθηκε' }
    if (!statuses.includes(rr.status)) return { rr: null, code: 409, message: 'Το αίτημα έχει ήδη απαντηθεί' }
    return { rr, code: 200, message: '' }
  }

  app.post('/:id/approve', async (req: any, reply) => {
    const { rr, code, message } = await mine(req, ['requested'])
    if (!rr) return reply.code(code).send({ message })
    const note = String((req.body as any)?.note ?? '').trim().slice(0, 2000) || null
    const r = await prisma.returnRequest.updateMany({
      where: { id: rr.id, status: 'requested' },
      data: { status: 'approved', merchant_note: note, decided_at: new Date() },
    })
    if (r.count === 0) return reply.code(409).send({ message: 'Το αίτημα έχει ήδη απαντηθεί' })
    await audit(req, { action: 'return_approved', resource: 'return_request', resource_id: rr.id, subject_email: rr.user_email })
    await notify(rr.user_email, 'return_approved', `#${rr.order_id.slice(0, 8)}${note ? ` · ${note}` : ''}`, '/orders')
    return { success: true }
  })

  app.post('/:id/reject', async (req: any, reply) => {
    const { rr, code, message } = await mine(req, ['requested', 'approved'])
    if (!rr) return reply.code(code).send({ message })
    const note = String((req.body as any)?.note ?? '').trim().slice(0, 2000)
    if (!note) return reply.code(400).send({ message: 'Γράψε την αιτιολογία της απόρριψης', field: 'note' })
    const r = await prisma.returnRequest.updateMany({
      where: { id: rr.id, status: { in: ['requested', 'approved'] } },
      data: { status: 'rejected', merchant_note: note, decided_at: new Date() },
    })
    if (r.count === 0) return reply.code(409).send({ message: 'Το αίτημα έχει ήδη απαντηθεί' })
    await audit(req, { action: 'return_rejected', resource: 'return_request', resource_id: rr.id, subject_email: rr.user_email, metadata: { note } })
    await notify(rr.user_email, 'return_rejected', `#${rr.order_id.slice(0, 8)} · ${note}`, '/orders')
    return { success: true }
  })

  /**
   * Ο έμπορος παρέλαβε το προϊόν: επιστροφή χρημάτων στον πελάτη (Viva).
   * Επιτρέπεται και απευθείας από «requested» (π.χ. ελαττωματικό χωρίς
   * αποστολή πίσω). Αν η επιστροφή γίνεται από τη GlobiPet → refund_pending.
   */
  app.post('/:id/refund', async (req: any, reply) => {
    const { rr, code, message } = await mine(req, ['requested', 'approved'])
    if (!rr) return reply.code(code).send({ message })
    const res = await refundShipment(req, {
      shipmentId: rr.shipment_id, origin: 'return_approved',
      reason: `Επιστροφή προϊόντος (${rr.reason})${rr.details ? `: ${rr.details}` : ''}`,
    })
    if (!res.ok && !res.needs_admin && !res.in_progress) return reply.code(res.code).send({ message: res.message })
    const status = res.ok ? 'refunded' : 'refund_pending'
    await prisma.returnRequest.update({
      where: { id: rr.id },
      data: {
        status, decided_at: rr.decided_at ?? new Date(),
        ...(res.ok ? { refund_amount: res.amount, refunded_at: new Date() } : {}),
      },
    })
    await audit(req, {
      action: 'return_refund', resource: 'return_request', resource_id: rr.id, subject_email: rr.user_email,
      outcome: res.ok ? 'success' : 'failure', error_message: res.ok ? null : res.message,
      metadata: res.ok ? { amount: res.amount, full: res.full } : { needs_admin: !!res.needs_admin, in_progress: !!res.in_progress },
    })
    if (res.ok) await notify(rr.user_email, 'return_refunded', `#${rr.order_id.slice(0, 8)} · ${res.amount.toFixed(2)}€`, '/orders')
    return { data: { status, amount: res.ok ? res.amount : null, message: res.ok ? null : res.message } }
  })
}

export default returnsRoutes

import type { FastifyPluginAsync } from 'fastify'
import prisma from '../lib/prisma.js'
import { cancelBooking, CancelError } from '../lib/cancellation.js'
import { encryptField, decryptField } from '../lib/crypto.js'
import { validateMerchantInput, merchantForOwner, sellerStatus, invalidateSellersCache, MERCHANT_AGREEMENT_VERSION, PAYOUT_HOLD_DAYS } from '../lib/merchant.js'
import { ledger, totals } from '../lib/payouts.js'
import { decryptAddress } from './orders.js'
import { sendShipmentUpdateEmail } from '../lib/email.js'
import { langOfUser, notifyTitle } from '../lib/notifyText.js'
import { broadcastToUser } from './notifications.js'
import { sendPushToUser } from '../lib/push.js'
import { audit } from '../lib/audit.js'
import { refundShipment } from '../lib/shipmentRefund.js'
import { monthlyStatement, statementCsv } from '../lib/statements.js'
import { ADMIN_REFUND_CLAIM_ACTION } from './admin-refunds.js'

const providerRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', async (req: any, reply) => {
    try {
      await (app as any).authenticate(req, reply)
      if (reply.sent) return reply
      const user = req.user as any
      if (!['service_provider', 'both', 'admin'].includes(user?.role)) {
        return reply.code(403).send({ message: 'Απαγορευμένη πρόσβαση' })
      }
    } catch {
      return reply.code(401).send({ message: 'Μη εξουσιοδοτημένος' })
    }
  })

  // Provider stats
  app.get('/stats', async (req: any) => {
    const providerEmail = (req.user as any).email

    const [bookings, services, reviews] = await Promise.all([
      prisma.booking.count({ where: { provider_email: providerEmail } }),
      prisma.service.count({ where: { provider_email: providerEmail } }),
      prisma.review.findMany({ where: { provider_email: providerEmail }, select: { rating: true } }),
    ])

    const revenueData = await prisma.booking.aggregate({
      where: { provider_email: providerEmail, status: 'completed' },
      _sum: { total_price: true }
    })

    const avgRating = reviews.length > 0
      ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
      : null

    const products = await prisma.product.count({ where: { provider_email: providerEmail } })

    return {
      bookings,
      services,
      revenue: revenueData._sum.total_price?.toFixed(2) ?? '0',
      rating: avgRating ? `${avgRating} ★` : '—',
      products,
    }
  })

  // Provider bookings
  app.get('/bookings', async (req: any) => {
    const providerEmail = (req.user as any).email
    const bookings = await prisma.booking.findMany({
      where: { provider_email: providerEmail },
      orderBy: { booking_date: 'asc' },
      include: { service: true },
    })
    return { data: bookings }
  })


  /**
   * Αίτηση επαλήθευσης παρόχου.
   *
   * Η οθόνη στο mobile έστελνε εδώ από την αρχή· το endpoint δεν υπήρχε και
   * κάθε αίτηση κατέληγε σε «Κάτι πήγε στραβά».
   */
  app.post('/verification-request', async (req: any, reply) => {
    const { email } = req.user as any
    const b = (req.body ?? {}) as any

    const full_name = String(b.full_name || '').trim()
    if (!full_name) return reply.code(400).send({ message: 'Το ονοματεπώνυμο είναι υποχρεωτικό' })

    // Ιστότοπος: εμφανίζεται ως σύνδεσμος στη διαχείριση — μόνο http(s).
    // Χωρίς σχήμα (π.χ. «www.example.gr», όπως το γράφουν οι χρήστες και
    // όπως το στέλνει η ήδη εγκατεστημένη εφαρμογή) → https://. Ό,τι άλλο
    // (javascript:, data:, …) → 400.
    let website: string | null = null
    const rawSite = b.website ? String(b.website).trim().slice(0, 300) : ''
    if (rawSite) {
      if (/^https?:\/\/[^\s]+$/i.test(rawSite)) website = rawSite
      else if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/[^\s]*)?$/i.test(rawSite)) website = `https://${rawSite}`.slice(0, 300)
      else return reply.code(400).send({ message: 'Μη έγκυρη διεύθυνση (URL)' })
    }

    // Μία εκκρεμής τη φορά — αλλιώς ο ίδιος γεμίζει την ουρά πατώντας ξανά.
    const pending = await prisma.providerVerificationRequest.findFirst({
      where: { user_email: email, status: 'pending' },
      select: { id: true, created_at: true },
    })
    if (pending) {
      return reply.code(409).send({
        message: 'Έχεις ήδη αίτηση σε εξέλιξη',
        submitted_at: pending.created_at,
      })
    }

    const years = parseInt(b.years_experience)
    const created = await prisma.providerVerificationRequest.create({
      data: {
        user_email: email,
        full_name,
        phone: b.phone ? String(b.phone).slice(0, 40) : null,
        city: b.city ? String(b.city).slice(0, 100) : null,
        business_name: b.business_name ? String(b.business_name).slice(0, 200) : null,
        // Το ΑΦΜ είναι φορολογικό στοιχείο· κρυπτογραφείται όπως τα τηλέφωνα.
        tax_number: b.tax_number ? (encryptField(String(b.tax_number).trim()) as string) : null,
        years_experience: Number.isFinite(years) && years >= 0 ? Math.min(years, 80) : null,
        specializations: typeof b.specializations === 'string'
          ? b.specializations.split(',').map((x: string) => x.trim()).filter(Boolean)
          : Array.isArray(b.specializations) ? b.specializations : [],
        bio: b.bio ? String(b.bio).slice(0, 4000) : null,
        website,
      },
      select: { id: true, status: true, created_at: true },
    })
    return reply.code(201).send({ data: created })
  })

  // ─── Στοιχεία εμπόρου (marketplace) ────────────────────────────────

  /** Τα στοιχεία εμπόρου μου + αν μπορώ να πουλάω (και τι λείπει). */
  app.get('/merchant-profile', async (req: any) => {
    const { email } = req.user as any
    const [p, status] = await Promise.all([
      prisma.merchantProfile.findUnique({ where: { provider_email: email } }),
      sellerStatus(email),
    ])
    return { data: merchantForOwner(p), status, agreement_version: MERCHANT_AGREEMENT_VERSION }
  })

  /**
   * Αποθήκευση στοιχείων εμπόρου. Η σύμβαση εμπόρου πρέπει να γίνει αποδεκτή
   * (accept_agreement: true) την πρώτη φορά και σε κάθε νέα έκδοσή της.
   */
  app.put('/merchant-profile', async (req: any, reply) => {
    const { email } = req.user as any
    const b = (req.body ?? {}) as any
    const v = validateMerchantInput(b)
    if (v.error) return reply.code(400).send({ message: v.error, field: v.field })
    const existing = await prisma.merchantProfile.findUnique({ where: { provider_email: email }, select: { agreement_version: true, agreement_accepted_at: true } })
    const current = existing?.agreement_version === MERCHANT_AGREEMENT_VERSION && !!existing?.agreement_accepted_at
    if (!current && b.accept_agreement !== true) {
      return reply.code(400).send({ message: 'Χρειάζεται αποδοχή της σύμβασης εμπόρου', field: 'accept_agreement' })
    }
    const agreement = b.accept_agreement === true
      ? { agreement_version: MERCHANT_AGREEMENT_VERSION, agreement_accepted_at: new Date() }
      : {}
    const saved = await prisma.merchantProfile.upsert({
      where: { provider_email: email },
      create: { provider_email: email, ...v.data, ...agreement },
      update: { ...v.data, ...agreement },
    })
    invalidateSellersCache()
    await audit(req, {
      action: existing ? 'merchant_profile_update' : 'merchant_profile_create', resource: 'merchant_profile',
      resource_id: saved.id, subject_email: email,
      metadata: { agreement_version: b.accept_agreement === true ? MERCHANT_AGREEMENT_VERSION : undefined },
    })
    return { data: merchantForOwner(saved), status: await sellerStatus(email) }
  })

  // ─── Παραγγελίες προϊόντων (αποστολές του εμπόρου) ─────────────────

  /** Οι αποστολές μου: μόνο οι δικές μου γραμμές, με τη διεύθυνση παράδοσης. */
  app.get('/orders', async (req: any) => {
    const { email } = req.user as any
    const status = String((req.query as any)?.status || '')
    const where: any = { provider_email: email }
    if (['pending', 'processing', 'shipped', 'delivered', 'cancelled'].includes(status)) where.status = status
    else if (status === 'open') where.status = { in: ['pending', 'processing'] }
    const rows = await prisma.orderShipment.findMany({ where, orderBy: { created_at: 'desc' }, take: 200 })
    const orders = rows.length
      ? await prisma.order.findMany({
          where: { id: { in: [...new Set(rows.map(r => r.order_id))] } },
          select: { id: true, user_name: true, shipping_address: true, payment_status: true, created_at: true },
        })
      : []
    const byId = new Map(orders.map(o => [o.id, o]))
    // Μερική επιστροφή που αφορούσε ΑΛΛΗ αποστολή (άλλου εμπόρου, lib/shipmentRefund):
    // για αυτή την αποστολή η παραγγελία μένει «πληρωμένη» — χωρίς προειδοποίηση.
    const partial = orders.filter(o => o.payment_status === 'partially_refunded').map(o => o.id)
    const otherOnly = new Set<string>()
    if (partial.length) {
      const claims = await prisma.auditLog.findMany({
        where: { action: ADMIN_REFUND_CLAIM_ACTION, resource: 'order', resource_id: { in: partial } },
        select: { resource_id: true, metadata: true },
      })
      const byOrder = new Map<string, string[][]>()
      for (const c of claims) {
        const ids = (c.metadata as any)?.shipment_ids
        const l = byOrder.get(String(c.resource_id)) ?? []
        l.push(Array.isArray(ids) ? ids.map(String) : [])
        byOrder.set(String(c.resource_id), l)
      }
      for (const r of rows) {
        const l = byOrder.get(r.order_id)
        if (l?.length && l.every(ids => ids.length > 0 && !ids.includes(r.id))) otherOnly.add(r.id)
      }
    }
    const counts = await prisma.orderShipment.groupBy({ by: ['status'], where: { provider_email: email }, _count: { _all: true } })
    return {
      data: rows.map(r => {
        const o = byId.get(r.order_id)
        const a = decryptAddress(o?.shipping_address) || {}
        return {
          ...r,
          order_created_at: o?.created_at ?? r.created_at,
          payment_status: otherOnly.has(r.id) ? 'paid' : (o?.payment_status ?? null),
          customer_name: a.full_name || o?.user_name || '',
          shipping_address: {
            full_name: a.full_name ?? null, phone: a.phone ?? null,
            street: a.street ?? a.address ?? null, city: a.city ?? null,
            postal_code: a.postal_code ?? null, notes: a.notes ?? null,
            shipping_method: a.shipping_method ?? null,
          },
        }
      }),
      counts: Object.fromEntries(counts.map(c => [c.status, c._count._all])),
    }
  })

  /**
   * Αλλαγή κατάστασης αποστολής: pending → processing → shipped → delivered.
   * Στην αποστολή: μεταφορική (υποχρεωτική) και αριθμός αποστολής. Ο πελάτης
   * ενημερώνεται (email, ειδοποίηση) σε «Στάλθηκε» και «Παραδόθηκε».
   */
  app.patch('/orders/:id', async (req: any, reply) => {
    const { email } = req.user as any
    const b = (req.body ?? {}) as any
    const sh = await prisma.orderShipment.findUnique({ where: { id: String(req.params.id) } })
    if (!sh || sh.provider_email !== email) return reply.code(404).send({ message: 'Η αποστολή δεν βρέθηκε' })
    const order = await prisma.order.findUnique({ where: { id: sh.order_id }, select: { id: true, user_email: true, user_name: true, payment_status: true } })
    if (!order || order.payment_status === 'refunded') {
      return reply.code(409).send({ message: 'Η παραγγελία έχει ακυρωθεί/επιστραφεί' })
    }
    const ORDER = ['pending', 'processing', 'shipped', 'delivered']
    const next = String(b.status || '')
    if (!ORDER.includes(next) || next === 'pending') return reply.code(400).send({ message: 'Μη έγκυρη κατάσταση' })
    if (sh.status === 'cancelled') return reply.code(409).send({ message: 'Η αποστολή έχει ακυρωθεί' })
    const from = ORDER.indexOf(sh.status), to = ORDER.indexOf(next)
    // Μόνο προς τα εμπρός (ή ίδια κατάσταση για διόρθωση στοιχείων αποστολής).
    if (to < from) return reply.code(409).send({ message: 'Η κατάσταση δεν μπορεί να γυρίσει πίσω' })
    if (next === 'delivered' && !['shipped', 'delivered'].includes(sh.status)) {
      return reply.code(409).send({ message: 'Σημείωσε πρώτα ότι στάλθηκε' })
    }
    const data: any = { status: next }
    if (next === 'shipped') {
      const carrier = String(b.carrier || '').trim().slice(0, 40)
      if (!carrier) return reply.code(400).send({ message: 'Συμπλήρωσε τη μεταφορική εταιρεία', field: 'carrier' })
      data.carrier = carrier
      data.tracking_number = b.tracking_number ? String(b.tracking_number).trim().slice(0, 80) : null
      if (sh.status !== 'shipped') data.shipped_at = new Date()
    }
    if (next === 'delivered' && sh.status !== 'delivered') data.delivered_at = new Date()
    const updated = await prisma.orderShipment.update({ where: { id: sh.id }, data })
    await audit(req, { action: 'shipment_status', resource: 'order_shipment', resource_id: sh.id, subject_email: order.user_email, metadata: { from: sh.status, to: next } })

    // Ενημέρωση πελάτη μόνο στην πρώτη μετάβαση σε shipped/delivered.
    if ((next === 'shipped' || next === 'delivered') && sh.status !== next) {
      const seller = await prisma.merchantProfile.findUnique({ where: { provider_email: email }, select: { legal_name: true, trade_name: true } })
      const sellerName = seller?.trade_name || seller?.legal_name || ''
      const items = (Array.isArray(sh.items) ? sh.items : []) as any[]
      sendShipmentUpdateEmail(order.user_email, {
        customerName: order.user_name, orderId: order.id, sellerName, status: next,
        carrier: updated.carrier, trackingNumber: updated.tracking_number,
        items: items.map(i => ({ name: String(i.name), quantity: Number(i.quantity) || 1 })),
      }).catch(() => {})
      try {
        const lang = await langOfUser(order.user_email)
        const tail = next === 'shipped' && updated.carrier
          ? ` · ${updated.carrier}${updated.tracking_number ? ` ${updated.tracking_number}` : ''}` : ''
        const notification = await prisma.notification.create({
          data: {
            user_email: order.user_email,
            title: notifyTitle(next === 'shipped' ? 'order_shipped' : 'order_delivered', lang),
            message: `#${order.id.slice(0, 8)} · ${sellerName}${tail}`,
            type: next === 'shipped' ? 'order_shipped' : 'order_delivered',
            link: '/orders',
          },
        })
        broadcastToUser(order.user_email, { type: 'notification', notification })
        void sendPushToUser(order.user_email, { title: notification.title, body: notification.message, url: '/orders' })
      } catch (err: any) {
        console.error('[shipments] notify failed', err?.message)
      }
    }
    return { data: updated }
  })

  /**
   * «Μη διαθέσιμο»: ο έμπορος δεν μπορεί να στείλει την αποστολή (εξαντλημένο
   * απόθεμα κ.λπ.). Αυτόματη επιστροφή στον πελάτη του ποσού της αποστολής
   * (προϊόντα + μεταφορικά του εμπόρου) μέσω lib/shipmentRefund· η αποστολή
   * γίνεται «Ακυρώθηκε» και δεν μετρά στις αποδόσεις. Μόνο πριν σταλεί.
   * Τα προϊόντα της μένουν με απόθεμα 0, ώστε να μην ξαναπουληθούν.
   */
  app.post('/orders/:id/unavailable', async (req: any, reply) => {
    const { email } = req.user as any
    const reason = String((req.body as any)?.reason ?? '').trim().slice(0, 500)
    const sh = await prisma.orderShipment.findUnique({ where: { id: String(req.params.id) } })
    if (!sh || sh.provider_email !== email) return reply.code(404).send({ message: 'Η αποστολή δεν βρέθηκε' })
    if (!['pending', 'processing'].includes(sh.status)) {
      return reply.code(409).send({ message: sh.status === 'cancelled' ? 'Η αποστολή έχει ήδη ακυρωθεί' : 'Η αποστολή έχει ήδη σταλεί' })
    }
    const res = await refundShipment(req, { shipmentId: sh.id, reason: reason || 'Μη διαθέσιμο από τον έμπορο', origin: 'merchant_unavailable' })
    await audit(req, {
      action: 'shipment_unavailable', resource: 'order_shipment', resource_id: sh.id,
      outcome: res.ok ? 'success' : 'failure', error_message: res.ok ? null : res.message,
      metadata: { order_id: sh.order_id, reason, ...(res.ok ? { amount: res.amount, full: res.full } : { needs_admin: !!res.needs_admin }) },
    })
    if (!res.ok && !res.needs_admin) return reply.code(res.code).send({ message: res.message, in_progress: !!res.in_progress })
    // Η αποστολή δεν θα σταλεί: ακύρωση (αν δεν την ακύρωσε ήδη η επιστροφή).
    if (!res.ok) {
      await prisma.orderShipment.updateMany({ where: { id: sh.id, status: { in: ['pending', 'processing'] } }, data: { status: 'cancelled' } })
    }
    const items = (Array.isArray(sh.items) ? sh.items : []) as any[]
    const productIds = [...new Set(items.map(i => String(i?.product_id || '')).filter(Boolean))]
    if (productIds.length) {
      await prisma.product.updateMany({ where: { id: { in: productIds }, provider_email: email }, data: { stock: 0 } })
    }
    // Ενημέρωση πελάτη.
    try {
      const order = await prisma.order.findUnique({ where: { id: sh.order_id }, select: { id: true, user_email: true } })
      if (order) {
        const lang = await langOfUser(order.user_email)
        const names = items.map(i => String(i?.name ?? '')).filter(Boolean).join(', ')
        const money = res.ok ? ` · ${res.amount.toFixed(2)}€` : ''
        const notification = await prisma.notification.create({
          data: {
            user_email: order.user_email,
            title: notifyTitle('order_item_unavailable', lang),
            message: `#${order.id.slice(0, 8)} · ${names}${money}`.slice(0, 500),
            type: 'order_item_unavailable',
            link: '/orders',
          },
        })
        broadcastToUser(order.user_email, { type: 'notification', notification })
        void sendPushToUser(order.user_email, { title: notification.title, body: notification.message, url: '/orders' })
      }
    } catch (err: any) {
      console.error('[shipments] unavailable notify failed', err?.message)
    }
    return { data: { refunded: res.ok, amount: res.ok ? res.amount : null, needs_admin: !res.ok } }
  })

  // ─── Αποδόσεις ─────────────────────────────────────────────────────

  /**
   * Μηνιαία κατάσταση για τον λογιστή (lib/statements): ?month=YYYY-MM,
   * ?format=csv για αρχείο (Excel, ελληνικά, «;»), αλλιώς JSON.
   */
  app.get('/statement', async (req: any, reply) => {
    const { email } = req.user as any
    const q = (req.query ?? {}) as any
    const st = await monthlyStatement(email, String(q.month ?? ''))
    if (!st) return reply.code(400).send({ message: 'Μη έγκυρος μήνας (ΕΕΕΕ-ΜΜ)', field: 'month' })
    if (q.format === 'csv') {
      reply.header('Content-Type', 'text/csv; charset=utf-8')
      reply.header('Content-Disposition', `attachment; filename="globipet-statement-${st.month}.csv"`)
      reply.header('Cache-Control', 'no-store')
      return reply.send(statementCsv(st))
    }
    return { data: st }
  })

  /** Τι μου οφείλεται (σε αναμονή / προς απόδοση) και οι αποδόσεις που έγιναν. */
  app.get('/payouts', async (req: any) => {
    const { email } = req.user as any
    const [lines, history] = await Promise.all([
      ledger(email),
      prisma.payout.findMany({ where: { provider_email: email }, orderBy: { paid_at: 'desc' }, take: 50,
        select: { id: true, amount: true, item_count: true, reference: true, paid_at: true } }),
    ])
    return { data: { lines, totals: totals(lines), history, hold_days: PAYOUT_HOLD_DAYS } }
  })

  /** Η κατάσταση της δικής μου αίτησης. */
  app.get('/verification-request', async (req: any) => {
    const { email } = req.user as any
    const latest = await prisma.providerVerificationRequest.findFirst({
      where: { user_email: email },
      orderBy: { created_at: 'desc' },
      select: {
        id: true, status: true, review_notes: true,
        created_at: true, reviewed_at: true,
      },
    })
    return { data: latest }
  })

  // Update booking status.
  //
  // The previous version updated by id alone with whatever string arrived in
  // the body. Any provider could rewrite any other provider's bookings — and
  // set the status to arbitrary text that no other code path understood.
  app.patch('/bookings/:id', async (req: any, reply) => {
    const user = req.user as any
    const existing = await prisma.booking.findUnique({ where: { id: req.params.id } })
    if (!existing) return reply.code(404).send({ message: 'Η κράτηση δεν βρέθηκε' })

    if (existing.provider_email !== user.email && user.role !== 'admin') {
      return reply.code(403).send({ message: 'Η κράτηση δεν σου ανήκει' })
    }

    const status = (req.body as any)?.status
    const ALLOWED = ['confirmed', 'cancelled', 'completed', 'no_show']
    if (!ALLOWED.includes(status)) {
      return reply.code(400).send({ message: 'Μη έγκυρη κατάσταση', allowed: ALLOWED })
    }
    // Επιβεβαίωση, «ολοκληρώθηκε» και «δεν προσήλθε» μόνο για πληρωμένη
    // κράτηση. Πριν, ο πάροχος επιβεβαίωνε απλήρωτη κράτηση και ο πελάτης
    // πίστευε ότι το ραντεβού έχει κλειστεί (χωρίς να έχει πληρώσει τίποτα).
    if ((status === 'confirmed' || status === 'completed' || status === 'no_show') && existing.payment_status !== 'paid') {
      return reply.code(400).send({ message: 'Η κράτηση δεν έχει πληρωθεί' })
    }

    // Ακύρωση από τον πάροχο: πάντα πλήρης επιστροφή στον πελάτη.
    if (status === 'cancelled') {
      try {
        const r = await cancelBooking(req, existing.id, user.role === 'admin' ? 'admin' : 'provider')
        return { ...r.booking, refund: r.terms.refund }
      } catch (err: any) {
        if (err instanceof CancelError) return reply.code(err.code).send({ message: err.message })
        throw err
      }
    }
    // «Επιβεβαίωση» μόνο από αναμονή, «δεν προσήλθε» μόνο για επιβεβαιωμένη.
    if (status === 'confirmed' && existing.status !== 'pending') {
      return reply.code(400).send({ message: 'Μόνο κράτηση σε αναμονή επιβεβαιώνεται' })
    }
    if (status === 'no_show' && existing.status !== 'confirmed') {
      return reply.code(400).send({ message: 'Μόνο επιβεβαιωμένη κράτηση σημειώνεται ως «δεν προσήλθε»' })
    }

    return prisma.booking.update({
      where: { id: existing.id },
      data: { status },
    })
  })
}

export default providerRoutes

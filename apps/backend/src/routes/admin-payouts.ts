import type { FastifyPluginAsync } from 'fastify'
import prisma from '../lib/prisma.js'
import { ledger, totals, type LedgerLine } from '../lib/payouts.js'
import { merchantForOwner, maskIban, sellerStatus } from '../lib/merchant.js'
import { audit } from '../lib/audit.js'
import { dac7Report, dac7Csv } from '../lib/statements.js'

/**
 * Αποδόσεις σε εμπόρους/παρόχους (admin).
 *
 * Η GlobiPet εισπράττει όλες τις πληρωμές και αποδίδει σε κάθε έμπορο το
 * ποσό του (μετά την προμήθεια) με τραπεζική μεταφορά. Εδώ ο admin βλέπει
 * τι οφείλεται σε ποιον και καταχωρεί τη μεταφορά που έκανε· κάθε στοιχείο
 * αποδίδεται μία φορά (payout_items μοναδικό ανά πηγή).
 */
const r2 = (n: number) => Math.round(n * 100) / 100

const adminPayoutsRoutes: FastifyPluginAsync = async (app) => {
  app.addHook('preHandler', async (req, reply) => {
    try {
      await (app as any).authenticate(req, reply)
      if (reply.sent) return reply
      if ((req.user as any)?.role !== 'admin') return reply.code(403).send({ message: 'Απαγορευμένη πρόσβαση' })
    } catch {
      return reply.code(401).send({ message: 'Μη εξουσιοδοτημένος' })
    }
  })

  /**
   * DAC7: ετήσια δεδομένα πωλητών (lib/statements dac7Report) — ?year=ΕΕΕΕ,
   * ?format=csv για αρχείο. Περιέχει ΑΦΜ/IBAN: μόνο admin, με καταγραφή.
   */
  app.get('/dac7', async (req: any, reply) => {
    const q = (req.query ?? {}) as any
    const year = Number(q.year)
    if (!Number.isInteger(year) || year < 2023 || year > 2100) return reply.code(400).send({ message: 'Μη έγκυρο έτος', field: 'year' })
    const rep = await dac7Report(year)
    await audit(req, { action: 'dac7_export', resource: 'payout', metadata: { year, sellers: rep.sellers.length, format: q.format === 'csv' ? 'csv' : 'json' } })
    if (q.format === 'csv') {
      reply.header('Content-Type', 'text/csv; charset=utf-8')
      reply.header('Content-Disposition', `attachment; filename="globipet-dac7-${year}.csv"`)
      reply.header('Cache-Control', 'no-store')
      return reply.send(dac7Csv(rep))
    }
    return { data: rep }
  })

  /** Ανά έμπορο: τι οφείλεται τώρα, τι είναι σε αναμονή, τι θέλει έλεγχο + στοιχεία πληρωμής. */
  app.get('/', async () => {
    const lines = await ledger()
    const groups = new Map<string, LedgerLine[]>()
    for (const l of lines) groups.set(l.provider_email, [...(groups.get(l.provider_email) ?? []), l])
    const emails = [...groups.keys()]
    const [profiles, users] = await Promise.all([
      prisma.merchantProfile.findMany({ where: { provider_email: { in: emails } } }),
      prisma.user.findMany({ where: { email: { in: emails } }, select: { email: true, full_name: true } }),
    ])
    const prof = new Map(profiles.map(p => [p.provider_email, merchantForOwner(p)]))
    const names = new Map(users.map(u => [u.email, u.full_name]))
    const data = emails.map(email => {
      const p: any = prof.get(email)
      return {
        provider_email: email,
        name: p?.trade_name || p?.legal_name || names.get(email) || email,
        legal_name: p?.legal_name ?? null,
        vat_number: p?.vat_number ?? null,
        iban: p?.iban ?? null,
        iban_masked: p?.iban ? maskIban(p.iban) : null,
        account_holder: p?.account_holder ?? null,
        has_profile: !!p,
        totals: totals(groups.get(email)!),
        lines: groups.get(email)!,
      }
    }).sort((a, b) => b.totals.eligible - a.totals.eligible)
    return { data }
  })

  /** Ιστορικό αποδόσεων. */
  app.get('/history', async (req: any) => {
    const email = String((req.query as any)?.provider_email || '').trim()
    const rows = await prisma.payout.findMany({
      where: email ? { provider_email: email } : {},
      orderBy: { paid_at: 'desc' },
      take: 200,
      include: { items: { select: { source_type: true, source_id: true, amount: true } } },
    })
    return { data: rows }
  })

  /**
   * Καταχώριση απόδοσης: { provider_email, items: [{ source_type, source_id }], reference, paid_at?, notes? }.
   * Δέχεται μόνο στοιχεία που είναι αυτή τη στιγμή «eligible» για τον έμπορο —
   * τα ποσά διαβάζονται από τον server, όχι από το σώμα.
   */
  app.post('/', async (req: any, reply) => {
    const b = (req.body ?? {}) as any
    const provider_email = String(b.provider_email || '').trim()
    const reference = String(b.reference || '').trim().slice(0, 120)
    const wanted = Array.isArray(b.items) ? b.items : []
    if (!provider_email) return reply.code(400).send({ message: 'Λείπει ο έμπορος' })
    if (!reference) return reply.code(400).send({ message: 'Συμπλήρωσε τον αριθμό/αιτιολογία της τραπεζικής μεταφοράς', field: 'reference' })
    if (!wanted.length) return reply.code(400).send({ message: 'Επίλεξε τουλάχιστον ένα στοιχείο' })
    const st = await sellerStatus(provider_email)
    if (!st.has_profile) return reply.code(409).send({ message: 'Ο έμπορος δεν έχει συμπληρώσει στοιχεία (IBAN)' })

    const paidAt = b.paid_at ? new Date(b.paid_at) : new Date()
    if (Number.isNaN(paidAt.getTime()) || paidAt.getTime() > Date.now() + 86_400_000) {
      return reply.code(400).send({ message: 'Μη έγκυρη ημερομηνία πληρωμής', field: 'paid_at' })
    }

    const eligible = new Map((await ledger(provider_email))
      .filter(l => l.state === 'eligible')
      .map(l => [`${l.source_type}:${l.source_id}`, l]))
    const chosen: LedgerLine[] = []
    for (const w of wanted) {
      const l = eligible.get(`${w?.source_type}:${w?.source_id}`)
      if (!l) return reply.code(409).send({ message: 'Κάποιο στοιχείο δεν είναι πλέον προς απόδοση — ανανέωσε τη σελίδα' })
      if (!chosen.includes(l)) chosen.push(l)
    }
    const amount = r2(chosen.reduce((a, l) => a + l.amount, 0))
    const actor = (req.user as any).email

    try {
      const payout = await prisma.$transaction(async (tx) => {
        const p = await tx.payout.create({
          data: {
            provider_email, amount, item_count: chosen.length, reference,
            notes: b.notes ? String(b.notes).slice(0, 2000) : null,
            paid_at: paidAt, created_by: actor,
          },
        })
        // Μοναδικό (source_type, source_id): αν κάποιο αποδόθηκε ταυτόχρονα, όλη η συναλλαγή ακυρώνεται.
        await tx.payoutItem.createMany({
          data: chosen.map(l => ({ payout_id: p.id, source_type: l.source_type, source_id: l.source_id, amount: l.amount })),
        })
        return p
      })
      await audit(req, {
        action: 'payout_create', resource: 'payout', resource_id: payout.id, subject_email: provider_email,
        metadata: { amount, items: chosen.length, reference },
      })
      return reply.code(201).send({ data: payout })
    } catch (err: any) {
      if (err?.code === 'P2002') return reply.code(409).send({ message: 'Κάποιο στοιχείο έχει ήδη αποδοθεί — ανανέωσε τη σελίδα' })
      throw err
    }
  })
}

export default adminPayoutsRoutes

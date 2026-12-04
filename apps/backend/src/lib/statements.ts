import prisma from './prisma.js'
import { decryptField } from './crypto.js'

/**
 * ΚΑΤΑΣΤΑΣΕΙΣ ΕΜΠΟΡΩΝ / ΠΑΡΟΧΩΝ ΚΑΙ ΑΡΧΕΙΟ DAC7
 *
 *   monthlyStatement — μηνιαία κατάσταση για τον λογιστή του εμπόρου:
 *     κάθε πώληση (αποστολή προϊόντων), κράτηση και τηλεϊατρική του μήνα με
 *     ακαθάριστο ποσό, επιστροφές, προμήθεια GlobiPet και καθαρό, συν τις
 *     αποδόσεις (τραπεζικές μεταφορές) του μήνα.
 *
 *   dac7Report — ετήσια στοιχεία ανά πωλητή για τη δήλωση DAC7
 *     (Οδηγία 2021/514/ΕΕ, ν. 5047/2023): ταυτότητα (επωνυμία, ΑΦΜ, έδρα,
 *     IBAN), ανά τρίμηνο αντάλλαγμα (μετά τις επιστροφές), προμήθειες και
 *     πλήθος δραστηριοτήτων. Εξαιρούνται πωλητές αγαθών με < 30 πωλήσεις
 *     ΚΑΙ ≤ 2.000 € στο έτος. Το αρχείο είναι τα ΔΕΔΟΜΕΝΑ της δήλωσης· η
 *     υποβολή στην ΑΑΔΕ γίνεται στο δικό της σχήμα (XML DPI) από τον λογιστή.
 *
 * ΠΟΣΑ ΑΝΑ ΓΡΑΜΜΗ
 *   gross     = ό,τι πλήρωσε ο πελάτης γι' αυτό (αποστολή: προϊόντα + μεταφορικά)
 *   commission/net = προμήθεια GlobiPet / αμοιβή εμπόρου ΜΕΤΑ τις επιστροφές
 *   refunded  = gross − (net + commission)  — οι επιστροφές μειώνουν και τα δύο
 *   Ημερομηνία: δημιουργία της αποστολής (= πληρωμή) / ημέρα ραντεβού.
 */

const r2 = (n: number) => Math.round(n * 100) / 100

export interface StatementLine {
  date: string
  type: 'sale' | 'booking' | 'telehealth'
  reference: string
  description: string
  gross: number
  refunded: number
  commission: number
  net: number
  provider_email: string
}

/** Ημερομηνία YYYY-MM-DD από Date ή από κείμενο «2026-11-20…». */
const ymd = (d: Date | string) => (typeof d === 'string' ? d.slice(0, 10) : d.toISOString().slice(0, 10))

/** Όλες οι γραμμές [from, to) — για έναν έμπορο ή για όλους. */
export async function activity(from: Date, to: Date, providerEmail?: string): Promise<StatementLine[]> {
  const byProvider = providerEmail ? { provider_email: providerEmail } : {}
  const fromYmd = ymd(from), toYmd = ymd(to)
  const [shipments, bookings, sessions] = await Promise.all([
    prisma.orderShipment.findMany({ where: { ...byProvider, created_at: { gte: from, lt: to } } }),
    prisma.booking.findMany({
      where: { ...byProvider, booking_date: { gte: fromYmd, lt: toYmd }, payment_status: { in: ['paid', 'partially_refunded', 'refunded'] } },
      select: { id: true, provider_email: true, total_price: true, provider_payout_amount: true, platform_fee_amount: true, booking_date: true, status: true, service: { select: { title: true } } },
    }),
    prisma.telehealthConsultation.findMany({
      where: { ...byProvider, scheduled_date: { gte: fromYmd, lt: toYmd }, payment_status: { in: ['paid', 'partially_refunded', 'refunded'] } },
      select: { id: true, provider_email: true, price: true, provider_payout_amount: true, platform_fee_amount: true, scheduled_date: true },
    }),
  ])
  const orders = shipments.length
    ? await prisma.order.findMany({ where: { id: { in: [...new Set(shipments.map(s => s.order_id))] } }, select: { id: true, payment_status: true } })
    : []
  const paid = new Map(orders.map(o => [o.id, o.payment_status]))

  const out: StatementLine[] = []
  for (const s of shipments) {
    if (!['paid', 'partially_refunded', 'refunded'].includes(paid.get(s.order_id) ?? '')) continue
    const gross = r2(Number(s.subtotal || 0) + Number(s.shipping_cost || 0))
    const net = r2(Number(s.provider_payout || 0)), commission = r2(Number(s.platform_fee || 0))
    const items = (Array.isArray(s.items) ? s.items : []) as any[]
    out.push({
      date: ymd(s.created_at), type: 'sale', reference: `#${s.order_id.slice(0, 8)}`,
      description: items.map(i => `${i?.name ?? ''} x${i?.quantity ?? 1}`).join('; ').slice(0, 300),
      gross, net, commission, refunded: Math.max(0, r2(gross - net - commission)), provider_email: s.provider_email,
    })
  }
  for (const b of bookings) {
    const gross = r2(Number(b.total_price || 0))
    const net = r2(Number(b.provider_payout_amount || 0)), commission = r2(Number(b.platform_fee_amount || 0))
    out.push({
      date: ymd(b.booking_date), type: 'booking', reference: b.id.slice(0, 8), description: b.service?.title ?? '',
      gross, net, commission, refunded: Math.max(0, r2(gross - net - commission)), provider_email: b.provider_email,
    })
  }
  for (const c of sessions) {
    const gross = r2(Number(c.price || 0))
    const net = r2(Number(c.provider_payout_amount || 0)), commission = r2(Number(c.platform_fee_amount || 0))
    out.push({
      date: ymd(c.scheduled_date), type: 'telehealth', reference: c.id.slice(0, 8), description: 'Τηλεϊατρική',
      gross, net, commission, refunded: Math.max(0, r2(gross - net - commission)), provider_email: c.provider_email,
    })
  }
  return out.sort((a, b) => a.date.localeCompare(b.date))
}

export function sumLines(lines: StatementLine[]) {
  const t = { gross: 0, refunded: 0, commission: 0, net: 0, count: lines.length }
  for (const l of lines) { t.gross += l.gross; t.refunded += l.refunded; t.commission += l.commission; t.net += l.net }
  return { gross: r2(t.gross), refunded: r2(t.refunded), commission: r2(t.commission), net: r2(t.net), count: t.count }
}

/** «2026-11» → [1 Νοε, 1 Δεκ) σε UTC· null αν δεν είναι έγκυρος μήνας. */
export function monthRange(month: string): { from: Date; to: Date } | null {
  const m = /^(\d{4})-(\d{2})$/.exec(String(month || ''))
  if (!m) return null
  const y = +m[1], mo = +m[2]
  if (mo < 1 || mo > 12 || y < 2020 || y > 2100) return null
  return { from: new Date(Date.UTC(y, mo - 1, 1)), to: new Date(Date.UTC(y, mo, 1)) }
}

export async function monthlyStatement(providerEmail: string, month: string) {
  const range = monthRange(month)
  if (!range) return null
  const [lines, payouts, profile] = await Promise.all([
    activity(range.from, range.to, providerEmail),
    prisma.payout.findMany({
      where: { provider_email: providerEmail, paid_at: { gte: range.from, lt: range.to } },
      orderBy: { paid_at: 'asc' }, select: { id: true, amount: true, item_count: true, reference: true, paid_at: true },
    }),
    prisma.merchantProfile.findUnique({ where: { provider_email: providerEmail }, select: { legal_name: true, trade_name: true, vat_number: true } }),
  ])
  return {
    month,
    seller: profile ? { legal_name: profile.legal_name, trade_name: profile.trade_name, vat_number: decryptField(profile.vat_number) } : null,
    lines: lines.map(({ provider_email, ...l }) => l),
    totals: sumLines(lines),
    payouts,
    payouts_total: r2(payouts.reduce((a, p) => a + Number(p.amount || 0), 0)),
  }
}

/** CSV (διαχωριστικό «;», UTF-8 με BOM — ανοίγει σωστά στο Excel με ελληνικά). */
export function toCsv(rows: (string | number | null | undefined)[][]): string {
  const cell = (v: any) => {
    if (v == null) return ''
    const s = typeof v === 'number' ? v.toFixed(2).replace('.', ',') : String(v)
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return '﻿' + rows.map(r => r.map(cell).join(';')).join('\r\n') + '\r\n'
}

const TYPE_EL: Record<string, string> = { sale: 'Πώληση προϊόντων', booking: 'Κράτηση υπηρεσίας', telehealth: 'Τηλεϊατρική' }

export function statementCsv(st: NonNullable<Awaited<ReturnType<typeof monthlyStatement>>>): string {
  const rows: (string | number | null)[][] = [
    ['Μηνιαία κατάσταση GlobiPet', st.month],
    ['Πωλητής', st.seller?.legal_name ?? '', 'ΑΦΜ', st.seller?.vat_number ?? ''],
    [],
    ['Ημερομηνία', 'Είδος', 'Αναφορά', 'Περιγραφή', 'Ακαθάριστο (€)', 'Επιστροφές (€)', 'Προμήθεια GlobiPet (€)', 'Καθαρό σε εσάς (€)'],
    ...st.lines.map(l => [l.date, TYPE_EL[l.type] ?? l.type, l.reference, l.description, l.gross, l.refunded, l.commission, l.net]),
    ['', '', '', 'ΣΥΝΟΛΑ', st.totals.gross, st.totals.refunded, st.totals.commission, st.totals.net],
    [],
    ['Αποδόσεις (τραπεζικές μεταφορές) του μήνα'],
    ['Ημερομηνία', 'Αιτιολογία', 'Στοιχεία', 'Ποσό (€)'],
    ...st.payouts.map(p => [ymd(p.paid_at), p.reference, p.item_count, Number(p.amount)]),
    ['', '', 'ΣΥΝΟΛΟ', st.payouts_total],
  ]
  return toCsv(rows)
}

// ─── DAC7 ────────────────────────────────────────────────────────────

export const DAC7_GOODS_MIN_SALES = 30
export const DAC7_GOODS_MIN_AMOUNT = 2000

export async function dac7Report(year: number) {
  const from = new Date(Date.UTC(year, 0, 1)), to = new Date(Date.UTC(year + 1, 0, 1))
  const lines = await activity(from, to)
  const by = new Map<string, StatementLine[]>()
  for (const l of lines) by.set(l.provider_email, [...(by.get(l.provider_email) ?? []), l])
  const emails = [...by.keys()]
  const [profiles, users] = await Promise.all([
    prisma.merchantProfile.findMany({ where: { provider_email: { in: emails } } }),
    prisma.user.findMany({ where: { email: { in: emails } }, select: { email: true, full_name: true } }),
  ])
  const prof = new Map(profiles.map(p => [p.provider_email, p]))
  const names = new Map(users.map(u => [u.email, u.full_name]))

  const sellers = emails.map(email => {
    const ls = by.get(email)!
    const q = [0, 1, 2, 3].map(i => ({ consideration: 0, fees: 0, activities: 0 }))
    let goodsSales = 0, goodsAmount = 0, servicesAmount = 0
    for (const l of ls) {
      const qi = Math.min(3, Math.floor((Number(l.date.slice(5, 7)) - 1) / 3))
      const consideration = r2(l.gross - l.refunded)
      if (consideration <= 0) continue
      q[qi].consideration = r2(q[qi].consideration + consideration)
      q[qi].fees = r2(q[qi].fees + l.commission)
      q[qi].activities++
      if (l.type === 'sale') { goodsSales++; goodsAmount += consideration } else servicesAmount += consideration
    }
    const p = prof.get(email)
    // Εξαίρεση de minimis: μόνο για πωλήσεις αγαθών (όχι για υπηρεσίες).
    const reportable = servicesAmount > 0 || goodsSales >= DAC7_GOODS_MIN_SALES || goodsAmount > DAC7_GOODS_MIN_AMOUNT
    return {
      provider_email: email,
      reportable,
      entity_type: p?.entity_type ?? null,
      legal_name: p?.legal_name ?? names.get(email) ?? '',
      trade_name: p?.trade_name ?? null,
      vat_number: p ? decryptField(p.vat_number) : null,
      tax_office: p?.tax_office ?? null,
      gemi_number: p?.gemi_number ?? null,
      address: p ? { street: p.address_street, city: p.address_city, postal: p.address_postal, country: p.address_country } : null,
      iban: p ? decryptField(p.iban) : null,
      account_holder: p?.account_holder ?? null,
      quarters: q,
      total: {
        consideration: r2(q.reduce((a, x) => a + x.consideration, 0)),
        fees: r2(q.reduce((a, x) => a + x.fees, 0)),
        activities: q.reduce((a, x) => a + x.activities, 0),
      },
      missing_profile: !p,
    }
  }).sort((a, b) => a.legal_name.localeCompare(b.legal_name))
  return { year, sellers }
}

export function dac7Csv(rep: Awaited<ReturnType<typeof dac7Report>>): string {
  const head = [
    'Υπόχρεος', 'Νομική μορφή', 'Επωνυμία', 'Διακριτικός τίτλος', 'ΑΦΜ', 'ΔΟΥ', 'ΓΕΜΗ',
    'Οδός', 'Πόλη', 'Τ.Κ.', 'Χώρα', 'IBAN', 'Δικαιούχος', 'Email λογαριασμού',
    ...[1, 2, 3, 4].flatMap(i => [`Τ${i} αντάλλαγμα (€)`, `Τ${i} προμήθειες (€)`, `Τ${i} δραστηριότητες`]),
    'Σύνολο αντάλλαγμα (€)', 'Σύνολο προμήθειες (€)', 'Σύνολο δραστηριότητες', 'Λείπουν στοιχεία εμπόρου',
  ]
  const rows = rep.sellers.map(s => [
    s.reportable ? 'ΝΑΙ' : 'ΟΧΙ (de minimis)', s.entity_type, s.legal_name, s.trade_name, s.vat_number, s.tax_office, s.gemi_number,
    s.address?.street, s.address?.city, s.address?.postal, s.address?.country, s.iban, s.account_holder, s.provider_email,
    ...s.quarters.flatMap(q => [q.consideration, q.fees, String(q.activities)]),
    s.total.consideration, s.total.fees, String(s.total.activities), s.missing_profile ? 'ΝΑΙ' : '',
  ])
  return toCsv([[`DAC7 — δεδομένα πωλητών GlobiPet για το ${rep.year}`], [], head, ...rows])
}

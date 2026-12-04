import prisma from './prisma.js'
import { encryptField, decryptField } from './crypto.js'

/**
 * Έμποροι (πωλητές) του marketplace.
 *
 * Η GlobiPet δεν πουλά δικά της προϊόντα: κάθε προϊόν ανήκει σε έμπορο,
 * η GlobiPet εισπράττει την πληρωμή, κρατά προμήθεια και αποδίδει το
 * υπόλοιπο στον έμπορο. Ένας έμπορος πουλά μόνο όταν:
 *   - ο λογαριασμός του είναι πάροχος (service_provider/both) και επαληθευμένος,
 *   - έχει συμπληρωμένα στοιχεία εμπόρου (ταυτότητα πωλητή, IBAN), και
 *   - έχει αποδεχτεί την τρέχουσα σύμβαση εμπόρου.
 * Αλλιώς τα προϊόντα του δεν εμφανίζονται και δεν αγοράζονται.
 */

/** Έκδοση της σύμβασης εμπόρου· αλλαγή → οι έμποροι την αποδέχονται ξανά. */
export const MERCHANT_AGREEMENT_VERSION = '2026-12'

/** Ημέρες μετά την παράδοση πριν αποδοθεί το ποσό (περίοδος υπαναχώρησης). */
export const PAYOUT_HOLD_DAYS = 14
/** Αν ο έμπορος δεν σημειώσει «Παραδόθηκε», θεωρείται παραδομένο τόσες ημέρες μετά την αποστολή. */
export const ASSUME_DELIVERED_DAYS = 7

export const SELLER_ROLES = ['service_provider', 'both']

/* ─── Έλεγχοι ─────────────────────────────────────────────────────── */

/** Ελληνικό ΑΦΜ: 9 ψηφία με ψηφίο ελέγχου. */
export function isValidGreekVat(v: string): boolean {
  const s = String(v || '').replace(/\s+/g, '').replace(/^EL/i, '')
  if (!/^\d{9}$/.test(s) || s === '000000000') return false
  let sum = 0
  for (let i = 0; i < 8; i++) sum += Number(s[i]) * 2 ** (8 - i)
  return (sum % 11) % 10 === Number(s[8])
}

/** IBAN: μορφή και mod-97 (ISO 13616). Ελληνικό = 27 χαρακτήρες. */
export function normalizeIban(v: string): string {
  return String(v || '').replace(/\s+/g, '').toUpperCase()
}
export function isValidIban(v: string): boolean {
  const s = normalizeIban(v)
  if (!/^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/.test(s)) return false
  if (s.startsWith('GR') && s.length !== 27) return false
  const re = s.slice(4) + s.slice(0, 4)
  let rem = 0
  for (const ch of re) {
    const code = ch >= 'A' && ch <= 'Z' ? String(ch.charCodeAt(0) - 55) : ch
    for (const d of code) rem = (rem * 10 + Number(d)) % 97
  }
  return rem === 1
}

export function maskIban(iban: string | null | undefined): string {
  const s = normalizeIban(iban || '')
  return s.length > 8 ? `${s.slice(0, 4)} •••• •••• ${s.slice(-4)}` : s
}

/* ─── Ανάγνωση / αποθήκευση ───────────────────────────────────────── */

export type MerchantInput = {
  entity_type?: string
  legal_name?: string
  trade_name?: string | null
  vat_number?: string
  tax_office?: string | null
  gemi_number?: string | null
  legal_rep_name?: string | null
  address_street?: string
  address_city?: string
  address_postal?: string
  address_country?: string
  support_email?: string
  support_phone?: string | null
  iban?: string
  account_holder?: string
  accept_agreement?: boolean
}

const str = (v: unknown, max: number) => (v == null ? '' : String(v).trim().slice(0, max))
const opt = (v: unknown, max: number) => { const s = str(v, max); return s || null }

/**
 * Έλεγχος + κανονικοποίηση. Επιστρέφει { data } για τη βάση (με ΑΦΜ/IBAN
 * κρυπτογραφημένα) ή { error } με το πρώτο πρόβλημα (ελληνικά).
 */
export function validateMerchantInput(b: MerchantInput): { data?: any; error?: string; field?: string } {
  const entity_type = b.entity_type === 'individual' ? 'individual' : 'company'
  const legal_name = str(b.legal_name, 200)
  if (legal_name.length < 2) return { error: 'Συμπλήρωσε την επωνυμία (ή ονοματεπώνυμο)', field: 'legal_name' }
  const country = (str(b.address_country, 2) || 'GR').toUpperCase()
  if (!/^[A-Z]{2}$/.test(country)) return { error: 'Μη έγκυρη χώρα', field: 'address_country' }
  const vat = str(b.vat_number, 20).replace(/\s+/g, '').replace(/^EL/i, '')
  if (country === 'GR' ? !isValidGreekVat(vat) : vat.length < 5) return { error: 'Μη έγκυρο ΑΦΜ', field: 'vat_number' }
  const street = str(b.address_street, 200)
  const city = str(b.address_city, 100)
  const postal = str(b.address_postal, 20)
  if (!street) return { error: 'Συμπλήρωσε τη διεύθυνση έδρας', field: 'address_street' }
  if (!city) return { error: 'Συμπλήρωσε την πόλη', field: 'address_city' }
  if (country === 'GR' ? !/^\d{3}\s?\d{2}$/.test(postal) : !postal) return { error: 'Μη έγκυρος ταχυδρομικός κώδικας', field: 'address_postal' }
  const support_email = str(b.support_email, 255).toLowerCase()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(support_email)) return { error: 'Μη έγκυρο email εξυπηρέτησης πελατών', field: 'support_email' }
  const iban = normalizeIban(str(b.iban, 40))
  if (!isValidIban(iban)) return { error: 'Μη έγκυρο IBAN', field: 'iban' }
  const account_holder = str(b.account_holder, 200)
  if (account_holder.length < 2) return { error: 'Συμπλήρωσε τον δικαιούχο του λογαριασμού', field: 'account_holder' }
  const gemi = opt(b.gemi_number, 30)
  if (entity_type === 'company' && country === 'GR' && !gemi) return { error: 'Συμπλήρωσε τον αριθμό ΓΕΜΗ', field: 'gemi_number' }
  if (gemi && !/^\d{6,15}$/.test(gemi.replace(/\s+/g, ''))) return { error: 'Μη έγκυρος αριθμός ΓΕΜΗ', field: 'gemi_number' }
  const legal_rep_name = opt(b.legal_rep_name, 200)
  if (entity_type === 'company' && !legal_rep_name) return { error: 'Συμπλήρωσε τον νόμιμο εκπρόσωπο', field: 'legal_rep_name' }

  return {
    data: {
      entity_type,
      legal_name,
      trade_name: opt(b.trade_name, 200),
      vat_number: encryptField(vat) as string,
      tax_office: opt(b.tax_office, 100),
      gemi_number: gemi ? gemi.replace(/\s+/g, '') : null,
      legal_rep_name,
      address_street: street,
      address_city: city,
      address_postal: postal,
      address_country: country,
      support_email,
      support_phone: opt(b.support_phone, 40),
      iban: encryptField(iban) as string,
      account_holder,
    },
  }
}

/** Το προφίλ για τον ίδιο τον έμπορο / τον admin (ΑΦΜ και IBAN αποκρυπτογραφημένα). */
export function merchantForOwner(p: any) {
  if (!p) return null
  return {
    ...p,
    vat_number: decryptField(p.vat_number),
    iban: decryptField(p.iban),
    agreement_current: p.agreement_version === MERCHANT_AGREEMENT_VERSION && !!p.agreement_accepted_at,
  }
}

/* ─── Ποιος μπορεί να πουλά ───────────────────────────────────────── */

export type SellerStatus = {
  is_provider: boolean
  is_verified: boolean
  has_profile: boolean
  agreement_current: boolean
  can_sell: boolean
}

export async function sellerStatus(email: string): Promise<SellerStatus> {
  const [u, p] = await Promise.all([
    prisma.user.findUnique({ where: { email }, select: { role: true, is_verified: true } }),
    prisma.merchantProfile.findUnique({ where: { provider_email: email }, select: { agreement_version: true, agreement_accepted_at: true } }),
  ])
  const is_provider = !!u && SELLER_ROLES.includes(u.role)
  const is_verified = !!u?.is_verified
  const has_profile = !!p
  const agreement_current = !!p?.agreement_accepted_at && p.agreement_version === MERCHANT_AGREEMENT_VERSION
  return { is_provider, is_verified, has_profile, agreement_current, can_sell: is_provider && is_verified && has_profile && agreement_current }
}

let sellersCache: { emails: Set<string>; expires: number } | null = null

/** Τα email όσων μπορούν να πουλούν (cache 60''). */
export async function activeSellerEmails(): Promise<Set<string>> {
  if (sellersCache && sellersCache.expires > Date.now()) return sellersCache.emails
  const rows = await prisma.$queryRaw<{ email: string }[]>`
    SELECT u.email
      FROM users u
      JOIN merchant_profiles m ON m.provider_email = u.email
     WHERE u.role IN ('service_provider', 'both')
       AND u.is_verified = true
       AND m.agreement_accepted_at IS NOT NULL
       AND m.agreement_version = ${MERCHANT_AGREEMENT_VERSION}`
  const emails = new Set(rows.map(r => r.email))
  sellersCache = { emails, expires: Date.now() + 60_000 }
  return emails
}

/** Μετά από αλλαγή στοιχείων/επαλήθευσης — να ισχύσει αμέσως. */
export function invalidateSellersCache() { sellersCache = null }

/**
 * Τα στοιχεία του πωλητή που βλέπει ο καταναλωτής (υποχρέωση marketplace:
 * ταυτότητα και στοιχεία επικοινωνίας του εμπόρου). Χωρίς IBAN.
 */
export async function publicSellerInfo(email: string | null | undefined) {
  if (!email) return null
  const p = await prisma.merchantProfile.findUnique({ where: { provider_email: email } })
  if (!p) return null
  return {
    name: p.trade_name || p.legal_name,
    legal_name: p.legal_name,
    vat_number: decryptField(p.vat_number),
    gemi_number: p.gemi_number,
    address: `${p.address_street}, ${p.address_postal} ${p.address_city}`,
    country: p.address_country,
    email: p.support_email,
    phone: p.support_phone,
  }
}

/** Μόνο τα ονόματα (για λίστες, καλάθι, αποστολές). */
export async function sellerNames(emails: string[]): Promise<Map<string, string>> {
  const uniq = [...new Set(emails.filter(Boolean))]
  if (!uniq.length) return new Map()
  const rows = await prisma.merchantProfile.findMany({
    where: { provider_email: { in: uniq } },
    select: { provider_email: true, legal_name: true, trade_name: true },
  })
  return new Map(rows.map(r => [r.provider_email, r.trade_name || r.legal_name]))
}

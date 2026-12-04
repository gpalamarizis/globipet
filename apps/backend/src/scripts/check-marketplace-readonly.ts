/**
 * ΜΟΝΟ ΑΝΑΓΝΩΣΗ — έλεγχος βάσης για το μοντέλο marketplace.
 *
 * Τρέχει μέσα σε συναλλαγή READ ONLY: η PostgreSQL απορρίπτει κάθε αλλαγή.
 * Παίρνει τη σύνδεση του backend (DATABASE_URL_READONLY, αλλιώς DATABASE_URL)
 * και αλλάζει μόνο τον εσωτερικό host του Railway (*.railway.internal) στο
 * δημόσιο endpoint της βάσης, ώστε να τρέχει από τον υπολογιστή.
 *
 *   cd ~/projects/gp/apps/backend
 *   railway run npx tsx src/scripts/check-marketplace-readonly.ts
 */
import { PrismaClient } from '@prisma/client'

const PUBLIC_ENDPOINT = process.env.DB_PUBLIC_ENDPOINT || 'gondola.proxy.rlwy.net:23160'

export function toPublicUrl(raw: string): string {
  const u = new URL(raw)
  if (u.hostname.endsWith('.railway.internal')) {
    const [host, port] = PUBLIC_ENDPOINT.split(':')
    u.hostname = host
    u.port = port
  }
  return u.toString()
}

const raw = process.env.DATABASE_URL_READONLY?.trim() || process.env.DATABASE_URL?.trim()
if (!raw) {
  console.error('Λείπει το DATABASE_URL — τρέξε το με «railway run» μέσα στο apps/backend.')
  process.exit(1)
}
const url = toPublicUrl(raw)
console.log(`Σύνδεση: ${process.env.DATABASE_URL_READONLY?.trim() ? 'ρόλος μόνο ανάγνωσης' : 'κύρια σύνδεση (σε συναλλαγή READ ONLY)'} @ ${new URL(url).host}\n`)
const prisma = new PrismaClient({ datasourceUrl: url })

const n = (v: unknown) => Number(v ?? 0)

async function main() {
  await prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY')

    const [tot] = await tx.$queryRawUnsafe<any[]>(`SELECT count(*) AS c FROM products`)
    console.log(`Προϊόντα συνολικά: ${n(tot.c)}\n`)

    const owners = await tx.$queryRawUnsafe<any[]>(`
      SELECT coalesce(p.provider_email, '(χωρίς έμπορο)') AS owner,
             coalesce(u.role, CASE WHEN p.provider_email IS NULL THEN '-' ELSE '(δεν υπάρχει χρήστης)' END) AS role,
             coalesce(u.is_verified, false) AS verified,
             count(*) AS products,
             sum(CASE WHEN p.is_subscribable THEN 1 ELSE 0 END) AS subscribable
      FROM products p
      LEFT JOIN users u ON u.email = p.provider_email
      GROUP BY 1, 2, 3
      ORDER BY 4 DESC`)
    console.log('Προϊόντα ανά πωλητή:')
    for (const r of owners) {
      console.log(`  ${String(r.products).padStart(5)}  ${r.owner}  [ρόλος: ${r.role}, επαληθευμένος: ${r.verified ? 'ναι' : 'όχι'}, συνδρομή: ${n(r.subscribable)}]`)
    }

    const [plat] = await tx.$queryRawUnsafe<any[]>(`
      SELECT count(*) AS c FROM products p
      LEFT JOIN users u ON u.email = p.provider_email
      WHERE p.provider_email IS NULL OR u.role = 'admin' OR u.email IS NULL`)
    console.log(`\n=> Προϊόντα που φαίνονται ως πωλήσεις της GlobiPet (χωρίς έμπορο / admin / άγνωστος): ${n(plat.c)}`)

    const [ord] = await tx.$queryRawUnsafe<any[]>(`
      SELECT count(*) AS c,
             sum(CASE WHEN payment_status = 'paid' THEN 1 ELSE 0 END) AS paid,
             sum(CASE WHEN payment_status = 'paid' AND platform_fee_amount IS NULL THEN 1 ELSE 0 END) AS paid_no_fee
      FROM orders`)
    console.log(`\nΠαραγγελίες: ${n(ord.c)} (πληρωμένες: ${n(ord.paid)}, πληρωμένες χωρίς προμήθεια: ${n(ord.paid_no_fee)})`)

    const [subs] = await tx.$queryRawUnsafe<any[]>(`
      SELECT count(*) AS c, sum(CASE WHEN status = 'active' THEN 1 ELSE 0 END) AS active FROM product_subscriptions`)
    console.log(`Συνδρομές τροφής: ${n(subs.c)} (ενεργές: ${n(subs.active)})`)

    const [prov] = await tx.$queryRawUnsafe<any[]>(`
      SELECT count(*) AS c, sum(CASE WHEN is_verified THEN 1 ELSE 0 END) AS verified
      FROM users WHERE role IN ('service_provider', 'both')`)
    console.log(`Πάροχοι: ${n(prov.c)} (επαληθευμένοι: ${n(prov.verified)})`)
  })
}

main()
  .catch(e => { console.error('Σφάλμα:', e?.message || e); process.exitCode = 1 })
  .finally(() => prisma.$disconnect())

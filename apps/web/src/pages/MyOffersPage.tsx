import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Tag, Sparkles, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { fmtDateShort } from '@/lib/dates'

/** Σύνδεσμος της προσφοράς (ίδια λογική με το κινητό, app/my-offers.tsx). */
export function offerHref(link: any): string | null {
  if (!link) return null
  if (link.type === 'product' && link.id) return `/marketplace/${encodeURIComponent(link.id)}`
  if (link.type === 'service' && link.id) return `/services/${encodeURIComponent(link.id)}`
  if (link.type === 'marketplace') return '/marketplace'
  return null
}

/**
 * «Οι προσφορές μου» (GET /campaigns/for-me): πρώτα οι στοχευμένες προσφορές
 * που έστειλε ένας πάροχος ειδικά στον πελάτη (campaign_audience), μετά οι
 * γενικές. Η έκπτωση εφαρμόζεται μόνη της (lib/campaignDiscount).
 */
export default function MyOffersPage() {
  const { t, i18n } = useTranslation()
  const { data: offers = [], isLoading } = useQuery<any[]>({
    queryKey: ['my-offers'],
    queryFn: () => api.get('/campaigns/for-me').then(r => r.data?.data ?? []),
  })
  // 5 → «5», 2.5 → «2.50»: χωρίς άσκοπα δεκαδικά στο σήμα της έκπτωσης.
  const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2))
  const value = (o: any) => o.discount_type === 'percent'
    ? t('care.offers.percent', { value: num(Number(o.discount_value)) })
    : t('care.offers.amount', { value: num(Number(o.discount_value)) })

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-6">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-orange-100 dark:bg-orange-900/30 flex items-center justify-center shrink-0">
            <Tag size={20} className="text-orange-600" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">{t('care.offers.title')}</h1>
            <p className="text-sm text-gray-500">{t('care.offers.intro')}</p>
          </div>
        </div>

        {isLoading && <div className="text-center py-16 text-gray-400">{t('common.loading')}</div>}
        {!isLoading && offers.length === 0 && <div className="card p-8 text-center text-gray-500">{t('care.offers.empty')}</div>}

        <div className="grid gap-3 sm:grid-cols-2">
          {offers.map((o: any) => {
            const href = offerHref(o.link)
            const body = (
              <div className="card p-4 h-full flex gap-4 hover:shadow-md transition-shadow">
                <div className="w-20 h-16 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center shrink-0 px-1">
                  <span className="text-base font-bold text-orange-600 tabular-nums whitespace-nowrap">{value(o)}</span>
                </div>
                <div className="flex-1 min-w-0">
                  {o.personal && (
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 bg-rose-50 dark:bg-rose-900/20 px-2 py-0.5 rounded-full mb-1">
                      <Sparkles size={11} />{t('care.offers.personal')}
                    </span>
                  )}
                  <p className="font-semibold text-gray-900 dark:text-white">{o.title}</p>
                  {o.provider_name && <p className="text-xs text-gray-500 truncate">{t('care.offers.from', { name: o.provider_name })}</p>}
                  {o.description && <p className="text-sm text-gray-600 dark:text-gray-300 mt-1 line-clamp-2">{o.description}</p>}
                  <p className="text-xs text-gray-400 mt-1">
                    {[o.min_order ? t('care.offers.minOrder', { amount: Number(o.min_order).toFixed(2) }) : null,
                      t('care.offers.until', { date: fmtDateShort(String(o.ends_at), i18n.language) })].filter(Boolean).join(' · ')}
                  </p>
                  {href && <p className="text-sm font-medium text-brand-700 dark:text-brand-300 mt-2 inline-flex items-center gap-1">{t('care.offers.open')}<ChevronRight size={14} /></p>}
                </div>
              </div>
            )
            return href ? <Link key={o.id} to={href}>{body}</Link> : <div key={o.id}>{body}</div>
          })}
        </div>
      </div>
    </div>
  )
}

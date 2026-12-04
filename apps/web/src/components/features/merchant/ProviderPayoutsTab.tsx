import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Wallet, Clock, AlertCircle, CheckCircle } from 'lucide-react'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { money } from './useMerchant'
import MonthlyStatement from './MonthlyStatement'

/** Τι οφείλεται στον πάροχο/έμπορο και τι έχει αποδοθεί (GET /provider/payouts). */
export default function ProviderPayoutsTab() {
  const { t, i18n } = useTranslation()
  const { data, isLoading } = useQuery({
    queryKey: ['provider-payouts'],
    queryFn: () => api.get('/provider/payouts').then(r => r.data?.data as {
      lines: any[]; totals: { eligible: number; held: number; review: number }; history: any[]; hold_days: number
    }),
  })
  if (isLoading || !data) return <div className="py-12 flex justify-center"><LoadingSpinner /></div>
  const paid = data.history.reduce((a, h) => a + (Number(h.amount) || 0), 0)
  const cards = [
    { label: t('merchant.payouts.eligible'), value: data.totals.eligible, icon: Wallet, color: 'bg-green-500' },
    { label: t('merchant.payouts.held'), value: data.totals.held, icon: Clock, color: 'bg-amber-500' },
    { label: t('merchant.payouts.review'), value: data.totals.review, icon: AlertCircle, color: 'bg-red-500' },
    { label: t('merchant.payouts.paid'), value: paid, icon: CheckCircle, color: 'bg-blue-500' },
  ]
  const stateBadge: Record<string, string> = { eligible: 'badge-green', held: 'badge-orange', review: 'badge-red' }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map(c => (
          <div key={c.label} className="card p-5">
            <div className={cn('w-10 h-10 rounded-xl flex items-center justify-center mb-3', c.color)}><c.icon size={18} className="text-white" /></div>
            <p className="text-2xl font-bold text-gray-900 dark:text-white tabular-nums">{money(c.value)}</p>
            <p className="text-sm text-gray-500 mt-0.5">{c.label}</p>
          </div>
        ))}
      </div>
      <p className="text-sm text-gray-500">{t('merchant.payouts.holdNote', { days: data.hold_days })}</p>

      <MonthlyStatement />

      <div className="card p-5">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3">{t('merchant.payouts.pending')}</h3>
        {data.lines.length === 0 ? <p className="text-sm text-gray-500">{t('merchant.payouts.empty')}</p> : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {data.lines.map(l => (
              <div key={`${l.source_type}:${l.source_id}`} className="py-2.5 flex items-center gap-3 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 dark:text-white truncate">{t(`merchant.payouts.src_${l.source_type}`)} {l.label}</p>
                  <p className="text-xs text-gray-500">
                    {l.state === 'held'
                      ? (l.available_at ? t('merchant.payouts.availableOn', { date: fmtDateShort(l.available_at, i18n.language) }) : t('merchant.payouts.waitingShipment'))
                      : fmtDateShort(l.date, i18n.language)}
                  </p>
                </div>
                <span className={stateBadge[l.state]}>{t(`merchant.payouts.${l.state}`)}</span>
                <span className="w-20 text-right font-medium tabular-nums text-gray-900 dark:text-white">{money(l.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-gray-900 dark:text-white mb-3">{t('merchant.payouts.history')}</h3>
        {data.history.length === 0 ? <p className="text-sm text-gray-500">{t('merchant.payouts.noHistory')}</p> : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {data.history.map(h => (
              <div key={h.id} className="py-2.5 flex items-center gap-3 text-sm">
                <div className="flex-1 min-w-0">
                  <p className="text-gray-900 dark:text-white">{fmtDateShort(h.paid_at, i18n.language)}</p>
                  <p className="text-xs text-gray-500 truncate">{t('merchant.payouts.reference')}: {h.reference} · {t('merchant.payouts.items', { count: h.item_count })}</p>
                </div>
                <span className="w-20 text-right font-semibold tabular-nums text-green-600">{money(h.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Package, Truck, CheckCircle, MapPin, Phone, AlertCircle, Ban } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { money } from './useMerchant'

type Filter = 'open' | 'shipped' | 'delivered' | 'all'
const BADGE: Record<string, string> = {
  pending: 'badge-orange', processing: 'badge-blue', shipped: 'badge-blue', delivered: 'badge-green', cancelled: 'badge-gray',
}
const CARRIERS = ['ACS', 'ΕΛΤΑ Courier', 'BOX NOW', 'Speedex', 'Geniki Taxydromiki', 'DHL']

/** Παραγγελίες προϊόντων του εμπόρου (GET/PATCH /provider/orders) — μόνο οι δικές του γραμμές. */
export default function ProviderOrdersTab() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [filter, setFilter] = useState<Filter>('open')
  const [shipping, setShipping] = useState<string | null>(null)
  const [carrier, setCarrier] = useState('')
  const [tracking, setTracking] = useState('')
  // «Μη διαθέσιμο»: αποστολή προς επιβεβαίωση και αιτία.
  const [unavail, setUnavail] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['provider-orders', filter],
    queryFn: () => api.get('/provider/orders', { params: filter === 'all' ? {} : { status: filter } }).then(r => r.data as { data: any[]; counts: Record<string, number> }),
  })
  const rows = data?.data ?? []
  const counts = data?.counts ?? {}

  const update = useMutation({
    mutationFn: (v: { id: string; status: string; carrier?: string; tracking_number?: string }) =>
      api.patch(`/provider/orders/${v.id}`, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['provider-orders'] })
      qc.invalidateQueries({ queryKey: ['provider-payouts'] })
      setShipping(null); setCarrier(''); setTracking('')
      toast.success(t('merchant.orders.updated'))
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || t('common.error')),
  })

  const markUnavailable = useMutation({
    mutationFn: (v: { id: string; reason: string }) =>
      api.post(`/provider/orders/${v.id}/unavailable`, { reason: v.reason }).then(r => r.data?.data),
    onSuccess: (d: any) => {
      qc.invalidateQueries({ queryKey: ['provider-orders'] })
      qc.invalidateQueries({ queryKey: ['provider-payouts'] })
      setUnavail(null); setReason('')
      if (d?.refunded) toast.success(t('merchant.orders.unavailableDone', { amount: money(d.amount) }))
      else toast(t('merchant.orders.unavailableAdmin'))
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || e?.message || t('common.error')),
  })

  const filters: { id: Filter; label: string; n?: number }[] = [
    { id: 'open', label: t('merchant.orders.filterOpen'), n: (counts.pending ?? 0) + (counts.processing ?? 0) },
    { id: 'shipped', label: t('merchant.orders.filterShipped'), n: counts.shipped },
    { id: 'delivered', label: t('merchant.orders.filterDelivered'), n: counts.delivered },
    { id: 'all', label: t('merchant.orders.filterAll') },
  ]

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {filters.map(f => (
          <button key={f.id} onClick={() => setFilter(f.id)}
            className={cn('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors',
              filter === f.id ? 'bg-brand-900 border-brand-900 text-white' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800')}>
            {f.label}
            {!!f.n && <span className={cn('min-w-5 h-5 px-1.5 rounded-full text-xs leading-5 text-center', filter === f.id ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-800')}>{f.n}</span>}
          </button>
        ))}
      </div>

      {isLoading ? <div className="py-12 flex justify-center"><LoadingSpinner /></div>
        : rows.length === 0 ? (
          <div className="card p-10 text-center text-gray-500">
            <Package size={28} className="mx-auto mb-2 text-gray-300" />
            {t('merchant.orders.empty')}
          </div>
        ) : rows.map(r => {
          const a = r.shipping_address || {}
          const refunded = r.payment_status === 'refunded'
          const partial = r.payment_status === 'partially_refunded'
          const open = !refunded && (r.status === 'pending' || r.status === 'processing')
          return (
            <div key={r.id} className="card p-5 space-y-4">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{t('merchant.orders.order')} #{r.order_id.slice(0, 8)}</p>
                  <p className="text-xs text-gray-500">{fmtDateShort(r.order_created_at, i18n.language)}</p>
                </div>
                <span className={BADGE[r.status] || 'badge-gray'}>{t(`merchant.orders.st_${r.status}`)}</span>
              </div>

              {(refunded || partial) && (
                <div className="flex items-start gap-2 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300 px-3 py-2 text-sm">
                  <AlertCircle size={16} className="shrink-0 mt-0.5" />{refunded ? t('merchant.orders.refunded') : t('merchant.orders.review')}
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1.5 text-sm">
                  <p className="text-xs font-medium text-gray-500">{t('merchant.orders.address')}</p>
                  <p className="font-medium text-gray-900 dark:text-white">{r.customer_name}</p>
                  <p className="flex items-start gap-1.5 text-gray-700 dark:text-gray-300"><MapPin size={14} className="shrink-0 mt-0.5 text-gray-400" />
                    <span>{[a.street, [a.postal_code, a.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</span></p>
                  {a.phone && <p className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300"><Phone size={14} className="text-gray-400" /><a href={`tel:${a.phone}`} className="hover:underline">{a.phone}</a></p>}
                  {a.shipping_method && <p className="text-gray-500">{t('merchant.orders.method')}: <span className="uppercase">{a.shipping_method}</span></p>}
                  {a.notes && <p className="text-gray-500">{t('merchant.orders.notes')}: {a.notes}</p>}
                  {r.carrier && <p className="flex items-center gap-1.5 text-gray-700 dark:text-gray-300"><Truck size={14} className="text-gray-400" />{r.carrier}{r.tracking_number ? ` · ${r.tracking_number}` : ''}</p>}
                </div>
                <div className="text-sm">
                  <p className="text-xs font-medium text-gray-500 mb-1.5">{t('merchant.orders.items')}</p>
                  <ul className="space-y-1">
                    {(r.items || []).map((i: any, k: number) => (
                      <li key={k} className="flex justify-between gap-3 text-gray-700 dark:text-gray-300">
                        <span className="min-w-0 truncate">{i.name} ×{i.quantity}</span>
                        <span className="shrink-0 tabular-nums">{money(i.price * i.quantity - (i.discount || 0))}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-1">
                    <div className="flex justify-between text-gray-500"><dt>{t('merchant.orders.subtotal')}</dt><dd className="tabular-nums">{money(r.subtotal)}</dd></div>
                    <div className="flex justify-between text-gray-500"><dt>{t('merchant.orders.shippingFee')}</dt><dd className="tabular-nums">{money(r.shipping_cost)}</dd></div>
                    <div className="flex justify-between text-gray-500"><dt>{t('merchant.orders.fee')}</dt><dd className="tabular-nums">−{money(r.platform_fee)}</dd></div>
                    <div className="flex justify-between font-semibold text-gray-900 dark:text-white"><dt>{t('merchant.orders.yourPayout')}</dt><dd className="tabular-nums text-green-600">{money(r.provider_payout)}</dd></div>
                  </dl>
                </div>
              </div>

              {open && unavail === r.id && (
                <div className="rounded-xl border border-red-200 dark:border-red-900/40 bg-red-50/60 dark:bg-red-900/10 p-4 space-y-3">
                  <p className="font-semibold text-sm text-gray-900 dark:text-white">{t('merchant.orders.unavailableTitle')}</p>
                  <p className="text-sm text-gray-600 dark:text-gray-300">
                    {t('merchant.orders.unavailableHint', { amount: money(Number(r.subtotal || 0) + Number(r.shipping_cost || 0)) })}
                  </p>
                  <div>
                    <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.orders.unavailableReason')}</label>
                    <input className="input h-11 py-0" maxLength={500} value={reason} onChange={e => setReason(e.target.value)} />
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button className="btn-secondary text-sm px-3" onClick={() => { setUnavail(null); setReason('') }}>{t('merchant.orders.cancel')}</button>
                    <button className="btn-primary text-sm px-3 bg-red-600 hover:bg-red-700 border-red-600 inline-flex items-center gap-1.5" disabled={markUnavailable.isPending}
                      onClick={() => markUnavailable.mutate({ id: r.id, reason: reason.trim() })}>
                      <Ban size={15} />{t('merchant.orders.unavailableConfirm')}
                    </button>
                  </div>
                </div>
              )}

              {!refunded && r.status !== 'delivered' && r.status !== 'cancelled' && unavail !== r.id && (
                shipping === r.id ? (
                  <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto_auto] gap-2 items-end">
                    <div>
                      <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.orders.carrier')}</label>
                      <input className="input h-11 py-0" list="gp-carriers" value={carrier} onChange={e => setCarrier(e.target.value)} />
                      <datalist id="gp-carriers">{CARRIERS.map(c => <option key={c} value={c} />)}</datalist>
                    </div>
                    <div>
                      <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.orders.tracking')}</label>
                      <input className="input h-11 py-0" value={tracking} onChange={e => setTracking(e.target.value)} />
                    </div>
                    <button className="btn-primary h-11 py-0" disabled={!carrier.trim() || update.isPending}
                      onClick={() => update.mutate({ id: r.id, status: 'shipped', carrier: carrier.trim(), tracking_number: tracking.trim() || undefined })}>
                      {t('merchant.orders.confirmShip')}
                    </button>
                    <button className="btn-secondary h-11 py-0" onClick={() => setShipping(null)}>{t('merchant.orders.cancel')}</button>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2 justify-end">
                    {open && (
                      <button className="btn-secondary text-sm inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-none px-3 whitespace-nowrap text-red-600"
                        onClick={() => { setUnavail(r.id); setReason(''); setShipping(null) }}>
                        <Ban size={15} />{t('merchant.orders.unavailable')}
                      </button>
                    )}
                    {r.status === 'pending' && (
                      <button className="btn-secondary text-sm flex-1 sm:flex-none px-3 whitespace-nowrap" disabled={update.isPending}
                        onClick={() => update.mutate({ id: r.id, status: 'processing' })}>{t('merchant.orders.markProcessing')}</button>
                    )}
                    {open && !partial && (
                      <button className="btn-primary text-sm inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-none px-3 whitespace-nowrap"
                        onClick={() => { setShipping(r.id); setCarrier(''); setTracking('') }}>
                        <Truck size={15} />{t('merchant.orders.markShipped')}
                      </button>
                    )}
                    {r.status === 'shipped' && (
                      <button className="btn-primary text-sm inline-flex items-center justify-center gap-1.5 flex-1 sm:flex-none px-3 whitespace-nowrap" disabled={update.isPending}
                        onClick={() => update.mutate({ id: r.id, status: 'delivered' })}>
                        <CheckCircle size={15} />{t('merchant.orders.markDelivered')}
                      </button>
                    )}
                  </div>
                )
              )}
            </div>
          )
        })}
    </div>
  )
}

import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { RotateCcw, Check, X, Banknote } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { money } from './useMerchant'

type Filter = 'open' | 'all'
const BADGE: Record<string, string> = {
  requested: 'badge-orange', approved: 'badge-blue', refund_pending: 'badge-blue',
  refunded: 'badge-green', rejected: 'badge-gray', cancelled: 'badge-gray',
}

/**
 * Αιτήματα επιστροφής προϊόντων για τις αποστολές του εμπόρου
 * (GET /returns/provider, POST /returns/:id/approve|reject|refund).
 * Ίδιο με το κινητό (app/(provider)/returns.tsx).
 */
export default function ProviderReturnsTab() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [filter, setFilter] = useState<Filter>('open')
  const [acting, setActing] = useState<{ id: string; kind: 'approve' | 'reject' } | null>(null)
  const [note, setNote] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['provider-returns', filter],
    queryFn: () => api.get('/returns/provider', { params: { status: filter } }).then(r => r.data as { data: any[]; counts: Record<string, number> }),
  })
  const rows = data?.data ?? []
  const counts = data?.counts ?? {}
  const openN = (counts.requested ?? 0) + (counts.approved ?? 0) + (counts.refund_pending ?? 0)

  const done = () => {
    qc.invalidateQueries({ queryKey: ['provider-returns'] })
    qc.invalidateQueries({ queryKey: ['provider-orders'] })
    qc.invalidateQueries({ queryKey: ['provider-payouts'] })
    setActing(null); setNote('')
  }
  const onErr = (e: any) => toast.error(e?.response?.data?.message || e?.message || t('common.error'))
  const decide = useMutation({
    mutationFn: (v: { id: string; kind: 'approve' | 'reject'; note: string }) => api.post(`/returns/${v.id}/${v.kind}`, { note: v.note }),
    onSuccess: () => { done(); toast.success(t('merchant.orders.updated')) },
    onError: onErr,
  })
  const refund = useMutation({
    mutationFn: (id: string) => api.post(`/returns/${id}/refund`).then(r => r.data?.data),
    onSuccess: (d: any) => {
      done()
      if (d?.status === 'refunded') toast.success(t('merchant.returns.merchant.refunded', { amount: money(d.amount) }))
      else toast(d?.message || t('merchant.returns.merchant.pending'))
    },
    onError: onErr,
  })

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {(['open', 'all'] as Filter[]).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={cn('inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm border transition-colors',
              filter === f ? 'bg-brand-900 border-brand-900 text-white' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800')}>
            {f === 'open' ? t('merchant.returns.merchant.filterOpen') : t('merchant.returns.merchant.filterAll')}
            {f === 'open' && !!openN && <span className={cn('min-w-5 h-5 px-1.5 rounded-full text-xs leading-5 text-center', filter === f ? 'bg-white/20' : 'bg-gray-100 dark:bg-gray-800')}>{openN}</span>}
          </button>
        ))}
        <p className="text-xs text-gray-500 ml-auto">{t('merchant.returns.merchant.hold')}</p>
      </div>

      {isLoading ? <div className="py-12 flex justify-center"><LoadingSpinner /></div>
        : rows.length === 0 ? (
          <div className="card p-10 text-center text-gray-500">
            <RotateCcw size={28} className="mx-auto mb-2 text-gray-300" />
            {t('merchant.returns.merchant.empty')}
          </div>
        ) : rows.map(r => {
          const canDecide = r.status === 'requested'
          const canRefund = r.status === 'requested' || r.status === 'approved'
          return (
            <div key={r.id} className="card p-5 space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white">{t('merchant.orders.order')} #{r.order_id.slice(0, 8)}</p>
                  <p className="text-xs text-gray-500">
                    {t('merchant.returns.merchant.requestedOn', { date: fmtDateShort(r.created_at, i18n.language) })} · {t('merchant.returns.merchant.customer')}: {r.customer_name}
                  </p>
                </div>
                <span className={BADGE[r.status] || 'badge-gray'}>{t(`merchant.returns.merchant.st_${r.status}`)}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-1">
                  <p className="text-xs font-medium text-gray-500">{t('merchant.returns.reason')}</p>
                  <p className="text-gray-900 dark:text-white">{t(`merchant.returns.reasons.${r.reason}`, { defaultValue: r.reason })}</p>
                  {r.details && <p className="text-gray-600 dark:text-gray-300 whitespace-pre-line">{r.details}</p>}
                  {r.merchant_note && <p className="text-xs text-gray-500">{t('merchant.returns.merchantNote')}: {r.merchant_note}</p>}
                </div>
                <div>
                  <p className="text-xs font-medium text-gray-500 mb-1">{t('merchant.orders.items')}</p>
                  <ul className="space-y-0.5 text-gray-700 dark:text-gray-300">
                    {(r.items || []).map((i: any, k: number) => <li key={k} className="truncate">{i.name} ×{i.quantity}</li>)}
                  </ul>
                  <p className="mt-2 flex justify-between font-semibold text-gray-900 dark:text-white">
                    <span>{t('merchant.returns.merchant.amount')}</span>
                    <span className="tabular-nums">{money(r.refund_amount ?? r.amount)}</span>
                  </p>
                </div>
              </div>

              {acting && acting.id === r.id ? (
                <div className="space-y-2">
                  <textarea className="input min-h-[72px]" maxLength={2000} value={note} onChange={e => setNote(e.target.value)}
                    placeholder={acting.kind === 'approve' ? t('merchant.returns.merchant.approveNote') : t('merchant.returns.merchant.rejectNote')} />
                  <div className="flex gap-2 justify-end">
                    <button className="btn-secondary text-sm px-3" onClick={() => { setActing(null); setNote('') }}>{t('merchant.orders.cancel')}</button>
                    <button className="btn-primary text-sm px-3 disabled:opacity-60"
                      disabled={decide.isPending || (acting.kind === 'reject' && !note.trim())}
                      onClick={() => decide.mutate({ id: r.id, kind: acting.kind, note: note.trim() })}>
                      {t('merchant.returns.merchant.send')}
                    </button>
                  </div>
                </div>
              ) : (canDecide || canRefund) && (
                <div className="flex flex-wrap gap-2 justify-end">
                  {canDecide && (
                    <button className="btn-secondary text-sm px-3 inline-flex items-center gap-1.5 text-red-600" onClick={() => { setActing({ id: r.id, kind: 'reject' }); setNote('') }}>
                      <X size={15} />{t('merchant.returns.merchant.reject')}
                    </button>
                  )}
                  {canDecide && (
                    <button className="btn-secondary text-sm px-3 inline-flex items-center gap-1.5" onClick={() => { setActing({ id: r.id, kind: 'approve' }); setNote('') }}>
                      <Check size={15} />{t('merchant.returns.merchant.approve')}
                    </button>
                  )}
                  {canRefund && (
                    <button className="btn-primary text-sm px-3 inline-flex items-center gap-1.5 disabled:opacity-60" disabled={refund.isPending}
                      onClick={() => { if (window.confirm(t('merchant.returns.merchant.confirmRefund', { amount: money(r.amount) }))) refund.mutate(r.id) }}>
                      <Banknote size={15} />{t('merchant.returns.merchant.refund')}
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
    </div>
  )
}

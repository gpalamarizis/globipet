import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { RotateCcw, X } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'

const REASONS = ['changed_mind', 'defective', 'damaged', 'wrong_item', 'not_as_described', 'other'] as const
const TONE: Record<string, string> = {
  requested: 'text-yellow-700 bg-yellow-50', approved: 'text-blue-700 bg-blue-50', rejected: 'text-red-700 bg-red-50',
  refunded: 'text-green-700 bg-green-50', refund_pending: 'text-blue-700 bg-blue-50', cancelled: 'text-gray-600 bg-gray-50',
}
const money = (n: number) => `€${(Number(n) || 0).toFixed(2)}`

/**
 * Υπαναχώρηση / επιστροφή προϊόντος για τις αποστολές μιας παραγγελίας
 * (POST /returns, POST /returns/:id/cancel). Ίδια ροή με το κινητό (app/orders.tsx).
 * Ο server δίνει ανά αποστολή: can_return, return_deadline, return_request.
 */
export default function OrderReturns({ order }: { order: any }) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [open, setOpen] = useState<any | null>(null)
  const [reason, setReason] = useState<string>('')
  const [details, setDetails] = useState('')

  const shipments: any[] = (Array.isArray(order.shipments) ? order.shipments : [])
    .filter((sh: any) => sh.can_return || sh.return_request)
  const paidOk = ['paid', 'partially_refunded'].includes(order.payment_status)

  const submit = useMutation({
    mutationFn: () => api.post('/returns', { shipment_id: open.id, reason, details: details.trim() || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-orders'] })
      setOpen(null); setReason(''); setDetails('')
      toast.success(t('merchant.returns.submitted'))
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || e?.message || t('common.error')),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api.post(`/returns/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-orders'] }),
    onError: (e: any) => toast.error(e?.response?.data?.message || e?.message || t('common.error')),
  })

  if (!shipments.length) return null
  const amountOf = (sh: any) => Number(sh.subtotal || 0) + Number(sh.shipping_cost || 0)
  const fd = (d?: string | null) => (d ? fmtDateShort(String(d), i18n.language) : '')

  return (
    <div className="px-5 pb-4 space-y-2">
      {shipments.map((sh: any) => {
        const rr = sh.return_request
        const showStatus = rr && rr.status !== 'cancelled'
        return (
          <div key={sh.id} className="space-y-1.5">
            {showStatus && (
              <div className={cn('rounded-lg px-3 py-2 text-xs', TONE[rr.status] || 'bg-gray-50 text-gray-600')}>
                <p className="font-medium flex items-center gap-1.5">
                  <RotateCcw size={13} className="shrink-0" />
                  {sh.seller_name ? `${sh.seller_name}: ` : ''}{t(`merchant.returns.st.${rr.status}`, { amount: money(rr.refund_amount ?? amountOf(sh)) })}
                </p>
                {rr.merchant_note && <p className="mt-1 opacity-90">{t('merchant.returns.merchantNote')}: {rr.merchant_note}</p>}
                {['requested', 'approved'].includes(rr.status) && (
                  <button className="mt-1 underline disabled:opacity-60" disabled={cancel.isPending}
                    onClick={() => cancel.mutate(rr.id)}>{t('merchant.returns.cancelReq')}</button>
                )}
              </div>
            )}
            {sh.can_return && paidOk && (
              <div className="flex items-center gap-2 flex-wrap">
                <p className="text-xs text-gray-500 flex-1 min-w-[140px]">
                  {sh.seller_name ? `${sh.seller_name} · ` : ''}{t('merchant.returns.deadline', { date: fd(sh.return_deadline) })}
                </p>
                <button className="btn-secondary text-xs px-3 py-1.5 inline-flex items-center gap-1.5"
                  onClick={() => { setOpen(sh); setReason(''); setDetails('') }}>
                  <RotateCcw size={13} />{t('merchant.returns.request')}
                </button>
              </div>
            )}
          </div>
        )
      })}

      {open && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setOpen(null)}>
          <div className="card w-full max-w-md p-6 space-y-4" onClick={e => e.stopPropagation()}>
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-bold text-gray-900 dark:text-white">{t('merchant.returns.title')}</h3>
              <button className="btn-ghost p-1" onClick={() => setOpen(null)} aria-label={t('common.close')}><X size={18} /></button>
            </div>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {t('merchant.returns.intro', { date: fd(open.return_deadline), amount: money(amountOf(open)) })}
            </p>
            <ul className="text-sm text-gray-700 dark:text-gray-300 space-y-0.5">
              {(open.items || []).map((i: any, k: number) => <li key={k} className="truncate">{i.name} ×{i.quantity}</li>)}
            </ul>
            <div>
              <p className="text-xs font-medium text-gray-500 mb-1.5">{t('merchant.returns.reason')}</p>
              <div className="flex flex-wrap gap-2">
                {REASONS.map(r => (
                  <button key={r} onClick={() => setReason(r)}
                    className={cn('px-3 py-1.5 rounded-full text-xs border transition-colors',
                      reason === r ? 'bg-brand-900 border-brand-900 text-white' : 'border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800')}>
                    {t(`merchant.returns.reasons.${r}`)}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.returns.details')}</label>
              <textarea className="input min-h-[80px]" maxLength={2000} value={details} placeholder={t('merchant.returns.detailsPh')}
                onChange={e => setDetails(e.target.value)} />
            </div>
            <div className="flex gap-2 justify-end">
              <button className="btn-secondary text-sm px-4" onClick={() => setOpen(null)}>{t('merchant.orders.cancel')}</button>
              <button className="btn-primary text-sm px-4 disabled:opacity-60"
                disabled={!reason || (reason === 'other' && !details.trim()) || submit.isPending}
                onClick={() => submit.mutate()}>{t('merchant.returns.submit')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

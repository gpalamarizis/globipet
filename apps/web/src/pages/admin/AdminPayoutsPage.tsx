import { useMemo, useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Wallet, Copy, ChevronDown, ChevronUp, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import { money } from '@/components/features/merchant/useMerchant'
import { downloadFile } from '@/components/features/merchant/MonthlyStatement'

/**
 * Αποδόσεις σε εμπόρους/παρόχους (GET/POST /admin/payouts).
 * Ο admin επιλέγει τα ώριμα ποσά ενός εμπόρου, κάνει την τραπεζική μεταφορά
 * στο IBAN που φαίνεται, και την καταχωρεί με την αιτιολογία της.
 */
export default function AdminPayoutsPage() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [openId, setOpenId] = useState<string | null>(null)
  const [picked, setPicked] = useState<Record<string, boolean>>({})
  const [reference, setReference] = useState('')
  const [paidAt, setPaidAt] = useState(() => new Date().toISOString().slice(0, 10))
  const [notes, setNotes] = useState('')

  const { data = [], isLoading } = useQuery({
    queryKey: ['admin-payouts'],
    queryFn: () => api.get('/admin/payouts').then(r => r.data?.data ?? []),
  })
  const { data: history = [] } = useQuery({
    queryKey: ['admin-payouts-history'],
    queryFn: () => api.get('/admin/payouts/history').then(r => r.data?.data ?? []),
  })

  const group = useMemo(() => data.find((g: any) => g.provider_email === openId), [data, openId])
  const chosen = (group?.lines ?? []).filter((l: any) => l.state === 'eligible' && picked[`${l.source_type}:${l.source_id}`])
  const chosenSum = chosen.reduce((a: number, l: any) => a + l.amount, 0)

  const record = useMutation({
    mutationFn: () => api.post('/admin/payouts', {
      provider_email: openId, reference, paid_at: paidAt, notes: notes || undefined,
      items: chosen.map((l: any) => ({ source_type: l.source_type, source_id: l.source_id })),
    }),
    onSuccess: () => {
      toast.success(t('merchant.admin.recorded'))
      setPicked({}); setReference(''); setNotes('')
      qc.invalidateQueries({ queryKey: ['admin-payouts'] })
      qc.invalidateQueries({ queryKey: ['admin-payouts-history'] })
    },
    onError: (e: any) => toast.error(e?.response?.data?.message || t('common.error')),
  })

  const open = (email: string) => {
    const g = data.find((x: any) => x.provider_email === email)
    const all: Record<string, boolean> = {}
    for (const l of g?.lines ?? []) if (l.state === 'eligible') all[`${l.source_type}:${l.source_id}`] = true
    setPicked(all)
    setOpenId(openId === email ? null : email)
  }
  const copy = (v: string) => { navigator.clipboard?.writeText(v).then(() => toast.success(t('merchant.admin.copy'))) }
  const stateBadge: Record<string, string> = { eligible: 'badge-green', held: 'badge-orange', review: 'badge-red' }
  // DAC7: προεπιλογή το προηγούμενο έτος (η δήλωση υποβάλλεται έως τέλη Ιανουαρίου).
  const nowYear = new Date().getFullYear()
  const dac7Years = [nowYear - 1, nowYear, nowYear - 2].filter(y => y >= 2024).sort((a, b) => b - a)
  const [dac7Year, setDac7Year] = useState(nowYear - 1)
  const [dac7Busy, setDac7Busy] = useState(false)

  return (
    <div className="page-container py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white flex items-center gap-2"><Wallet size={22} />{t('merchant.admin.title')}</h1>
        <p className="text-sm text-gray-500 mt-1 max-w-3xl">{t('merchant.admin.intro')}</p>
      </div>

      {/* DAC7: ετήσια δεδομένα πωλητών για την ΑΑΔΕ (GET /admin/payouts/dac7). */}
      <div className="card p-5 flex items-end justify-between gap-4 flex-wrap">
        <div className="min-w-0 max-w-2xl">
          <h2 className="font-semibold text-gray-900 dark:text-white">{t('merchant.statement.dac7Title')}</h2>
          <p className="text-sm text-gray-500 mt-1">{t('merchant.statement.dac7Hint')}</p>
        </div>
        <div className="flex items-end gap-2 flex-wrap">
          <label className="text-xs font-medium text-gray-500">
            <span className="block mb-1">{t('merchant.statement.dac7Year')}</span>
            <select className="input h-10 py-0" value={dac7Year} onChange={e => setDac7Year(Number(e.target.value))}>
              {dac7Years.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </label>
          <button className="btn-secondary h-10 py-0 px-3 text-sm whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-60" disabled={dac7Busy}
            onClick={async () => {
              setDac7Busy(true)
              try { await downloadFile('/admin/payouts/dac7', { year: dac7Year, format: 'csv' }, `globipet-dac7-${dac7Year}.csv`) }
              catch (e: any) { toast.error(e?.message || t('common.error')) }
              finally { setDac7Busy(false) }
            }}>
            <Download size={15} />{t('merchant.statement.dac7Download')}
          </button>
        </div>
      </div>

      {isLoading ? <div className="py-12 flex justify-center"><LoadingSpinner /></div>
        : data.length === 0 ? <div className="card p-10 text-center text-gray-500">{t('merchant.admin.noData')}</div>
        : (
          <div className="space-y-3">
            {data.map((g: any) => (
              <div key={g.provider_email} className="card">
                <button onClick={() => open(g.provider_email)} className="w-full p-4 flex items-center gap-4 text-left">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-gray-900 dark:text-white truncate">{g.name}</p>
                    <p className="text-xs text-gray-500 truncate">{g.provider_email}{g.vat_number ? ` · ${t('merchant.seller.vat')} ${g.vat_number}` : ''}</p>
                  </div>
                  <div className="hidden sm:flex gap-4 text-right text-xs">
                    <div><p className="text-gray-500">{t('merchant.payouts.held')}</p><p className="font-medium tabular-nums">{money(g.totals.held)}</p></div>
                    {g.totals.review > 0 && <div><p className="text-gray-500">{t('merchant.payouts.review')}</p><p className="font-medium tabular-nums text-red-600">{money(g.totals.review)}</p></div>}
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500">{t('merchant.payouts.eligible')}</p>
                    <p className="font-bold tabular-nums text-green-600">{money(g.totals.eligible)}</p>
                  </div>
                  {openId === g.provider_email ? <ChevronUp size={18} className="text-gray-400" /> : <ChevronDown size={18} className="text-gray-400" />}
                </button>

                {openId === g.provider_email && (
                  <div className="border-t border-gray-100 dark:border-gray-800 p-4 space-y-4">
                    <div className="rounded-xl bg-gray-50 dark:bg-gray-800 p-3 text-sm">
                      {g.iban ? (
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="font-mono">{g.iban}</span>
                          <button onClick={() => copy(g.iban)} className="inline-flex items-center gap-1 text-xs text-brand-900 dark:text-yellow-400"><Copy size={12} />{t('merchant.admin.copy')}</button>
                          <span className="text-gray-500">{t('merchant.admin.holder')}: {g.account_holder}</span>
                        </div>
                      ) : <span className="text-red-600">{t('merchant.admin.noProfile')}</span>}
                    </div>

                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                      {g.lines.map((l: any) => {
                        const k = `${l.source_type}:${l.source_id}`
                        return (
                          <label key={k} className={cn('py-2 flex items-center gap-3 text-sm', l.state === 'eligible' ? 'cursor-pointer' : 'opacity-70')}>
                            <input type="checkbox" disabled={l.state !== 'eligible'} checked={!!picked[k]} onChange={e => setPicked(p => ({ ...p, [k]: e.target.checked }))} />
                            <span className="flex-1 min-w-0 truncate text-gray-900 dark:text-white">{t(`merchant.payouts.src_${l.source_type}`)} {l.label}
                              <span className="text-xs text-gray-500"> · {l.state === 'held' && l.available_at ? t('merchant.payouts.availableOn', { date: fmtDateShort(l.available_at, i18n.language) }) : fmtDateShort(l.date, i18n.language)}</span>
                            </span>
                            <span className={stateBadge[l.state]}>{t(`merchant.payouts.${l.state}`)}</span>
                            <span className="w-20 text-right tabular-nums">{money(l.amount)}</span>
                          </label>
                        )
                      })}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto] gap-2 items-end">
                      <div>
                        <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.payouts.reference')}</label>
                        <input className="input h-11 py-0" value={reference} onChange={e => setReference(e.target.value)} />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.admin.paidAt')}</label>
                        <input type="date" className="input h-11 py-0" value={paidAt} onChange={e => setPaidAt(e.target.value)} />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-gray-500 mb-1 block">{t('merchant.admin.notes')}</label>
                        <input className="input h-11 py-0" value={notes} onChange={e => setNotes(e.target.value)} />
                      </div>
                      <button className="btn-primary h-11 py-0 whitespace-nowrap" disabled={!chosen.length || !reference.trim() || !g.iban || record.isPending}
                        onClick={() => record.mutate()}>
                        {t('merchant.admin.record')} · {money(chosenSum)}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

      <div className="card p-5">
        <h2 className="font-semibold text-gray-900 dark:text-white mb-3">{t('merchant.admin.history')}</h2>
        {history.length === 0 ? <p className="text-sm text-gray-500">{t('merchant.payouts.noHistory')}</p> : (
          <div className="divide-y divide-gray-100 dark:divide-gray-800">
            {history.map((h: any) => (
              <div key={h.id} className="py-2.5 flex items-center gap-3 text-sm">
                <span className="w-24 shrink-0 text-gray-500">{fmtDateShort(h.paid_at, i18n.language)}</span>
                <span className="flex-1 min-w-0 truncate text-gray-900 dark:text-white">{h.provider_email} · {h.reference}</span>
                <span className="text-xs text-gray-500">{t('merchant.payouts.items', { count: h.item_count })}</span>
                <span className="w-20 text-right font-semibold tabular-nums">{money(h.amount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

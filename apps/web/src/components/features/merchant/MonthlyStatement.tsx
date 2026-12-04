import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { FileSpreadsheet, Download } from 'lucide-react'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { money } from './useMerchant'

/** «2026-12» για τον τρέχοντα μήνα (τοπική ώρα). */
export function thisMonth(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Λήψη αρχείου από το api (με σύνδεση) — ένα νέο παράθυρο δεν έχει την κεφαλίδα Authorization. */
export async function downloadFile(url: string, params: Record<string, any>, filename: string) {
  const res = await api.get(url, { params, responseType: 'blob' })
  const href = URL.createObjectURL(res.data as Blob)
  const a = document.createElement('a')
  a.href = href; a.download = filename
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(href), 1000)
}

/**
 * Μηνιαία κατάσταση εμπόρου/παρόχου για τον λογιστή (GET /provider/statement).
 * Σύνοψη του μήνα και λήψη CSV — ίδιο με το κινητό (app/(provider)/payouts.tsx).
 */
export default function MonthlyStatement() {
  const { t } = useTranslation()
  const [month, setMonth] = useState(thisMonth())
  const [busy, setBusy] = useState(false)
  const { data } = useQuery({
    queryKey: ['provider-statement', month],
    queryFn: () => api.get('/provider/statement', { params: { month } }).then(r => r.data?.data),
    enabled: /^\d{4}-\d{2}$/.test(month),
  })
  const tot = data?.totals
  const download = async () => {
    setBusy(true)
    try { await downloadFile('/provider/statement', { month, format: 'csv' }, `globipet-statement-${month}.csv`) }
    catch (e: any) { toast.error(e?.message || t('common.error')) }
    finally { setBusy(false) }
  }

  return (
    <div className="card p-5 space-y-4">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0 max-w-xl">
          <h3 className="font-semibold text-gray-900 dark:text-white flex items-center gap-2"><FileSpreadsheet size={17} />{t('merchant.statement.title')}</h3>
          <p className="text-sm text-gray-500 mt-1">{t('merchant.statement.intro')}</p>
        </div>
        <div className="flex items-end gap-2 flex-wrap">
          <label className="text-xs font-medium text-gray-500">
            <span className="block mb-1">{t('merchant.statement.month')}</span>
            <input type="month" className="input h-10 py-0" value={month} max={thisMonth()} onChange={e => setMonth(e.target.value)} />
          </label>
          <button className="btn-primary h-10 py-0 px-3 text-sm whitespace-nowrap inline-flex items-center gap-1.5 disabled:opacity-60" disabled={busy || !tot} onClick={download}>
            <Download size={15} />{t('merchant.statement.download')}
          </button>
        </div>
      </div>
      {tot && (tot.count === 0 ? <p className="text-sm text-gray-500">{t('merchant.statement.empty')}</p> : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
          {([['gross', tot.gross], ['refunded', tot.refunded], ['commission', tot.commission], ['net', tot.net]] as const).map(([k, v]) => (
            <div key={k} className="rounded-xl bg-gray-50 dark:bg-gray-800/60 px-3 py-2">
              <p className="text-xs text-gray-500">{t(`merchant.statement.${k}`)}</p>
              <p className="font-semibold tabular-nums text-gray-900 dark:text-white">{money(v)}</p>
            </div>
          ))}
          <p className="col-span-2 md:col-span-4 text-xs text-gray-500">
            {t('merchant.statement.count', { count: tot.count })} · {t('merchant.statement.payouts')}: {money(data.payouts_total)}
          </p>
        </div>
      ))}
    </div>
  )
}

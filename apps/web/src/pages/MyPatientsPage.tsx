import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { Stethoscope, Search, ChevronRight } from 'lucide-react'
import { api } from '@/lib/api'
import { speciesEmoji } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'

/**
 * «Ασθενείς μου» — ζώα των οποίων οι ιδιοκτήτες έδωσαν στον κτηνίατρο
 * πρόσβαση στον ιατρικό φάκελο (GET /passport/my-patients). Κάθε γραμμή
 * ανοίγει τον φάκελο (/passport?pet=<id>) σε ανάγνωση μόνο.
 */
export default function MyPatientsPage() {
  const { t, i18n } = useTranslation()
  const [q, setQ] = useState('')
  const { data: patients = [], isLoading, error } = useQuery<any[]>({
    queryKey: ['my-patients'],
    queryFn: () => api.get('/passport/my-patients').then(r => r.data?.data ?? []),
  })

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    if (!s) return patients
    return patients.filter((p: any) =>
      [p.name, p.microchip_number, p.owner_email, p.breed].some(v => String(v ?? '').toLowerCase().includes(s)))
  }, [patients, q])

  const fd = (d?: string | null) => (d ? fmtDateShort(String(d), i18n.language) : '')

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-6">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center shrink-0">
            <Stethoscope size={20} className="text-blue-600" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">{t('care.patients.title')}</h1>
            <p className="text-sm text-gray-500">{t('care.patients.intro')}</p>
          </div>
        </div>

        {patients.length > 3 && (
          <div className="relative mb-4">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9" value={q} onChange={e => setQ(e.target.value)} placeholder={t('care.patients.search')} />
          </div>
        )}

        {isLoading && <div className="text-center py-16 text-gray-400">{t('common.loading')}</div>}

        {!isLoading && error && (
          <div className="card p-6 text-center text-sm text-red-600">{(error as any)?.message || t('apiMsg.generic')}</div>
        )}

        {!isLoading && !error && patients.length === 0 && (
          <div className="card p-8 text-center">
            <p className="text-gray-700 dark:text-gray-300 font-medium">{t('care.patients.empty')}</p>
            <p className="text-sm text-gray-500 mt-2">{t('care.patients.emptyHint')}</p>
          </div>
        )}

        <div className="space-y-3">
          {list.map((p: any) => (
            <Link key={p.id} to={`/passport?pet=${encodeURIComponent(p.id)}`}
              className="card p-4 flex items-center gap-4 hover:shadow-md transition-shadow">
              <div className="w-12 h-12 rounded-2xl bg-orange-50 dark:bg-orange-900/20 flex items-center justify-center text-2xl shrink-0 overflow-hidden">
                {p.image_url
                  ? <img src={p.image_url} alt="" className="w-full h-full object-cover" />
                  : <span>{speciesEmoji[p.species] || '🐾'}</span>}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-gray-900 dark:text-white truncate">
                  {p.name}{p.breed ? <span className="font-normal text-gray-500"> · {p.breed}</span> : null}
                </p>
                <p className="text-xs text-gray-500 truncate">{t('care.patients.owner')}: {p.owner_email}</p>
                <p className="text-xs text-gray-400 mt-0.5 truncate">
                  {[
                    p.microchip_number ? `${t('care.patients.microchip')}: ${p.microchip_number}` : null,
                    p.access?.granted_at ? t('care.patients.since', { date: fd(p.access.granted_at) }) : null,
                    p.access?.expires_at ? t('care.patients.until', { date: fd(p.access.expires_at) }) : t('care.patients.noExpiry'),
                  ].filter(Boolean).join(' · ')}
                </p>
                {p.access?.reason && <p className="text-xs text-gray-500 mt-0.5 truncate">{t('care.patients.reason')}: {p.access.reason}</p>}
              </div>
              <ChevronRight size={18} className="text-gray-300 shrink-0" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  )
}

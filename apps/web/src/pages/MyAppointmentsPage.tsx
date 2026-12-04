import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Clock, PawPrint, User } from 'lucide-react'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'
import { useWork } from '@/hooks/useWork'

/** Σημερινή ημερομηνία YYYY-MM-DD στην τοπική ώρα (όχι UTC). */
function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const STATUS_COLOR: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-green-100 text-green-700',
  completed: 'bg-blue-100 text-blue-700',
  cancelled: 'bg-gray-100 text-gray-500',
  rejected: 'bg-gray-100 text-gray-500',
  no_show: 'bg-red-100 text-red-700',
}

/**
 * «Τα ραντεβού μου» — για γιατρό/μέλος προσωπικού κλινικής με δικό του
 * λογαριασμό: ΜΟΝΟ τα ραντεβού που του ανατέθηκαν (GET /staff/me/bookings).
 */
export default function MyAppointmentsPage() {
  const { t, i18n } = useTranslation()
  const { data: work } = useWork()
  const [view, setView] = useState<'upcoming' | 'past'>('upcoming')
  const { data: bookings = [], isLoading, error } = useQuery<any[]>({
    queryKey: ['staff-me-bookings'],
    queryFn: () => api.get('/staff/me/bookings').then(r => r.data?.data ?? []),
  })

  const today = localToday()
  const { upcoming, past } = useMemo(() => {
    const up: any[] = [], pa: any[] = []
    for (const b of bookings) {
      const done = ['completed', 'cancelled', 'rejected', 'no_show'].includes(b.status)
      ;(String(b.booking_date).slice(0, 10) >= today && !done ? up : pa).push(b)
    }
    pa.reverse()
    return { upcoming: up, past: pa }
  }, [bookings, today])
  const list = view === 'upcoming' ? upcoming : past

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 py-6">
      <div className="max-w-4xl mx-auto px-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-2xl bg-brand-100 dark:bg-brand-900/30 flex items-center justify-center shrink-0">
            <CalendarDays size={20} className="text-brand-700" />
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white">{t('care.appointments.title')}</h1>
            <p className="text-sm text-gray-500">
              {work?.clinic ? t('care.appointments.intro', { clinic: work.clinic }) : t('care.appointments.introNoClinic')}
            </p>
          </div>
        </div>

        <div className="flex gap-2 mb-5">
          {(['upcoming', 'past'] as const).map(v => (
            <button key={v} onClick={() => setView(v)}
              className={cn('px-4 py-2 rounded-xl text-sm font-medium transition-all',
                view === v ? 'bg-brand-900 text-white' : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400')}>
              {t(`care.appointments.${v}`)} ({v === 'upcoming' ? upcoming.length : past.length})
            </button>
          ))}
        </div>

        {isLoading && <div className="text-center py-16 text-gray-400">{t('common.loading')}</div>}
        {!isLoading && error && (
          <div className="card p-6 text-center text-sm text-red-600">{(error as any)?.message || t('apiMsg.generic')}</div>
        )}
        {!isLoading && !error && list.length === 0 && (
          <div className="card p-8 text-center text-gray-500">{t('care.appointments.empty')}</div>
        )}

        <div className="space-y-3">
          {list.map((b: any) => (
            <div key={b.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-semibold text-gray-900 dark:text-white flex items-center gap-2">
                    <Clock size={15} className="text-gray-400 shrink-0" />
                    <span>{fmtDateShort(String(b.booking_date), i18n.language)} · {b.booking_time}</span>
                    {b.duration ? <span className="text-xs font-normal text-gray-400">({t('care.appointments.duration', { count: b.duration })})</span> : null}
                  </p>
                  <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 flex items-center gap-2 min-w-0">
                    <User size={14} className="text-gray-400 shrink-0" />
                    <span className="truncate">{t('care.appointments.customer')}: {b.customer_name}</span>
                  </p>
                  {b.pet_name && (
                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-0.5 flex items-center gap-2 min-w-0">
                      <PawPrint size={14} className="text-gray-400 shrink-0" />
                      <span className="truncate">{t('care.appointments.pet')}: {b.pet_name}</span>
                    </p>
                  )}
                  {b.notes && <p className="text-xs text-gray-500 mt-2">{t('care.appointments.notes')}: {b.notes}</p>}
                </div>
                <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium shrink-0', STATUS_COLOR[b.status] || 'bg-gray-100 text-gray-600')}>
                  {t(`care.appointments.status.${b.status}`, { defaultValue: b.status })}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

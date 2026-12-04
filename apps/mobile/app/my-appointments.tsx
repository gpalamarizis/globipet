import { useMemo, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { CalendarDays, Clock, User, PawPrint } from 'lucide-react-native'
import { api } from '@/lib/api'
import { Screen, Card, Badge, EmptyState, SkeletonRows } from '@/components/ui'
import { fmtDateShort } from '@/lib/dates'
import { useWork } from '@/hooks/useWork'
import { colors, space, radius, type, weight, icon } from '@/theme'

const TONE: Record<string, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  pending: 'warning', confirmed: 'success', completed: 'info', cancelled: 'neutral', rejected: 'neutral', no_show: 'danger',
}
const DONE = ['completed', 'cancelled', 'rejected', 'no_show']

function localToday() {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/**
 * «Τα ραντεβού μου» — ίδιο με το web (pages/MyAppointmentsPage): ΜΟΝΟ τα
 * ραντεβού που ανατέθηκαν στο μέλος προσωπικού (GET /staff/me/bookings).
 */
export default function MyAppointmentsScreen() {
  const { t, i18n } = useTranslation()
  const { data: work } = useWork()
  const [view, setView] = useState<'upcoming' | 'past'>('upcoming')
  const { data: bookings = [], isLoading, error, refetch, isRefetching } = useQuery<any[]>({
    queryKey: ['staff-me-bookings'],
    queryFn: () => api.get('/staff/me/bookings').then(r => r.data?.data ?? []),
  })

  const today = localToday()
  const { upcoming, past } = useMemo(() => {
    const up: any[] = [], pa: any[] = []
    for (const b of bookings) {
      ;(String(b.booking_date).slice(0, 10) >= today && !DONE.includes(b.status) ? up : pa).push(b)
    }
    pa.reverse()
    return { upcoming: up, past: pa }
  }, [bookings, today])
  const list = view === 'upcoming' ? upcoming : past

  return (
    <Screen title={t('care.appointments.title')} back onRefresh={refetch} refreshing={isRefetching}>
      <Text style={s.intro}>
        {work?.clinic ? t('care.appointments.intro', { clinic: work.clinic }) : t('care.appointments.introNoClinic')}
      </Text>

      <View style={s.seg}>
        {(['upcoming', 'past'] as const).map(v => (
          <TouchableOpacity key={v} onPress={() => setView(v)} style={[s.segBtn, view === v && s.segOn]} activeOpacity={0.8}>
            <Text style={[s.segTxt, view === v && s.segTxtOn]}>
              {t(`care.appointments.${v}`)} ({v === 'upcoming' ? upcoming.length : past.length})
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading ? <SkeletonRows count={3} height={96} /> : error ? (
        <EmptyState icon={CalendarDays} title={(error as any)?.message || t('common.something_wrong')} />
      ) : list.length === 0 ? (
        <EmptyState icon={CalendarDays} title={t('care.appointments.empty')} />
      ) : list.map((b: any) => (
        <Card key={b.id} style={s.card}>
          <View style={s.top}>
            <View style={s.when}>
              <Clock size={icon.xs} color={colors.textLight} />
              <Text style={s.whenTxt} numberOfLines={1}>
                {fmtDateShort(String(b.booking_date), i18n.language)} · {b.booking_time}
              </Text>
            </View>
            <Badge label={t(`care.appointments.status.${b.status}`, { defaultValue: b.status })} tone={TONE[b.status] ?? 'neutral'} />
          </View>
          {!!b.duration && <Text style={s.metaLight}>{t('care.appointments.duration', { count: b.duration })}</Text>}
          <View style={s.line}>
            <User size={icon.xs} color={colors.textLight} />
            <Text style={s.meta} numberOfLines={1}>{t('care.appointments.customer')}: {b.customer_name}</Text>
          </View>
          {!!b.pet_name && (
            <View style={s.line}>
              <PawPrint size={icon.xs} color={colors.textLight} />
              <Text style={s.meta} numberOfLines={1}>{t('care.appointments.pet')}: {b.pet_name}</Text>
            </View>
          )}
          {!!b.notes && <Text style={s.notes}>{t('care.appointments.notes')}: {b.notes}</Text>}
        </Card>
      ))}
    </Screen>
  )
}

const s = StyleSheet.create({
  intro: { ...type.caption, color: colors.textMuted, marginBottom: space.md },
  seg: { flexDirection: 'row', gap: space.sm, marginBottom: space.md },
  segBtn: { paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.lg, backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border },
  segOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  segTxt: { ...type.caption, fontWeight: weight.medium, color: colors.textMuted },
  segTxtOn: { color: colors.textOnDark },
  card: { marginBottom: space.md },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.sm },
  when: { flexDirection: 'row', alignItems: 'center', gap: space.xs, flex: 1, minWidth: 0 },
  whenTxt: { ...type.body, fontWeight: weight.semibold, color: colors.text, flexShrink: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.xs },
  meta: { ...type.caption, color: colors.textMuted, flexShrink: 1 },
  metaLight: { ...type.caption, color: colors.textLight, marginTop: 2 },
  notes: { ...type.caption, color: colors.textMuted, marginTop: space.sm },
})

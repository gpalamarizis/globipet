import { useMemo, useState } from 'react'
import { View, Text, StyleSheet, Image, TextInput } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Stethoscope, ChevronRight, Search } from 'lucide-react-native'
import { api } from '@/lib/api'
import { Screen, Card, EmptyState, SkeletonRows } from '@/components/ui'
import { fmtDateShort } from '@/lib/dates'
import { colors, space, radius, type, weight, icon } from '@/theme'

const EMOJI: Record<string, string> = { dog: '🐶', cat: '🐱', bird: '🐦', rabbit: '🐰', fish: '🐟', reptile: '🦎', horse: '🐴' }

/**
 * «Ασθενείς μου» — ίδιο με το web (pages/MyPatientsPage): ζώα με κοινόχρηστο
 * ιατρικό φάκελο (GET /passport/my-patients). Το πάτημα ανοίγει τον φάκελο
 * (/passport?petId=) σε ανάγνωση μόνο.
 */
export default function MyPatientsScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const [q, setQ] = useState('')
  const { data: patients = [], isLoading, error, refetch, isRefetching } = useQuery<any[]>({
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
    <Screen title={t('care.patients.title')} back onRefresh={refetch} refreshing={isRefetching}>
      <Text style={s.intro}>{t('care.patients.intro')}</Text>

      {patients.length > 3 && (
        <View style={s.search}>
          <Search size={icon.sm} color={colors.textLight} />
          <TextInput value={q} onChangeText={setQ} placeholder={t('care.patients.search')}
            placeholderTextColor={colors.textLight} style={s.searchInput} autoCapitalize="none" />
        </View>
      )}

      {isLoading ? <SkeletonRows count={3} height={84} /> : error ? (
        <EmptyState icon={Stethoscope} title={(error as any)?.message || t('common.something_wrong')} />
      ) : patients.length === 0 ? (
        <EmptyState icon={Stethoscope} title={t('care.patients.empty')} message={t('care.patients.emptyHint')} />
      ) : list.map((p: any) => (
        <Card key={p.id} onPress={() => router.push({ pathname: '/passport', params: { petId: p.id } } as any)} style={s.card}>
          <View style={s.row}>
            <View style={s.avatar}>
              {p.image_url
                ? <Image source={{ uri: p.image_url }} style={s.avatarImg} />
                : <Text style={s.emoji}>{EMOJI[p.species] || '🐾'}</Text>}
            </View>
            <View style={s.body}>
              <Text style={s.name} numberOfLines={1}>
                {p.name}{p.breed ? <Text style={s.breed}> · {p.breed}</Text> : null}
              </Text>
              <Text style={s.meta} numberOfLines={1}>{t('care.patients.owner')}: {p.owner_email}</Text>
              <Text style={s.metaLight} numberOfLines={2}>
                {[
                  p.microchip_number ? `${t('care.patients.microchip')}: ${p.microchip_number}` : null,
                  p.access?.granted_at ? t('care.patients.since', { date: fd(p.access.granted_at) }) : null,
                  p.access?.expires_at ? t('care.patients.until', { date: fd(p.access.expires_at) }) : t('care.patients.noExpiry'),
                ].filter(Boolean).join(' · ')}
              </Text>
              {!!p.access?.reason && <Text style={s.meta} numberOfLines={1}>{t('care.patients.reason')}: {p.access.reason}</Text>}
            </View>
            <ChevronRight size={icon.sm} color={colors.textLight} />
          </View>
        </Card>
      ))}
    </Screen>
  )
}

const s = StyleSheet.create({
  intro: { ...type.caption, color: colors.textMuted, marginBottom: space.md },
  search: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.surface,
    borderWidth: 1, borderColor: colors.border, borderRadius: radius.lg, paddingHorizontal: space.md, marginBottom: space.md,
  },
  searchInput: { flex: 1, ...type.body, color: colors.text, paddingVertical: space.sm },
  card: { marginBottom: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  avatar: {
    width: 48, height: 48, borderRadius: radius.lg, backgroundColor: colors.brandLight,
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  avatarImg: { width: 48, height: 48 },
  emoji: { fontSize: 24 },
  body: { flex: 1, minWidth: 0 },
  name: { ...type.body, fontWeight: weight.semibold, color: colors.text },
  breed: { fontWeight: weight.regular, color: colors.textMuted },
  meta: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  metaLight: { ...type.caption, color: colors.textLight, marginTop: 2 },
})

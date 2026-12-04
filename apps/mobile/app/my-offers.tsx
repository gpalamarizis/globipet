import { View, Text, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Tag, Sparkles, ChevronRight } from 'lucide-react-native'
import { api } from '@/lib/api'
import { Screen, Card, EmptyState, SkeletonRows } from '@/components/ui'
import { fmtDateShort } from '@/lib/dates'
import { colors, space, radius, type, weight, icon } from '@/theme'

/** Πού ανοίγει η προσφορά — ίδια λογική με το web (MyOffersPage offerHref). */
function offerRoute(link: any): string | null {
  if (!link) return null
  if (link.type === 'product' && link.id) return `/products/${link.id}`
  if (link.type === 'service' && link.id) return `/services/${link.id}`
  if (link.type === 'marketplace') return '/(tabs)/marketplace'
  return null
}

/**
 * «Οι προσφορές μου» — ίδιο με το web (pages/MyOffersPage, GET /campaigns/for-me):
 * πρώτα οι προσφορές που έστειλε ένας πάροχος ειδικά στον πελάτη, μετά οι γενικές.
 */
export default function MyOffersScreen() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const { data: offers = [], isLoading, refetch, isRefetching } = useQuery<any[]>({
    queryKey: ['my-offers'],
    queryFn: () => api.get('/campaigns/for-me').then(r => r.data?.data ?? []),
  })
  // 5 → «5», 2.5 → «2.50»: χωρίς άσκοπα δεκαδικά στο σήμα της έκπτωσης.
  const num = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(2))
  const value = (o: any) => o.discount_type === 'percent'
    ? t('care.offers.percent', { value: num(Number(o.discount_value)) })
    : t('care.offers.amount', { value: num(Number(o.discount_value)) })

  return (
    <Screen title={t('care.offers.title')} back onRefresh={() => refetch()} refreshing={isRefetching}>
      <Text style={s.intro}>{t('care.offers.intro')}</Text>
      {isLoading ? <SkeletonRows count={3} height={96} /> : offers.length === 0 ? (
        <EmptyState icon={Tag} title={t('care.offers.empty')} />
      ) : offers.map((o: any) => {
        const route = offerRoute(o.link)
        return (
          <Card key={o.id} style={s.card} onPress={route ? () => router.push(route as any) : undefined}>
            <View style={s.row}>
              <View style={s.badge}><Text style={s.badgeTxt} numberOfLines={1} adjustsFontSizeToFit>{value(o)}</Text></View>
              <View style={s.body}>
                {o.personal && (
                  <View style={s.personal}>
                    <Sparkles size={11} color="#E11D48" />
                    <Text style={s.personalTxt}>{t('care.offers.personal')}</Text>
                  </View>
                )}
                <Text style={s.title}>{o.title}</Text>
                {!!o.provider_name && <Text style={s.meta} numberOfLines={1}>{t('care.offers.from', { name: o.provider_name })}</Text>}
                {!!o.description && <Text style={s.desc} numberOfLines={2}>{o.description}</Text>}
                <Text style={s.metaLight}>
                  {[o.min_order ? t('care.offers.minOrder', { amount: Number(o.min_order).toFixed(2) }) : null,
                    t('care.offers.until', { date: fmtDateShort(String(o.ends_at), i18n.language) })].filter(Boolean).join(' · ')}
                </Text>
              </View>
              {route && <ChevronRight size={icon.sm} color={colors.textLight} />}
            </View>
          </Card>
        )
      })}
    </Screen>
  )
}

const s = StyleSheet.create({
  intro: { ...type.caption, color: colors.textMuted, marginBottom: space.md },
  card: { marginBottom: space.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  badge: { width: 72, height: 64, borderRadius: radius.lg, backgroundColor: colors.brandLight, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xs },
  badgeTxt: { ...type.emphasis, fontWeight: weight.bold, color: colors.brand },
  body: { flex: 1, minWidth: 0 },
  personal: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', backgroundColor: '#FFF1F2', borderRadius: radius.full, paddingHorizontal: space.sm, paddingVertical: 2, marginBottom: 2 },
  personalTxt: { ...type.caption, color: '#E11D48', fontWeight: weight.medium },
  title: { ...type.body, fontWeight: weight.semibold, color: colors.text },
  meta: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  desc: { ...type.caption, color: colors.text, marginTop: 2 },
  metaLight: { ...type.caption, color: colors.textLight, marginTop: 2 },
})

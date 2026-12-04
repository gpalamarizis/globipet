import { useCallback, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Wallet, Clock, AlertCircle, CheckCircle } from 'lucide-react-native'
import { api } from '../../src/lib/api'
import { Screen, Card, Badge, SkeletonRows } from '@/components/ui'
import { money } from '@/components/merchant'
import { colors, space, radius, type, weight, icon } from '@/theme'
import { fmtYmd } from '@/lib/dates'

/** Αποδόσεις — ίδιες με την καρτέλα «Αποδόσεις» του web (GET /provider/payouts). */
export default function ProviderPayouts() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [refreshing, setRefreshing] = useState(false)
  const { data, isLoading } = useQuery({
    queryKey: ['provider-payouts'],
    queryFn: () => api.get('/provider/payouts').then(r => r.data?.data as {
      lines: any[]; totals: { eligible: number; held: number; review: number }; history: any[]; hold_days: number
    }),
  })
  const onRefresh = useCallback(async () => {
    setRefreshing(true); await qc.invalidateQueries({ queryKey: ['provider-payouts'] }); setRefreshing(false)
  }, [qc])

  const paid = (data?.history ?? []).reduce((a, h) => a + (Number(h.amount) || 0), 0)
  const cards = [
    { label: t('merchant.payouts.eligible'), value: data?.totals.eligible, Icon: Wallet, bg: colors.success },
    { label: t('merchant.payouts.held'), value: data?.totals.held, Icon: Clock, bg: colors.warning },
    { label: t('merchant.payouts.review'), value: data?.totals.review, Icon: AlertCircle, bg: colors.danger },
    { label: t('merchant.payouts.paid'), value: paid, Icon: CheckCircle, bg: colors.info },
  ]
  const tone: Record<string, 'success' | 'warning' | 'danger'> = { eligible: 'success', held: 'warning', review: 'danger' }

  return (
    <Screen title={t('merchant.tabs.payouts')} onRefresh={onRefresh} refreshing={refreshing}>
      {isLoading || !data ? <SkeletonRows count={3} /> : <>
        <View style={s.grid}>
          {cards.map(c => (
            <View key={c.label} style={s.stat}>
              <View style={[s.statIcon, { backgroundColor: c.bg }]}><c.Icon size={icon.sm} color={colors.textOnDark} /></View>
              <Text style={s.statValue}>{money(c.value)}</Text>
              <Text style={s.statLabel} numberOfLines={1}>{c.label}</Text>
            </View>
          ))}
        </View>
        <Text style={s.note}>{t('merchant.payouts.holdNote', { days: data.hold_days })}</Text>

        <Card style={{ marginBottom: space.md }}>
          <Text style={s.cardTitle}>{t('merchant.payouts.pending')}</Text>
          {data.lines.length === 0 ? <Text style={s.meta}>{t('merchant.payouts.empty')}</Text> :
            data.lines.map((l, i) => (
              <View key={`${l.source_type}:${l.source_id}`} style={[s.row, i > 0 && s.rowBorder]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.txt} numberOfLines={1}>{t(`merchant.payouts.src_${l.source_type}`)} {l.label}</Text>
                  <Text style={s.meta}>
                    {l.state === 'held'
                      ? (l.available_at ? t('merchant.payouts.availableOn', { date: fmtYmd(l.available_at, i18n.language) }) : t('merchant.payouts.waitingShipment'))
                      : fmtYmd(l.date, i18n.language)}
                  </Text>
                </View>
                <Badge label={t(`merchant.payouts.${l.state}`)} tone={tone[l.state]} />
                <Text style={s.amount}>{money(l.amount)}</Text>
              </View>
            ))}
        </Card>

        <Card>
          <Text style={s.cardTitle}>{t('merchant.payouts.history')}</Text>
          {data.history.length === 0 ? <Text style={s.meta}>{t('merchant.payouts.noHistory')}</Text> :
            data.history.map((h, i) => (
              <View key={h.id} style={[s.row, i > 0 && s.rowBorder]}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.txt}>{fmtYmd(h.paid_at, i18n.language)}</Text>
                  <Text style={s.meta} numberOfLines={1}>{t('merchant.payouts.reference')}: {h.reference} · {t('merchant.payouts.items', { count: h.item_count })}</Text>
                </View>
                <Text style={[s.amount, { color: colors.success }]}>{money(h.amount)}</Text>
              </View>
            ))}
        </Card>
      </>}
    </Screen>
  )
}

const s = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginBottom: space.sm },
  stat: { width: '48.5%', backgroundColor: colors.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.borderLight, padding: space.md },
  statIcon: { width: 32, height: 32, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', marginBottom: space.sm },
  statValue: { fontSize: 20, lineHeight: 26, fontWeight: weight.bold, color: colors.text },
  statLabel: { ...type.caption, color: colors.textMuted },
  note: { ...type.caption, color: colors.textMuted, marginBottom: space.md },
  cardTitle: { ...type.body, fontWeight: weight.semibold, color: colors.text, marginBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.sm },
  rowBorder: { borderTopWidth: 1, borderTopColor: colors.borderLight },
  txt: { ...type.body, color: colors.text },
  meta: { ...type.caption, color: colors.textMuted },
  amount: { ...type.body, fontWeight: weight.semibold, color: colors.text, minWidth: 72, textAlign: 'right' },
})

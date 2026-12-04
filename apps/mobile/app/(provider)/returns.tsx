import { useCallback, useState } from 'react'
import { View, Text, StyleSheet, Alert } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, Check, X, Banknote } from 'lucide-react-native'
import { api } from '../../src/lib/api'
import { Screen, Card, Badge, Button, Input, EmptyState, SkeletonRows } from '@/components/ui'
import { Chips } from '@/components/Chips'
import { money } from '@/components/merchant'
import { colors, space, type, weight } from '@/theme'
import { fmtYmd } from '@/lib/dates'

type Filter = 'open' | 'all'
const TONE: Record<string, 'warning' | 'info' | 'success' | 'neutral' | 'danger'> = {
  requested: 'warning', approved: 'info', refund_pending: 'info', refunded: 'success', rejected: 'neutral', cancelled: 'neutral',
}

/**
 * Αιτήματα επιστροφής προϊόντων του εμπόρου — ίδιο με την καρτέλα
 * «Επιστροφές» του web (GET /returns/provider, POST /returns/:id/approve|reject|refund).
 */
export default function ProviderReturns() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [filter, setFilter] = useState<Filter>('open')
  const [acting, setActing] = useState<{ id: string; kind: 'approve' | 'reject' } | null>(null)
  const [note, setNote] = useState('')
  const [refreshing, setRefreshing] = useState(false)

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
  const onErr = (e: any) => Alert.alert(t('common.error'), e?.response?.data?.message || e?.message || t('common.something_wrong'))
  const decide = useMutation({
    mutationFn: (v: { id: string; kind: 'approve' | 'reject'; note: string }) => api.post(`/returns/${v.id}/${v.kind}`, { note: v.note }),
    onSuccess: () => { done(); Alert.alert(t('merchant.orders.updated')) },
    onError: onErr,
  })
  const refund = useMutation({
    mutationFn: (id: string) => api.post(`/returns/${id}/refund`).then(r => r.data?.data),
    onSuccess: (d: any) => {
      done()
      Alert.alert(d?.status === 'refunded' ? t('merchant.returns.merchant.refunded', { amount: money(d.amount) }) : (d?.message || t('merchant.returns.merchant.pending')))
    },
    onError: onErr,
  })

  const onRefresh = useCallback(async () => {
    setRefreshing(true); await qc.invalidateQueries({ queryKey: ['provider-returns'] }); setRefreshing(false)
  }, [qc])

  const options: { value: Filter; label: string }[] = [
    { value: 'open', label: openN ? `${t('merchant.returns.merchant.filterOpen')} (${openN})` : t('merchant.returns.merchant.filterOpen') },
    { value: 'all', label: t('merchant.returns.merchant.filterAll') },
  ]

  return (
    <Screen title={t('merchant.returns.tab')} onRefresh={onRefresh} refreshing={refreshing}>
      <Chips options={options} value={filter} onChange={setFilter} />
      <Text style={s.hint}>{t('merchant.returns.merchant.hold')}</Text>
      {isLoading ? <SkeletonRows count={3} /> :
        rows.length === 0 ? <EmptyState icon={RotateCcw} title={t('merchant.returns.merchant.empty')} /> :
        rows.map(r => {
          const canDecide = r.status === 'requested'
          const canRefund = r.status === 'requested' || r.status === 'approved'
          return (
            <Card key={r.id} style={{ marginBottom: space.md }}>
              <View style={s.head}>
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{t('merchant.orders.order')} #{r.order_id.slice(0, 8)}</Text>
                  <Text style={s.meta}>{t('merchant.returns.merchant.requestedOn', { date: fmtYmd(r.created_at, i18n.language) })}</Text>
                  <Text style={s.meta}>{t('merchant.returns.merchant.customer')}: {r.customer_name}</Text>
                </View>
                <Badge label={t(`merchant.returns.merchant.st_${r.status}`)} tone={TONE[r.status] ?? 'neutral'} />
              </View>

              <Text style={s.section}>{t('merchant.returns.reason')}</Text>
              <Text style={s.txt}>{t(`merchant.returns.reasons.${r.reason}`, { defaultValue: r.reason })}</Text>
              {!!r.details && <Text style={s.meta}>{r.details}</Text>}
              {!!r.merchant_note && <Text style={s.meta}>{t('merchant.returns.merchantNote')}: {r.merchant_note}</Text>}

              <Text style={s.section}>{t('merchant.orders.items')}</Text>
              {(r.items || []).map((i: any, k: number) => (
                <Text key={k} style={s.txt} numberOfLines={2}>{i.name} ×{i.quantity}</Text>
              ))}
              <View style={s.money}>
                <Text style={s.strong}>{t('merchant.returns.merchant.amount')}</Text>
                <Text style={s.strong}>{money(r.refund_amount ?? r.amount)}</Text>
              </View>

              {acting && acting.id === r.id ? (
                <View style={{ marginTop: space.md }}>
                  <Input label={acting.kind === 'approve' ? t('merchant.returns.merchant.approveNote') : t('merchant.returns.merchant.rejectNote')}
                    value={note} onChangeText={setNote} multiline maxLength={2000} />
                  <View style={s.actions}>
                    <Button label={t('merchant.orders.cancel')} variant="secondary" onPress={() => { setActing(null); setNote('') }} style={s.btn} />
                    <Button label={t('merchant.returns.merchant.send')} loading={decide.isPending}
                      disabled={acting.kind === 'reject' && !note.trim()}
                      onPress={() => decide.mutate({ id: r.id, kind: acting.kind, note: note.trim() })} style={s.btn} />
                  </View>
                </View>
              ) : (canDecide || canRefund) && (
                <View style={[s.actions, s.wrap, { marginTop: space.md }]}>
                  {canDecide && (
                    <Button label={t('merchant.returns.merchant.reject')} variant="secondary" icon={<X size={16} color={colors.danger} />}
                      onPress={() => { setActing({ id: r.id, kind: 'reject' }); setNote('') }} style={s.btn} />
                  )}
                  {canDecide && (
                    <Button label={t('merchant.returns.merchant.approve')} variant="secondary" icon={<Check size={16} color={colors.text} />}
                      onPress={() => { setActing({ id: r.id, kind: 'approve' }); setNote('') }} style={s.btn} />
                  )}
                  {canRefund && (
                    <Button label={t('merchant.returns.merchant.refund')} icon={<Banknote size={16} color={colors.textOnDark} />}
                      loading={refund.isPending} style={s.btnFull}
                      onPress={() => Alert.alert(t('merchant.returns.merchant.refund'), t('merchant.returns.merchant.confirmRefund', { amount: money(r.amount) }), [
                        { text: t('common.cancel'), style: 'cancel' },
                        { text: t('common.yes'), onPress: () => refund.mutate(r.id) },
                      ])} />
                  )}
                </View>
              )}
            </Card>
          )
        })}
    </Screen>
  )
}

const s = StyleSheet.create({
  hint: { ...type.caption, color: colors.textMuted, marginBottom: space.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, marginBottom: space.sm },
  title: { ...type.body, color: colors.text, fontWeight: weight.semibold },
  meta: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  section: { ...type.caption, color: colors.textMuted, fontWeight: weight.semibold, marginTop: space.md, marginBottom: space.xs },
  strong: { ...type.body, color: colors.text, fontWeight: weight.semibold },
  txt: { ...type.body, color: colors.text, flexShrink: 1 },
  money: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, marginTop: space.sm },
  actions: { flexDirection: 'row', gap: space.sm },
  wrap: { flexWrap: 'wrap' },
  btn: { flex: 1 },
  btnFull: { flexBasis: '100%' },
})

import { useCallback, useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Linking, Alert } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Package, MapPin, Phone, Truck, CheckCircle, AlertCircle, Ban } from 'lucide-react-native'
import { api } from '../../src/lib/api'
import { Screen, Card, Badge, Button, Input, EmptyState, SkeletonRows } from '@/components/ui'
import { Chips } from '@/components/Chips'
import { money } from '@/components/merchant'
import { colors, space, radius, type, weight, icon } from '@/theme'
import { fmtYmd } from '@/lib/dates'

type Filter = 'open' | 'shipped' | 'delivered' | 'all'
const TONE: Record<string, 'warning' | 'info' | 'success' | 'neutral'> = {
  pending: 'warning', processing: 'info', shipped: 'info', delivered: 'success', cancelled: 'neutral',
}

/**
 * Παραγγελίες προϊόντων του εμπόρου — ίδιες με την καρτέλα «Παραγγελίες» του web
 * (GET/PATCH /provider/orders). Μόνο οι δικές του γραμμές, με τη διεύθυνση αποστολής.
 */
export default function ProviderOrders() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [filter, setFilter] = useState<Filter>('open')
  const [shipping, setShipping] = useState<string | null>(null)
  const [carrier, setCarrier] = useState('')
  const [tracking, setTracking] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  // «Μη διαθέσιμο» — ίδιο με το web.
  const [unavail, setUnavail] = useState<string | null>(null)
  const [reason, setReason] = useState('')

  const { data, isLoading } = useQuery({
    queryKey: ['provider-orders', filter],
    queryFn: () => api.get('/provider/orders', { params: filter === 'all' ? {} : { status: filter } }).then(r => r.data as { data: any[]; counts: Record<string, number> }),
  })
  const rows = data?.data ?? []
  const counts = data?.counts ?? {}

  const update = useMutation({
    mutationFn: (v: { id: string; status: string; carrier?: string; tracking_number?: string }) => api.patch(`/provider/orders/${v.id}`, v),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['provider-orders'] })
      qc.invalidateQueries({ queryKey: ['provider-payouts'] })
      setShipping(null); setCarrier(''); setTracking('')
      Alert.alert(t('merchant.orders.updated'))
    },
    onError: (e: any) => Alert.alert(t('common.error'), e?.response?.data?.message || t('common.something_wrong')),
  })

  const markUnavailable = useMutation({
    mutationFn: (v: { id: string; reason: string }) =>
      api.post(`/provider/orders/${v.id}/unavailable`, { reason: v.reason }).then(r => r.data?.data),
    onSuccess: (d: any) => {
      qc.invalidateQueries({ queryKey: ['provider-orders'] })
      qc.invalidateQueries({ queryKey: ['provider-payouts'] })
      setUnavail(null); setReason('')
      Alert.alert(d?.refunded ? t('merchant.orders.unavailableDone', { amount: money(d.amount) }) : t('merchant.orders.unavailableAdmin'))
    },
    onError: (e: any) => Alert.alert(t('common.error'), e?.response?.data?.message || e?.message || t('common.something_wrong')),
  })

  const onRefresh = useCallback(async () => {
    setRefreshing(true); await qc.invalidateQueries({ queryKey: ['provider-orders'] }); setRefreshing(false)
  }, [qc])

  const withN = (label: string, n?: number) => (n ? `${label} (${n})` : label)
  const options: { value: Filter; label: string }[] = [
    { value: 'open', label: withN(t('merchant.orders.filterOpen'), (counts.pending ?? 0) + (counts.processing ?? 0)) },
    { value: 'shipped', label: withN(t('merchant.orders.filterShipped'), counts.shipped) },
    { value: 'delivered', label: withN(t('merchant.orders.filterDelivered'), counts.delivered) },
    { value: 'all', label: t('merchant.orders.filterAll') },
  ]

  return (
    <Screen title={t('merchant.tabs.orders')} onRefresh={onRefresh} refreshing={refreshing}>
      <Chips options={options} value={filter} onChange={setFilter} />
      {isLoading ? <SkeletonRows count={3} /> :
        rows.length === 0 ? <EmptyState icon={Package} title={t('merchant.orders.empty')} /> :
        rows.map(r => {
          const a = r.shipping_address || {}
          const refunded = r.payment_status === 'refunded'
          const partial = r.payment_status === 'partially_refunded'
          const open = !refunded && (r.status === 'pending' || r.status === 'processing')
          return (
            <Card key={r.id} style={{ marginBottom: space.md }}>
              <View style={s.head}>
                <View style={{ flex: 1 }}>
                  <Text style={s.title}>{t('merchant.orders.order')} #{r.order_id.slice(0, 8)}</Text>
                  <Text style={s.meta}>{fmtYmd(r.order_created_at, i18n.language)}</Text>
                </View>
                <Badge label={t(`merchant.orders.st_${r.status}`)} tone={TONE[r.status] ?? 'neutral'} />
              </View>

              {(refunded || partial) && (
                <View style={s.alert}>
                  <AlertCircle size={icon.sm} color={colors.danger} />
                  <Text style={s.alertTxt}>{refunded ? t('merchant.orders.refunded') : t('merchant.orders.review')}</Text>
                </View>
              )}

              <Text style={s.section}>{t('merchant.orders.address')}</Text>
              <Text style={s.strong}>{r.customer_name}</Text>
              <View style={s.line}><MapPin size={14} color={colors.textLight} />
                <Text style={s.txt}>{[a.street, [a.postal_code, a.city].filter(Boolean).join(' ')].filter(Boolean).join(', ')}</Text></View>
              {!!a.phone && (
                <TouchableOpacity style={s.line} onPress={() => Linking.openURL(`tel:${a.phone}`).catch(() => {})}>
                  <Phone size={14} color={colors.textLight} /><Text style={[s.txt, { color: colors.brand }]}>{a.phone}</Text>
                </TouchableOpacity>
              )}
              {!!a.shipping_method && <Text style={s.meta}>{t('merchant.orders.method')}: {String(a.shipping_method).toUpperCase()}</Text>}
              {!!a.notes && <Text style={s.meta}>{t('merchant.orders.notes')}: {a.notes}</Text>}
              {!!r.carrier && <View style={s.line}><Truck size={14} color={colors.textLight} /><Text style={s.txt}>{r.carrier}{r.tracking_number ? ` · ${r.tracking_number}` : ''}</Text></View>}

              <Text style={s.section}>{t('merchant.orders.items')}</Text>
              {(r.items || []).map((i: any, k: number) => (
                <View key={k} style={s.money}>
                  <Text style={[s.txt, { flex: 1 }]} numberOfLines={2}>{i.name} ×{i.quantity}</Text>
                  <Text style={s.txt}>{money(i.price * i.quantity - (i.discount || 0))}</Text>
                </View>
              ))}
              <View style={s.divider} />
              <View style={s.money}><Text style={s.meta}>{t('merchant.orders.subtotal')}</Text><Text style={s.meta}>{money(r.subtotal)}</Text></View>
              <View style={s.money}><Text style={s.meta}>{t('merchant.orders.shippingFee')}</Text><Text style={s.meta}>{money(r.shipping_cost)}</Text></View>
              <View style={s.money}><Text style={s.meta}>{t('merchant.orders.fee')}</Text><Text style={s.meta}>−{money(r.platform_fee)}</Text></View>
              <View style={s.money}><Text style={s.strong}>{t('merchant.orders.yourPayout')}</Text><Text style={[s.strong, { color: colors.success }]}>{money(r.provider_payout)}</Text></View>

              {open && unavail === r.id && (
                <View style={s.unavail}>
                  <Text style={s.strong}>{t('merchant.orders.unavailableTitle')}</Text>
                  <Text style={[s.meta, { marginBottom: space.sm }]}>
                    {t('merchant.orders.unavailableHint', { amount: money(Number(r.subtotal || 0) + Number(r.shipping_cost || 0)) })}
                  </Text>
                  <Input label={t('merchant.orders.unavailableReason')} value={reason} onChangeText={setReason} maxLength={500} />
                  <View style={s.actions}>
                    <Button label={t('merchant.orders.cancel')} variant="secondary" onPress={() => { setUnavail(null); setReason('') }} style={s.actionBtn} />
                    <Button label={t('merchant.orders.unavailableConfirm')} variant="danger" loading={markUnavailable.isPending}
                      onPress={() => markUnavailable.mutate({ id: r.id, reason: reason.trim() })} style={s.actionBtn} />
                  </View>
                </View>
              )}

              {!refunded && r.status !== 'delivered' && r.status !== 'cancelled' && unavail !== r.id && (
                shipping === r.id ? (
                  <View style={{ marginTop: space.md }}>
                    <Input label={t('merchant.orders.carrier')} value={carrier} onChangeText={setCarrier} placeholder="ACS, ΕΛΤΑ Courier, BOX NOW…" />
                    <Input label={t('merchant.orders.tracking')} value={tracking} onChangeText={setTracking} autoCapitalize="characters" />
                    <View style={s.actions}>
                      <Button label={t('merchant.orders.cancel')} variant="secondary" onPress={() => setShipping(null)} style={s.actionBtn} />
                      <Button label={t('merchant.orders.confirmShip')} disabled={!carrier.trim()} loading={update.isPending}
                        onPress={() => update.mutate({ id: r.id, status: 'shipped', carrier: carrier.trim(), tracking_number: tracking.trim() || undefined })} style={s.actionBtn} />
                    </View>
                  </View>
                ) : (
                  <View style={[s.actions, s.wrap, { marginTop: space.md }]}>
                    {open && (
                      <Button label={t('merchant.orders.unavailable')} variant="secondary" icon={<Ban size={16} color={colors.danger} />}
                        onPress={() => { setUnavail(r.id); setReason(''); setShipping(null) }} style={s.actionBtnFull} />
                    )}
                    {r.status === 'pending' && (
                      <Button label={t('merchant.orders.markProcessing')} variant="secondary" disabled={update.isPending}
                        onPress={() => update.mutate({ id: r.id, status: 'processing' })} style={s.actionBtn} />
                    )}
                    {open && !partial && (
                      <Button label={t('merchant.orders.markShipped')} icon={<Truck size={16} color={colors.textOnDark} />}
                        onPress={() => { setShipping(r.id); setCarrier(''); setTracking('') }} style={s.actionBtn} />
                    )}
                    {r.status === 'shipped' && (
                      <Button label={t('merchant.orders.markDelivered')} icon={<CheckCircle size={16} color={colors.textOnDark} />}
                        loading={update.isPending} onPress={() => update.mutate({ id: r.id, status: 'delivered' })} style={s.actionBtn} />
                    )}
                  </View>
                )
              )}
            </Card>
          )
        })}
    </Screen>
  )
}

const s = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: space.sm, marginBottom: space.sm },
  title: { ...type.body, color: colors.text, fontWeight: weight.semibold },
  meta: { ...type.caption, color: colors.textMuted, marginTop: 2 },
  section: { ...type.caption, color: colors.textMuted, fontWeight: weight.semibold, marginTop: space.md, marginBottom: space.xs },
  strong: { ...type.body, color: colors.text, fontWeight: weight.semibold },
  txt: { ...type.body, color: colors.text, flexShrink: 1 },
  line: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: 2 },
  money: { flexDirection: 'row', justifyContent: 'space-between', gap: space.sm, marginTop: 2 },
  divider: { height: 1, backgroundColor: colors.borderLight, marginVertical: space.sm },
  alert: { flexDirection: 'row', gap: space.xs, alignItems: 'flex-start', backgroundColor: colors.dangerBg, borderRadius: radius.md, padding: space.sm, marginBottom: space.xs },
  alertTxt: { ...type.caption, color: colors.danger, flex: 1 },
  actions: { flexDirection: 'row', gap: space.sm },
  actionBtn: { flex: 1 },
  wrap: { flexWrap: 'wrap' },
  actionBtnFull: { flexBasis: '100%' },
  unavail: { marginTop: space.md, padding: space.md, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.dangerBg, backgroundColor: '#FEF7F7' },
})

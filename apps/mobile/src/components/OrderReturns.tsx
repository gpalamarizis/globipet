import { useState } from 'react'
import { View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { RotateCcw, X } from 'lucide-react-native'
import { api } from '@/lib/api'
import { Button } from '@/components/ui'
import { fmtDateShort } from '@/lib/dates'
import { colors, space, radius, type, weight, icon } from '@/theme'

const REASONS = ['changed_mind', 'defective', 'damaged', 'wrong_item', 'not_as_described', 'other'] as const
const TONE: Record<string, [string, string]> = {
  requested: [colors.warningBg, '#92400E'], approved: [colors.infoBg, '#1E40AF'], rejected: [colors.dangerBg, '#991B1B'],
  refunded: [colors.successBg, '#065F46'], refund_pending: [colors.infoBg, '#1E40AF'], cancelled: [colors.surfaceAlt, colors.textMuted],
}
const money = (n: number) => `€${(Number(n) || 0).toFixed(2)}`

/**
 * Υπαναχώρηση / επιστροφή προϊόντος ανά αποστολή — ίδιο με το web
 * (components/features/marketplace/OrderReturns): POST /returns, POST /returns/:id/cancel.
 */
export function OrderReturns({ order }: { order: any }) {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const [open, setOpen] = useState<any | null>(null)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')

  const shipments: any[] = (Array.isArray(order.shipments) ? order.shipments : [])
    .filter((sh: any) => sh.can_return || sh.return_request)
  const paidOk = ['paid', 'partially_refunded'].includes(order.payment_status)

  const submit = useMutation({
    mutationFn: () => api.post('/returns', { shipment_id: open.id, reason, details: details.trim() || undefined }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-orders'] })
      setOpen(null); setReason(''); setDetails('')
      Alert.alert(t('merchant.returns.submitted'))
    },
    onError: (e: any) => Alert.alert(t('common.error'), e?.response?.data?.message || e?.message || t('common.something_wrong')),
  })
  const cancel = useMutation({
    mutationFn: (id: string) => api.post(`/returns/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['my-orders'] }),
    onError: (e: any) => Alert.alert(t('common.error'), e?.response?.data?.message || e?.message || t('common.something_wrong')),
  })

  if (!shipments.length) return null
  const amountOf = (sh: any) => Number(sh.subtotal || 0) + Number(sh.shipping_cost || 0)
  const fd = (d?: string | null) => (d ? fmtDateShort(String(d), i18n.language) : '')

  return (
    <View style={s.wrap}>
      {shipments.map((sh: any) => {
        const rr = sh.return_request
        const showStatus = rr && rr.status !== 'cancelled'
        const [bg, fg] = TONE[rr?.status] ?? TONE.cancelled
        return (
          <View key={sh.id} style={{ gap: space.xs }}>
            {showStatus && (
              <View style={[s.status, { backgroundColor: bg }]}>
                <View style={s.statusHead}>
                  <RotateCcw size={13} color={fg} />
                  <Text style={[s.statusTxt, { color: fg }]}>
                    {sh.seller_name ? `${sh.seller_name}: ` : ''}{t(`merchant.returns.st.${rr.status}`, { amount: money(rr.refund_amount ?? amountOf(sh)) })}
                  </Text>
                </View>
                {!!rr.merchant_note && <Text style={[s.note, { color: fg }]}>{t('merchant.returns.merchantNote')}: {rr.merchant_note}</Text>}
                {['requested', 'approved'].includes(rr.status) && (
                  <TouchableOpacity onPress={() => cancel.mutate(rr.id)} disabled={cancel.isPending} hitSlop={8}>
                    <Text style={[s.link, { color: fg }]}>{t('merchant.returns.cancelReq')}</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}
            {sh.can_return && paidOk && (
              <View style={s.row}>
                <Text style={s.deadline} numberOfLines={2}>
                  {sh.seller_name ? `${sh.seller_name} · ` : ''}{t('merchant.returns.deadline', { date: fd(sh.return_deadline) })}
                </Text>
                <TouchableOpacity style={s.reqBtn} activeOpacity={0.8} onPress={() => { setOpen(sh); setReason(''); setDetails('') }}>
                  <RotateCcw size={14} color={colors.brand} />
                  <Text style={s.reqTxt}>{t('merchant.returns.request')}</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )
      })}

      <Modal visible={!!open} transparent animationType="slide" onRequestClose={() => setOpen(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.backdrop}>
          <View style={s.sheet}>
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>{t('merchant.returns.title')}</Text>
              <TouchableOpacity onPress={() => setOpen(null)} hitSlop={10}><X size={icon.md} color={colors.textMuted} /></TouchableOpacity>
            </View>
            {open && (
              <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: space.lg }}>
                <Text style={s.intro}>{t('merchant.returns.intro', { date: fd(open.return_deadline), amount: money(amountOf(open)) })}</Text>
                {(open.items || []).map((i: any, k: number) => (
                  <Text key={k} style={s.item} numberOfLines={1}>{i.name} ×{i.quantity}</Text>
                ))}
                <Text style={s.label}>{t('merchant.returns.reason')}</Text>
                <View style={s.chips}>
                  {REASONS.map(r => (
                    <TouchableOpacity key={r} onPress={() => setReason(r)} activeOpacity={0.8}
                      style={[s.chip, reason === r && s.chipOn]}>
                      <Text style={[s.chipTxt, reason === r && s.chipTxtOn]}>{t(`merchant.returns.reasons.${r}`)}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <Text style={s.label}>{t('merchant.returns.details')}</Text>
                <TextInput value={details} onChangeText={setDetails} multiline maxLength={2000}
                  placeholder={t('merchant.returns.detailsPh')} placeholderTextColor={colors.textLight} style={s.input} />
                <Button label={t('merchant.returns.submit')} full loading={submit.isPending}
                  disabled={!reason || (reason === 'other' && !details.trim())}
                  onPress={() => submit.mutate()} style={{ marginTop: space.md }} />
              </ScrollView>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  )
}

const s = StyleSheet.create({
  wrap: { marginTop: space.sm, gap: space.sm },
  status: { borderRadius: radius.md, padding: space.sm },
  statusHead: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  statusTxt: { ...type.caption, fontWeight: weight.semibold, flexShrink: 1 },
  note: { ...type.caption, marginTop: 2 },
  link: { ...type.caption, textDecorationLine: 'underline', marginTop: space.xs },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  deadline: { ...type.caption, color: colors.textMuted, flex: 1 },
  reqBtn: {
    flexDirection: 'row', alignItems: 'center', gap: space.xs, paddingHorizontal: space.md, paddingVertical: space.sm,
    borderRadius: radius.full, borderWidth: 1, borderColor: colors.brandTint, backgroundColor: colors.brandLight,
  },
  reqTxt: { ...type.caption, fontWeight: weight.semibold, color: colors.brand },
  backdrop: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: space.lg, maxHeight: '85%' },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: space.md },
  sheetTitle: { ...type.section, fontWeight: weight.bold, color: colors.text },
  intro: { ...type.body, color: colors.textMuted, marginBottom: space.sm },
  item: { ...type.caption, color: colors.text },
  label: { ...type.caption, fontWeight: weight.semibold, color: colors.textMuted, marginTop: space.md, marginBottom: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: { paddingHorizontal: space.md, paddingVertical: space.sm - 2, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  chipOn: { backgroundColor: colors.navy, borderColor: colors.navy },
  chipTxt: { ...type.caption, color: colors.textMuted },
  chipTxtOn: { color: colors.textOnDark },
  input: {
    minHeight: 80, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: space.md,
    ...type.body, color: colors.text, textAlignVertical: 'top',
  },
})

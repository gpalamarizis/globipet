import { useEffect, useState } from 'react'
import { View, Text, StyleSheet, Alert, TouchableOpacity, Switch } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../src/lib/api'
import { Screen, Card, Button, Input, Loading, SectionHeader } from '@/components/ui'
import { Chips } from '@/components/Chips'
import { MerchantStatusCard, useMerchantProfile } from '@/components/merchant'
import { colors, space, type, weight } from '@/theme'
import { fmtYmd } from '@/lib/dates'

const EMPTY = {
  entity_type: 'company', legal_name: '', trade_name: '', vat_number: '', tax_office: '', gemi_number: '',
  legal_rep_name: '', address_street: '', address_city: '', address_postal: '', address_country: 'GR',
  support_email: '', support_phone: '', iban: '', account_holder: '',
}
type Form = typeof EMPTY

/** Στοιχεία εμπόρου — ίδια με την καρτέλα «Στοιχεία εμπόρου» του web (PUT /provider/merchant-profile). */
export default function MerchantDetails() {
  const { t, i18n } = useTranslation()
  const router = useRouter()
  const qc = useQueryClient()
  const { data, isLoading } = useMerchantProfile()
  const [form, setForm] = useState<Form>(EMPTY)
  const [accept, setAccept] = useState(false)
  const [errField, setErrField] = useState<string | null>(null)
  const [errMsg, setErrMsg] = useState<string | undefined>(undefined)

  useEffect(() => {
    const p = data?.data
    if (!p) return
    setForm(Object.fromEntries(Object.keys(EMPTY).map(k => [k, p[k] ?? (EMPTY as any)[k]])) as Form)
  }, [data?.data])

  const current = !!data?.data?.agreement_current
  const save = useMutation({
    mutationFn: () => api.put('/provider/merchant-profile', { ...form, accept_agreement: accept || undefined }),
    onSuccess: () => {
      setErrField(null); setErrMsg(undefined); setAccept(false)
      qc.invalidateQueries({ queryKey: ['merchant-profile'] })
      Alert.alert(t('merchant.form.saved'))
    },
    onError: (e: any) => {
      setErrField(e?.response?.data?.field ?? null)
      setErrMsg(e?.response?.data?.message)
      Alert.alert(t('common.error'), e?.response?.data?.message || t('common.something_wrong'))
    },
  })

  if (isLoading) return <Screen title={t('merchant.tabs.details')}><Loading /></Screen>

  const set = (k: keyof Form) => (v: string) => setForm(f => ({ ...f, [k]: v }))
  const err = (k: keyof Form) => (errField === k ? errMsg : undefined)
  const isCompany = form.entity_type === 'company'

  return (
    <Screen title={t('merchant.tabs.details')}>
      <MerchantStatusCard />
      <Text style={s.intro}>{t('merchant.form.intro')}</Text>

      <Card style={s.card}>
        <Chips label={t('merchant.form.entityType')} value={form.entity_type as 'company' | 'individual'}
          onChange={set('entity_type')}
          options={[{ value: 'company', label: t('merchant.form.company') }, { value: 'individual', label: t('merchant.form.individual') }]} />
        <Input label={t('merchant.form.legalName')} value={form.legal_name} onChangeText={set('legal_name')} error={err('legal_name')} />
        <Input label={t('merchant.form.tradeName')} value={form.trade_name} onChangeText={set('trade_name')} />
        <Input label={t('merchant.form.vat')} value={form.vat_number} onChangeText={set('vat_number')} keyboardType="number-pad" error={err('vat_number')} />
        <Input label={t('merchant.form.taxOffice')} value={form.tax_office} onChangeText={set('tax_office')} />
        <Input label={t('merchant.form.gemi')} value={form.gemi_number} onChangeText={set('gemi_number')} keyboardType="number-pad" error={err('gemi_number')} />
        {isCompany && <Input label={t('merchant.form.legalRep')} value={form.legal_rep_name} onChangeText={set('legal_rep_name')} error={err('legal_rep_name')} style={{ marginBottom: 0 }} />}
      </Card>

      <SectionHeader title={t('merchant.form.sectionAddress')} />
      <Card style={s.card}>
        <Input label={t('merchant.form.street')} value={form.address_street} onChangeText={set('address_street')} error={err('address_street')} />
        <View style={s.row}>
          <Input label={t('merchant.form.city')} value={form.address_city} onChangeText={set('address_city')} error={err('address_city')} style={{ flex: 2 }} />
          <Input label={t('merchant.form.postal')} value={form.address_postal} onChangeText={set('address_postal')} keyboardType="number-pad" error={err('address_postal')} style={{ flex: 1 }} />
        </View>
        <Input label={t('merchant.form.country')} value={form.address_country} onChangeText={v => set('address_country')(v.toUpperCase())} maxLength={2} autoCapitalize="characters" style={{ marginBottom: 0 }} />
      </Card>

      <SectionHeader title={t('merchant.form.sectionContact')} />
      <Card style={s.card}>
        <Input label={t('merchant.form.supportEmail')} value={form.support_email} onChangeText={set('support_email')} keyboardType="email-address" autoCapitalize="none" error={err('support_email')} />
        <Input label={t('merchant.form.supportPhone')} value={form.support_phone} onChangeText={set('support_phone')} keyboardType="phone-pad" style={{ marginBottom: 0 }} />
      </Card>

      <SectionHeader title={t('merchant.form.sectionBank')} />
      <Card style={s.card}>
        <Input label={t('merchant.form.iban')} value={form.iban} onChangeText={set('iban')} autoCapitalize="characters" placeholder="GR00 0000 0000 0000 0000 0000 000" error={err('iban')} />
        <Input label={t('merchant.form.holder')} value={form.account_holder} onChangeText={set('account_holder')} error={err('account_holder')} style={{ marginBottom: 0 }} />
      </Card>

      {current ? (
        <Text style={s.accepted}>{t('merchant.form.agreementAccepted', { date: fmtYmd(data?.data?.agreement_accepted_at, i18n.language) })}</Text>
      ) : (
        <View style={[s.agree, errField === 'accept_agreement' && { borderColor: colors.danger }]}>
          <Switch value={accept} onValueChange={setAccept} trackColor={{ true: colors.brand, false: colors.border }} />
          <Text style={s.agreeTxt}>{t('merchant.form.agreement')}</Text>
        </View>
      )}
      <TouchableOpacity onPress={() => router.push('/merchant-agreement' as any)} hitSlop={8}>
        <Text style={s.link}>{t('merchant.form.agreementLink')}</Text>
      </TouchableOpacity>

      <Button label={t('merchant.form.save')} full loading={save.isPending} disabled={!current && !accept}
        onPress={() => save.mutate()} style={{ marginTop: space.lg }} />
    </Screen>
  )
}

const s = StyleSheet.create({
  intro: { ...type.caption, color: colors.textMuted, marginBottom: space.md },
  card: { marginBottom: space.md },
  row: { flexDirection: 'row', gap: space.sm },
  agree: { flexDirection: 'row', alignItems: 'center', gap: space.md, borderWidth: 1, borderColor: colors.borderLight, borderRadius: 12, padding: space.md, backgroundColor: colors.surface },
  agreeTxt: { ...type.body, color: colors.text, flex: 1 },
  accepted: { ...type.caption, color: colors.success, fontWeight: weight.semibold },
  link: { ...type.caption, color: colors.brand, textDecorationLine: 'underline', marginTop: space.sm },
})

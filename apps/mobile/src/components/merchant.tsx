import { View, Text, StyleSheet, Linking, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle, AlertCircle, Store, Mail, Phone } from 'lucide-react-native'
import { api } from '../lib/api'
import { Button } from '@/components/ui'
import { colors, space, radius, type, weight, icon } from '@/theme'

/**
 * Marketplace — κοινά κομμάτια του κινητού (ίδια με το web,
 * apps/web/src/components/features/merchant/*).
 */

export type SellerStatus = {
  is_provider: boolean
  is_verified: boolean
  has_profile: boolean
  agreement_current: boolean
  can_sell: boolean
}

/** Στοιχεία εμπόρου + αν μπορεί να πουλά (GET /provider/merchant-profile). */
export function useMerchantProfile(enabled = true) {
  return useQuery({
    queryKey: ['merchant-profile'],
    queryFn: () => api.get('/provider/merchant-profile').then(r => r.data as { data: any | null; status: SellerStatus }),
    enabled,
  })
}

export const money = (n: number | null | undefined) => `€${(Number(n) || 0).toFixed(2)}`

/** Αν τα προϊόντα του εμπόρου εμφανίζονται — και αν όχι, τι λείπει. */
export function MerchantStatusCard({ onComplete }: { onComplete?: () => void }) {
  const { t } = useTranslation()
  const { data } = useMerchantProfile()
  if (!data) return null
  const st = data.status
  if (st.can_sell) {
    return (
      <View style={[s.banner, s.ok]}>
        <CheckCircle size={icon.sm} color="#047857" />
        <Text style={[s.bannerTxt, { color: '#047857' }]}>{t('merchant.status.ready')}</Text>
      </View>
    )
  }
  const missing = [
    !st.is_verified && t('merchant.status.needVerification'),
    !st.has_profile && t('merchant.status.needProfile'),
    st.has_profile && !st.agreement_current && t('merchant.status.needAgreement'),
  ].filter(Boolean) as string[]
  return (
    <View style={[s.banner, s.warn]}>
      <View style={{ flexDirection: 'row', gap: space.sm }}>
        <AlertCircle size={icon.sm} color="#B45309" style={{ marginTop: 2 }} />
        <View style={{ flex: 1 }}>
          <Text style={[s.bannerTxt, s.bannerTitle]}>{t('merchant.status.notReady')}</Text>
          {missing.map(m => <Text key={m} style={s.bannerTxt}>• {m}</Text>)}
        </View>
      </View>
      {onComplete && (!st.has_profile || !st.agreement_current) && (
        <Button label={t('merchant.status.complete')} size="sm" onPress={onComplete} style={{ marginTop: space.sm, alignSelf: 'flex-start' }} />
      )}
    </View>
  )
}

export type SellerInfo = {
  name: string; legal_name: string; vat_number: string | null; gemi_number: string | null
  address: string; country: string; email: string; phone: string | null
}

/** «Πωλείται από» — ταυτότητα και επικοινωνία του εμπόρου (σελίδα προϊόντος). */
export function SellerInfoCard({ seller }: { seller: SellerInfo | null | undefined }) {
  const { t } = useTranslation()
  if (!seller) return null
  const Row = ({ k, v }: { k: string; v: string }) => (
    <View style={s.row}><Text style={s.rowK}>{k}</Text><Text style={s.rowV}>{v}</Text></View>
  )
  return (
    <View style={s.seller}>
      <View style={s.sellerHead}>
        <Store size={icon.sm} color={colors.brand} />
        <Text style={s.soldBy}>{t('merchant.seller.soldBy')}</Text>
        <Text style={s.sellerName} numberOfLines={1}>{seller.name}</Text>
      </View>
      {seller.legal_name !== seller.name && <Row k={t('merchant.seller.legalName')} v={seller.legal_name} />}
      {!!seller.vat_number && <Row k={t('merchant.seller.vat')} v={seller.vat_number} />}
      {!!seller.gemi_number && <Row k={t('merchant.seller.gemi')} v={seller.gemi_number} />}
      <Row k={t('merchant.seller.address')} v={seller.address} />
      <View style={s.contact}>
        <TouchableOpacity style={s.link} onPress={() => Linking.openURL(`mailto:${seller.email}`).catch(() => {})}>
          <Mail size={12} color={colors.brand} /><Text style={s.linkTxt}>{seller.email}</Text>
        </TouchableOpacity>
        {!!seller.phone && (
          <TouchableOpacity style={s.link} onPress={() => Linking.openURL(`tel:${seller.phone}`).catch(() => {})}>
            <Phone size={12} color={colors.brand} /><Text style={s.linkTxt}>{seller.phone}</Text>
          </TouchableOpacity>
        )}
      </View>
      <Text style={s.note}>{t('merchant.seller.note')}</Text>
    </View>
  )
}

const s = StyleSheet.create({
  banner: { borderRadius: radius.lg, borderWidth: 1, padding: space.md, marginBottom: space.md, flexDirection: 'column' },
  ok: { backgroundColor: colors.successBg, borderColor: colors.successBg, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  warn: { backgroundColor: colors.warningBg, borderColor: colors.warningBg },
  bannerTxt: { ...type.caption, color: '#92400E', flexShrink: 1 },
  bannerTitle: { fontWeight: weight.semibold, marginBottom: 2 },
  seller: { borderWidth: 1, borderColor: colors.borderLight, borderRadius: radius.lg, padding: space.md, marginVertical: space.md, backgroundColor: colors.surface },
  sellerHead: { flexDirection: 'row', alignItems: 'center', gap: space.xs, marginBottom: space.sm },
  soldBy: { ...type.caption, color: colors.textMuted },
  sellerName: { ...type.body, fontWeight: weight.semibold, color: colors.text, flexShrink: 1 },
  row: { flexDirection: 'row', gap: space.sm, marginBottom: 2 },
  rowK: { ...type.caption, color: colors.textMuted, width: 84 },
  rowV: { ...type.caption, color: colors.text, flex: 1 },
  contact: { flexDirection: 'row', flexWrap: 'wrap', gap: space.md, marginTop: space.xs, marginLeft: 92 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  linkTxt: { ...type.caption, color: colors.brand },
  note: { ...type.caption, color: colors.textLight, marginTop: space.sm },
})

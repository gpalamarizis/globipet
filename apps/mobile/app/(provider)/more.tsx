import { View, Text, StyleSheet, TouchableOpacity } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { Package, Users, Megaphone, Languages, LogOut, ChevronRight, Globe, CalendarDays, BarChart3, Languages as Languages2, ShieldCheck, SlidersHorizontal, FileText, Lock, Bell, KeyRound, LifeBuoy, Upload, BadgeCheck, Inbox, HeartHandshake, ShoppingBag, Wallet, Store, Stethoscope, CalendarCheck, RotateCcw } from 'lucide-react-native'
import { api } from '../../src/lib/api'
import { useAuthStore } from '../../src/store/auth'
import { useMerchantProfile } from '@/components/merchant'
import { Screen } from '@/components/ui'
import { useWork } from '@/hooks/useWork'
import { colors, space, radius, type, weight, icon } from '@/theme'

/**
 * Τα υπόλοιπα του χώρου παρόχου.
 *
 * ΓΙΑΤΙ ΥΠΑΡΧΕΙ
 *   Οι λειτουργίες του παρόχου είναι επτά, αλλά μια μπάρα κινητού χωράει
 *   πέντε: σε οθόνη 380 pixel η έκτη αφήνει 54 pixel ανά καρτέλα και οι
 *   ετικέτες κόβονται. Οι τέσσερις καθημερινές μένουν στη μπάρα, οι
 *   υπόλοιπες ζουν εδώ.
 */
/** Ίδια λίστα με το PRODUCT_TYPES του ProviderDashboard στο web. */
const PRODUCT_TYPES = ['veterinary', 'grooming', 'boarding', 'training']

const ITEMS = [
  // Υιοθεσία — καταφύγια/φιλοζωικά (ίδιο με την καρτέλα «Υιοθεσία» του πίνακα στο web).
  { key: 'adoption',  Icon: HeartHandshake, labelKey: 'adoption.nav',   route: '/adoption-manage' },
  // Κτηνίατρος / προσωπικό κλινικής (ίδιο με το μενού χρήστη του web).
  { key: 'patients',  Icon: Stethoscope, labelKey: 'care.menu.patients',     route: '/my-patients' },
  { key: 'appointments', Icon: CalendarCheck, labelKey: 'care.menu.appointments', route: '/my-appointments' },
  { key: 'orders',    Icon: ShoppingBag, labelKey: 'merchant.tabs.orders', route: '/(provider)/orders' },
  { key: 'returns',   Icon: RotateCcw, labelKey: 'merchant.returns.tab',  route: '/(provider)/returns' },
  { key: 'products',  Icon: Package,   labelKey: 'providerTabs.products',  route: '/(provider)/products' },
  { key: 'merchant',  Icon: Store,     labelKey: 'merchant.tabs.details',  route: '/(provider)/merchant' },
  { key: 'payouts',   Icon: Wallet,    labelKey: 'merchant.tabs.payouts',  route: '/(provider)/payouts' },
  { key: 'import',    Icon: Upload,    labelKey: 'providerImport.menu',    route: '/(provider)/import' },
  { key: 'staff',     Icon: Users,     labelKey: 'providerTabs.staff',     route: '/(provider)/staff' },
  { key: 'campaigns', Icon: Megaphone, labelKey: 'providerTabs.campaigns', route: '/(provider)/campaigns' },
  { key: 'calendar',  Icon: CalendarDays, labelKey: 'providerTabs.calendar', route: '/(provider)/calendar' },
  { key: 'insights',  Icon: BarChart3,  labelKey: 'providerTabs.insights',  route: '/(provider)/insights' },
  { key: 'translations', Icon: Languages2, labelKey: 'providerTabs.translations', route: '/(provider)/translations' },
  // Αίτηση επαλήθευσης (σήμα «επαληθευμένος») — ίδια με /provider/verification του web.
  { key: 'verification', Icon: BadgeCheck, labelKey: 'providerAccount.verifyAccount', route: '/verification' },
  { key: 'notifCenter', Icon: Inbox,   labelKey: 'notifCenter.title',      route: '/notifications' },
  { key: 'notifications', Icon: Bell,  labelKey: 'account.notifications',  route: '/notification-settings' },
  { key: 'password',  Icon: KeyRound,  labelKey: 'account.changePassword',  route: '/change-password' },
  { key: 'language',  Icon: Languages, labelKey: 'language.title',         route: '/language' },
  // Ο καθαρός πάροχος δεν βλέπει το καταναλωτικό προφίλ — χωρίς αυτά δεν
  // είχε πρόσβαση σε εξαγωγή/διαγραφή δεδομένων, συγκαταθέσεις και όρους.
  { key: 'privacy',   Icon: ShieldCheck, labelKey: 'privacy.title',         route: '/privacy' },
  { key: 'consents',  Icon: SlidersHorizontal, labelKey: 'consents.title',  route: '/consents' },
  { key: 'terms',     Icon: FileText,  labelKey: 'legalDocs.terms',         route: '/terms' },
  { key: 'policy',    Icon: Lock,      labelKey: 'legalDocs.privacyPolicy', route: '/privacy-policy' },
  { key: 'help',      Icon: LifeBuoy,  labelKey: 'account.menuHelp',        route: '/help' },
]

export default function ProviderMore() {
  const { t } = useTranslation()
  const router = useRouter()
  const { user, logout } = useAuthStore()

  // Ίδιος κανόνας με το web: Προϊόντα και Import μόνο για τύπους παρόχου
  // που πουλάνε (κτηνιατρείο, κομμωτήριο, φιλοξενία, εκπαίδευση). Μέχρι να
  // φορτώσει η λίστα δείχνονται, για να μη «χοροπηδάει» το μενού.
  const { data: myServices, isSuccess } = useQuery({
    queryKey: ['my-services-all'],
    queryFn: () => api.get('/services/my').then(r => r.data?.data ?? []),
  })
  // Έμπορος (προμηθευτής): κατάστημα χωρίς υπηρεσίες ή με στοιχεία εμπόρου — ίδιο με το web.
  const { data: merchant } = useMerchantProfile()
  const { data: work } = useWork()
  const sells = !isSuccess || PRODUCT_TYPES.includes(myServices?.[0]?.service_type ?? '')
    || !!merchant?.data || (myServices ?? []).length === 0
  // Ίδιο με το web: και τα Στατιστικά (καταστήματος) μόνο σε όσους πουλάνε.
  // Λογαριασμός Google/Facebook χωρίς κωδικό: καμία «Αλλαγή κωδικού» (ίδιο με το web).
  const socialOnly = !!(user as any)?.google_id || !!(user as any)?.facebook_id
  const items = ITEMS.filter(i => sells || !['products', 'import', 'insights', 'orders', 'merchant', 'returns'].includes(i.key))
    .filter(i => !(socialOnly && i.key === 'password'))
    .filter(i => i.key !== 'adoption' || (myServices ?? []).some((sv: any) => sv.service_type === 'shelter' || sv.service_type === 'adoption'))
    .filter(i => i.key !== 'patients' || !!work?.patients)
    .filter(i => i.key !== 'appointments' || !!work?.staff)

  return (
    <Screen title={t('providerTabs.more')} subtitle={user?.email}>
      {items.map(({ key, Icon, labelKey, route }) => (
        <TouchableOpacity key={key} activeOpacity={0.7} style={s.row}
          onPress={() => router.push(route as any)}>
          <View style={s.rowIcon}><Icon size={icon.md} color={colors.brand} /></View>
          <Text style={s.rowLabel}>{t(labelKey)}</Text>
          <ChevronRight size={icon.sm} color={colors.textLight} />
        </TouchableOpacity>
      ))}

      {/* Ο πάροχος που είναι ΚΑΙ ιδιοκτήτης βλέπει και το καταναλωτικό
          μέρος. Ο καθαρός πάροχος δεν το χρειάζεται και δεν το δείχνουμε. */}
      {user?.role === 'both' && (
        <TouchableOpacity activeOpacity={0.7} style={s.row}
          onPress={() => router.push('/(tabs)' as any)}>
          <View style={s.rowIcon}><Globe size={icon.md} color={colors.brand} /></View>
          <Text style={s.rowLabel}>{t('providerMobile.consumerArea')}</Text>
          <ChevronRight size={icon.sm} color={colors.textLight} />
        </TouchableOpacity>
      )}

      <TouchableOpacity activeOpacity={0.7} style={[s.row, s.rowDanger]}
        onPress={() => { logout(); router.replace('/auth/login' as any) }}>
        <View style={[s.rowIcon, { backgroundColor: colors.dangerBg }]}>
          <LogOut size={icon.md} color={colors.danger} />
        </View>
        <Text style={[s.rowLabel, { color: colors.danger }]}>{t('auth.logout')}</Text>
      </TouchableOpacity>

    </Screen>
  )
}

const s = StyleSheet.create({
  row: {
    flexDirection: 'row', alignItems: 'center', gap: space.md,
    padding: space.md, marginBottom: space.sm,
    backgroundColor: colors.surface, borderRadius: radius.lg,
    borderWidth: 1, borderColor: colors.borderLight,
  },
  rowDanger: { marginTop: space.lg },
  rowIcon: {
    width: 38, height: 38, borderRadius: radius.md,
    backgroundColor: colors.brandTint,
    alignItems: 'center', justifyContent: 'center',
  },
  rowLabel: { ...type.body, color: colors.text, fontWeight: weight.medium, flex: 1 },
  hint: { ...type.caption, color: colors.textLight, textAlign: 'center', marginTop: space.lg },
})

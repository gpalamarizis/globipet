import { useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import { Alert } from 'react-native'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Heart } from 'lucide-react-native'
import { api } from '@/lib/api'
import { useAuthStore } from '@/store/auth'
import { Screen, Button, EmptyState, SkeletonRows } from '@/components/ui'
import { AdoptionCard } from '@/components/adoption'

/**
 * Αγαπημένα υιοθεσίας — ίδια λίστα με τα «Αγαπημένα» του web (GET /adoption/favorites).
 * Η καρδιά αφαιρεί την αγγελία από τα αγαπημένα.
 */
export default function AdoptionFavoritesScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const qc = useQueryClient()
  const { isAuthenticated } = useAuthStore()
  const { data: rows = [], isLoading, refetch, isRefetching } = useQuery<any[]>({
    queryKey: ['adoption-favorites'],
    queryFn: () => api.get('/adoption/favorites').then(r => r.data?.data ?? []),
    enabled: isAuthenticated,
  })

  const unfav = async (l: any) => {
    try {
      await api.delete(`/adoption/listings/${l.id}/favorite`)
      qc.invalidateQueries({ queryKey: ['adoption-favorites'] })
      qc.invalidateQueries({ queryKey: ['adoption-listings'] })
    } catch (e: any) { Alert.alert(t('adoption.common.error'), e?.response?.data?.message || '') }
  }

  if (!isAuthenticated) return (
    <Screen title={t('adoption.cta.favorites')} back>
      <EmptyState icon={Heart} title={t('pets.login_required')}
        action={<Button label={t('auth.login')} onPress={() => router.push('/auth/login' as any)} />} />
    </Screen>
  )

  return (
    <Screen title={t('adoption.cta.favorites')} back onRefresh={() => refetch()} refreshing={isRefetching}>
      {isLoading ? <SkeletonRows count={3} height={260} /> : rows.length === 0 ? (
        <EmptyState icon={Heart} title={t('adoption.cta.favoritesEmpty')}
          action={<Button variant="secondary" label={t('adoption.apps.browse')} onPress={() => router.push('/adoption' as any)} />} />
      ) : rows.map(l => (
        <AdoptionCard key={l.id} l={l} onPress={() => router.push(`/adoption/${l.id}` as any)} onToggleFavorite={() => unfav(l)} />
      ))}
    </Screen>
  )
}

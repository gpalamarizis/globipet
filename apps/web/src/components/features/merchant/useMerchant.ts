import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'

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
    queryFn: () => api.get('/provider/merchant-profile').then(r => r.data as {
      data: any | null
      status: SellerStatus
      agreement_version: string
    }),
    enabled,
  })
}

export const money = (n: number | null | undefined) => `€${(Number(n) || 0).toFixed(2)}`

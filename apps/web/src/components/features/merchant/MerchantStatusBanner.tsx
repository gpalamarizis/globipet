import { useTranslation } from 'react-i18next'
import { AlertCircle, CheckCircle } from 'lucide-react'
import { useMerchantProfile } from './useMerchant'

/**
 * Αν ο έμπορος μπορεί να πουλά — και αν όχι, τι λείπει (επαλήθευση,
 * στοιχεία εμπόρου, σύμβαση). Εμφανίζεται στα Προϊόντα και στην Επισκόπηση.
 */
export default function MerchantStatusBanner({ onComplete }: { onComplete?: () => void }) {
  const { t } = useTranslation()
  const { data, isLoading } = useMerchantProfile()
  if (isLoading || !data) return null
  const s = data.status
  if (s.can_sell) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-green-200 dark:border-green-900/50 bg-green-50 dark:bg-green-900/20 px-4 py-3 text-sm text-green-800 dark:text-green-300">
        <CheckCircle size={16} className="shrink-0" />
        <span>{t('merchant.status.ready')}</span>
      </div>
    )
  }
  const missing = [
    !s.is_verified && t('merchant.status.needVerification'),
    !s.has_profile && t('merchant.status.needProfile'),
    s.has_profile && !s.agreement_current && t('merchant.status.needAgreement'),
  ].filter(Boolean) as string[]
  return (
    <div className="rounded-xl border border-amber-200 dark:border-amber-900/50 bg-amber-50 dark:bg-amber-900/20 px-4 py-3 text-sm text-amber-900 dark:text-amber-200">
      <div className="flex items-start gap-2">
        <AlertCircle size={16} className="shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="font-semibold">{t('merchant.status.notReady')}</p>
          <ul className="mt-1 list-disc pl-4 space-y-0.5">
            {missing.map(m => <li key={m}>{m}</li>)}
          </ul>
        </div>
        {onComplete && (!s.has_profile || !s.agreement_current) && (
          <button onClick={onComplete} className="btn-primary text-xs px-3 py-1.5 shrink-0">{t('merchant.status.complete')}</button>
        )}
      </div>
    </div>
  )
}

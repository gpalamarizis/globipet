import { useTranslation } from 'react-i18next'
import { Store, Mail, Phone } from 'lucide-react'

export type SellerInfo = {
  name: string
  legal_name: string
  vat_number: string | null
  gemi_number: string | null
  address: string
  country: string
  email: string
  phone: string | null
}

/**
 * «Πωλείται από» — ταυτότητα και στοιχεία επικοινωνίας του εμπόρου στη
 * σελίδα προϊόντος. Σε marketplace ο καταναλωτής πρέπει να ξέρει ποιος
 * πουλά (επωνυμία, ΑΦΜ, έδρα, επικοινωνία) και ότι η GlobiPet διαμεσολαβεί.
 */
export default function SellerInfoBox({ seller }: { seller: SellerInfo | null | undefined }) {
  const { t } = useTranslation()
  if (!seller) return null
  return (
    <div className="rounded-xl border border-gray-100 dark:border-gray-800 p-4 text-sm">
      <div className="flex items-center gap-2 mb-2">
        <Store size={16} className="text-brand-900 dark:text-yellow-400 shrink-0" />
        <span className="text-gray-500">{t('merchant.seller.soldBy')}</span>
        <span className="font-semibold text-gray-900 dark:text-white truncate">{seller.name}</span>
      </div>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs">
        {seller.legal_name !== seller.name && <><dt className="text-gray-500">{t('merchant.seller.legalName')}</dt><dd className="text-gray-700 dark:text-gray-300">{seller.legal_name}</dd></>}
        {seller.vat_number && <><dt className="text-gray-500">{t('merchant.seller.vat')}</dt><dd className="text-gray-700 dark:text-gray-300 tabular-nums">{seller.vat_number}</dd></>}
        {seller.gemi_number && <><dt className="text-gray-500">{t('merchant.seller.gemi')}</dt><dd className="text-gray-700 dark:text-gray-300 tabular-nums">{seller.gemi_number}</dd></>}
        <dt className="text-gray-500">{t('merchant.seller.address')}</dt><dd className="text-gray-700 dark:text-gray-300">{seller.address}</dd>
        <dt className="text-gray-500">{t('merchant.seller.contact')}</dt>
        <dd className="text-gray-700 dark:text-gray-300 flex flex-wrap gap-x-3 gap-y-0.5">
          <a href={`mailto:${seller.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail size={12} />{seller.email}</a>
          {seller.phone && <a href={`tel:${seller.phone}`} className="inline-flex items-center gap-1 hover:underline"><Phone size={12} />{seller.phone}</a>}
        </dd>
      </dl>
      <p className="mt-2 text-xs text-gray-400">{t('merchant.seller.note')}</p>
    </div>
  )
}

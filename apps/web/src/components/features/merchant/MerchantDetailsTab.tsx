import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import { fmtDateShort } from '@/lib/dates'
import LoadingSpinner from '@/components/ui/LoadingSpinner'
import MerchantStatusBanner from './MerchantStatusBanner'
import { useMerchantProfile } from './useMerchant'

const EMPTY = {
  entity_type: 'company', legal_name: '', trade_name: '', vat_number: '', tax_office: '', gemi_number: '',
  legal_rep_name: '', address_street: '', address_city: '', address_postal: '', address_country: 'GR',
  support_email: '', support_phone: '', iban: '', account_holder: '',
}
type Form = typeof EMPTY

/** Στοιχεία εμπόρου: ταυτότητα πωλητή, έδρα, εξυπηρέτηση, IBAN, σύμβαση (PUT /provider/merchant-profile). */
export default function MerchantDetailsTab() {
  const { t, i18n } = useTranslation()
  const qc = useQueryClient()
  const { data, isLoading } = useMerchantProfile()
  const [form, setForm] = useState<Form>(EMPTY)
  const [accept, setAccept] = useState(false)
  const [errField, setErrField] = useState<string | null>(null)

  useEffect(() => {
    const p = data?.data
    if (!p) return
    setForm({
      entity_type: p.entity_type || 'company', legal_name: p.legal_name || '', trade_name: p.trade_name || '',
      vat_number: p.vat_number || '', tax_office: p.tax_office || '', gemi_number: p.gemi_number || '',
      legal_rep_name: p.legal_rep_name || '', address_street: p.address_street || '', address_city: p.address_city || '',
      address_postal: p.address_postal || '', address_country: p.address_country || 'GR',
      support_email: p.support_email || '', support_phone: p.support_phone || '', iban: p.iban || '', account_holder: p.account_holder || '',
    })
  }, [data?.data])

  const agreementCurrent = !!data?.data?.agreement_current
  const save = useMutation({
    mutationFn: () => api.put('/provider/merchant-profile', { ...form, accept_agreement: accept || undefined }),
    onSuccess: () => {
      setErrField(null)
      setAccept(false)
      qc.invalidateQueries({ queryKey: ['merchant-profile'] })
      toast.success(t('merchant.form.saved'))
    },
    onError: (e: any) => {
      setErrField(e?.response?.data?.field ?? null)
      toast.error(e?.response?.data?.message || t('common.error'))
    },
  })

  if (isLoading) return <div className="py-12 flex justify-center"><LoadingSpinner /></div>

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm(f => ({ ...f, [k]: e.target.value }))
  const label = 'text-xs font-medium text-gray-500 mb-1 block'
  const input = (k: keyof Form, extra = '') => cn('input', extra, errField === k && 'border-red-400 focus:border-red-500')
  const isCompany = form.entity_type === 'company'
  const canSubmit = agreementCurrent || accept

  return (
    <div className="space-y-4 max-w-3xl">
      <MerchantStatusBanner />
      <form className="card p-5 space-y-5" onSubmit={e => { e.preventDefault(); if (canSubmit) save.mutate() }}>
        <p className="text-sm text-gray-500">{t('merchant.form.intro')}</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className={label}>{t('merchant.form.entityType')}</label>
            <select className={input('entity_type')} value={form.entity_type} onChange={set('entity_type')}>
              <option value="company">{t('merchant.form.company')}</option>
              <option value="individual">{t('merchant.form.individual')}</option>
            </select>
          </div>
          <div><label className={label}>{t('merchant.form.legalName')}</label><input className={input('legal_name')} value={form.legal_name} onChange={set('legal_name')} required /></div>
          <div><label className={label}>{t('merchant.form.tradeName')}</label><input className={input('trade_name')} value={form.trade_name} onChange={set('trade_name')} /></div>
          <div><label className={label}>{t('merchant.form.vat')}</label><input className={input('vat_number')} value={form.vat_number} onChange={set('vat_number')} inputMode="numeric" required /></div>
          <div><label className={label}>{t('merchant.form.taxOffice')}</label><input className={input('tax_office')} value={form.tax_office} onChange={set('tax_office')} /></div>
          <div><label className={label}>{t('merchant.form.gemi')}</label><input className={input('gemi_number')} value={form.gemi_number} onChange={set('gemi_number')} inputMode="numeric" required={isCompany} /></div>
          {isCompany && (
            <div className="sm:col-span-2"><label className={label}>{t('merchant.form.legalRep')}</label><input className={input('legal_rep_name')} value={form.legal_rep_name} onChange={set('legal_rep_name')} required /></div>
          )}
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">{t('merchant.form.sectionAddress')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-6 gap-3">
            <div className="sm:col-span-6"><label className={label}>{t('merchant.form.street')}</label><input className={input('address_street')} value={form.address_street} onChange={set('address_street')} required /></div>
            <div className="sm:col-span-3"><label className={label}>{t('merchant.form.city')}</label><input className={input('address_city')} value={form.address_city} onChange={set('address_city')} required /></div>
            <div className="sm:col-span-2"><label className={label}>{t('merchant.form.postal')}</label><input className={input('address_postal')} value={form.address_postal} onChange={set('address_postal')} required /></div>
            <div className="sm:col-span-1"><label className={label}>{t('merchant.form.country')}</label><input className={input('address_country', 'uppercase')} maxLength={2} value={form.address_country} onChange={set('address_country')} required /></div>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">{t('merchant.form.sectionContact')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={label}>{t('merchant.form.supportEmail')}</label><input type="email" className={input('support_email')} value={form.support_email} onChange={set('support_email')} required /></div>
            <div><label className={label}>{t('merchant.form.supportPhone')}</label><input className={input('support_phone')} value={form.support_phone} onChange={set('support_phone')} inputMode="tel" /></div>
          </div>
        </div>

        <div>
          <h3 className="font-semibold text-gray-900 dark:text-white mb-3">{t('merchant.form.sectionBank')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div><label className={label}>{t('merchant.form.iban')}</label><input className={input('iban', 'font-mono uppercase')} value={form.iban} onChange={set('iban')} placeholder="GR00 0000 0000 0000 0000 0000 000" required /></div>
            <div><label className={label}>{t('merchant.form.holder')}</label><input className={input('account_holder')} value={form.account_holder} onChange={set('account_holder')} required /></div>
          </div>
        </div>

        <div className="border-t border-gray-100 dark:border-gray-800 pt-4">
          {agreementCurrent ? (
            <p className="text-sm text-green-700 dark:text-green-400">
              {t('merchant.form.agreementAccepted', { date: fmtDateShort(data?.data?.agreement_accepted_at, i18n.language) })}{' '}
              <Link to="/merchant-agreement" target="_blank" className="underline">{t('merchant.form.agreementLink')}</Link>
            </p>
          ) : (
            <label className={cn('flex items-start gap-2 text-sm text-gray-700 dark:text-gray-300 cursor-pointer', errField === 'accept_agreement' && 'text-red-600')}>
              <input type="checkbox" className="mt-0.5" checked={accept} onChange={e => setAccept(e.target.checked)} />
              <span>
                {t('merchant.form.agreement')}{' '}
                <Link to="/merchant-agreement" target="_blank" className="underline text-brand-900 dark:text-yellow-400">{t('merchant.form.agreementLink')}</Link>
              </span>
            </label>
          )}
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={!canSubmit || save.isPending}>
            {save.isPending ? <LoadingSpinner size="sm" /> : t('merchant.form.save')}
          </button>
        </div>
      </form>
    </div>
  )
}

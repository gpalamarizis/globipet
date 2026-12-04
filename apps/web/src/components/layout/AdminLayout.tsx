import { Outlet, Link, useLocation } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LayoutDashboard, BookOpen, Building2, Package, Layers, Percent, Mail, Brain, ScrollText, ShieldCheck, BadgeCheck, Languages, Home, RotateCcw, UserX, Award, Crown, Inbox, Radar, HeartHandshake, Wallet } from 'lucide-react'
import { cn } from '@/lib/utils'
import LanguageSelector from '@/components/ui/LanguageSelector'

const tabs = [
  { path: '/admin',               labelKey: 'adminLayout.overview',      icon: LayoutDashboard, exact: true },
  { path: '/admin/catalog',       labelKey: 'adminLayout.catalog',       icon: BookOpen },
  { path: '/admin/services',      labelKey: 'adminLayout.services',      icon: Building2 },
  { path: '/admin/packages',      labelKey: 'adminLayout.packages',      icon: Package },
  { path: '/admin/subscriptions', labelKey: 'adminLayout.subscriptions', icon: Layers },
  { path: '/admin/ai-plans',      labelKey: 'adminLayout.aiPlans',       icon: Brain },
  { path: '/admin/commissions',   labelKey: 'adminLayout.commissions',   icon: Percent },
  { path: '/admin/loyalty',       labelKey: 'adminLayout.loyalty',       icon: Award },
  // Ε18 — GlobiPet Plus (συνδρομή μέλους): τιμή, όνομα, οφέλη.
  { path: '/admin/membership',    labelKey: 'adminMembership.menu',      icon: Crown },
  { path: '/admin/messages',      labelKey: 'adminLayout.messages',      icon: Mail },
  // Ε20 — μηνύματα της φόρμας επικοινωνίας (το «Μηνύματα» είναι αποστολή email σε χρήστες).
  { path: '/admin/contact-messages', labelKey: 'adminContact.menu',      icon: Inbox },
  { path: '/admin/audit-logs',    labelKey: 'adminLayout.auditLogs',     icon: ScrollText },
  { path: '/admin/governance',    labelKey: 'adminLayout.governance',    icon: ShieldCheck },
  { path: '/admin/translations',  labelKey: 'adminLayout.translations',  icon: Languages },
  // Οι αιτήσεις παρόχων έφταναν σε endpoint που δεν υπήρχε· τώρα καταλήγουν
  // εδώ και χρειάζονται σημείο εισόδου στο μενού.
  { path: '/admin/verifications', labelKey: 'adminLayout.verifications', icon: BadgeCheck },
  { path: '/admin/refunds',       labelKey: 'adminLayout.refunds',       icon: RotateCcw },
  // Marketplace — αποδόσεις σε εμπόρους/παρόχους.
  { path: '/admin/payouts',       labelKey: 'merchant.admin.title',      icon: Wallet },
  { path: '/admin/deletion-requests', labelKey: 'adminLayout.deletionRequests', icon: UserX },
  // Ε20 — σάρωση παρόχων (Google Places) για πρόσκληση στο GlobiPet.
  { path: '/admin/provider-scan', labelKey: 'adminScan.menu', icon: Radar },
  // Υιοθεσία — εποπτεία αγγελιών.
  { path: '/admin/adoption',      labelKey: 'adoption.admin.title',      icon: HeartHandshake },
]

export default function AdminLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      <div className="bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-40">
        <div className="page-container">
          {/* Top row: brand + back to public site */}
          <div className="flex items-center justify-between py-2 border-b border-gray-100 dark:border-gray-800">
            <Link to="/" className="flex items-center gap-2 text-brand-900 dark:text-yellow-400 hover:opacity-80 transition-opacity">
              <Home size={16}/>
              <span className="font-semibold text-sm">{t('adminLayout.backToSite')}</span>
            </Link>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-semibold uppercase tracking-wide">
              {t('adminLayout.adminPanel')}
            </div>
          </div>
          {/* Bottom row: tabs + language */}
          <div className="flex flex-wrap items-center gap-1 py-2">
            <div className="flex flex-wrap gap-1 flex-1">
              {tabs.map(tab => {
                const active = tab.exact ? pathname === tab.path : pathname.startsWith(tab.path)
                return (
                  <Link key={tab.path} to={tab.path} className={cn('flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition-all', active ? 'bg-brand-900 text-white' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800')}>
                    <tab.icon size={16}/>{t(tab.labelKey)}
                  </Link>
                )
              })}
            </div>
            <div className="shrink-0">
              <LanguageSelector />
            </div>
          </div>
        </div>
      </div>
      <Outlet />
    </div>
  )
}

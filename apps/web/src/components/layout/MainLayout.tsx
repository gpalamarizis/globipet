import { useState, useRef, useEffect } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { motion, AnimatePresence } from 'framer-motion'
import { Home, Heart, ShoppingBag, Scissors, Search, Bell, ShoppingCart, Menu, X, ChevronDown, LogOut, User, Settings, PawPrint, Calendar, MessageSquare, Stethoscope, MapPin, Shield, Brain, BookOpen, Building2, MoreHorizontal, Video, FileText, Dna, Scale, Sun, Moon, Home as HomeIcon, HeartHandshake, HeartPulse, FlaskConical, CalendarDays, Dog, Flame, Inbox, Compass, Users, Wrench, Info, LayoutDashboard, Tag } from 'lucide-react'
import { useThemeStore } from '@/store/theme'
import { useAuthStore } from '@/store/auth'
import { useQuery } from '@tanstack/react-query'
import { api } from '@/lib/api'
import { cn, getInitials } from '@/lib/utils'
import LanguageSelector from '@/components/ui/LanguageSelector'
import PetQuickWidget from '@/components/layout/PetQuickWidget'
import CartDrawer from '@/components/features/marketplace/CartDrawer'
import NotificationsPanel from '@/components/ui/NotificationsPanel'
import { COMPANY } from '@/lib/company'
import { useWork } from '@/hooks/useWork'

// Ε17 (Product Manager): κεφαλίδα = Αρχική · Υπηρεσίες · Κατάστημα + τέσσερις
// ομάδες. Ο ιατρικός φάκελος δεν είναι πια στην κορυφή — δένεται με το
// κατοικίδιο (Τα κατοικίδιά μου → κατοικίδιο → Ιατρικός φάκελος). Τα «Δημοφιλή»
// πήγαν στο Κατάστημα (σύνδεσμος στη σελίδα του). Ίδια ομαδοποίηση με το κινητό.
const simpleNavItems = [
  { path: '/',            labelKey: 'nav.home',     icon: Home },
  { path: '/services',    labelKey: 'nav.services', icon: Scissors },
  { path: '/marketplace', labelKey: 'nav.shop',     icon: ShoppingBag },
]

type NavItem = { path: string; labelKey: string; icon: any; color: string }

const healthDropdown: NavItem[] = [
  { path: '/medical-center', labelKey: 'nav.medicalCenter', icon: HeartPulse,   color: 'text-rose-500' },
  { path: '/telehealth',     labelKey: 'nav.telehealth',    icon: Stethoscope,  color: 'text-blue-500' },
  { path: '/ai-health',      labelKey: 'nav.aiHealth',      icon: Brain,        color: 'text-purple-500' },
  { path: '/ai-stool-urine', labelKey: 'nav.aiStoolUrine',  icon: FlaskConical, color: 'text-amber-600' },
]

const toolsDropdown: NavItem[] = [
  { path: '/tracker',    labelKey: 'nav.petTracker', icon: MapPin, color: 'text-red-500' },
  { path: '/ai-emotion', labelKey: 'nav.aiEmotion',  icon: Heart,  color: 'text-pink-500' },
  { path: '/insurance',  labelKey: 'nav.insurance',  icon: Shield, color: 'text-green-500' },
]

const communityDropdown: NavItem[] = [
  // Υιοθεσία ζώων — από καταφύγια/φιλοζωικά και ιδιώτες (ίδια θέση με το κινητό: Εξερεύνηση → Κοινότητα).
  { path: '/adoption',    labelKey: 'adoption.nav',    icon: HeartHandshake, color: 'text-rose-500' },
  { path: '/forum',       labelKey: 'nav.forum',       icon: MessageSquare, color: 'text-blue-500' },
  { path: '/communities', labelKey: 'nav.communities', icon: Building2,     color: 'text-purple-500' },
  { path: '/events',      labelKey: 'nav.events',      icon: CalendarDays,  color: 'text-orange-500' },
  { path: '/playdates',   labelKey: 'nav.playdates',   icon: PawPrint,      color: 'text-green-500' },
  // Το Social έφυγε από την κάτω μπάρα· μένει προσβάσιμο από την Κοινότητα.
  { path: '/social',      labelKey: 'nav.social',      icon: Users,         color: 'text-pink-500' },
]

const infoDropdown: NavItem[] = [
  { path: '/breeds',      labelKey: 'nav.breeds',      icon: Dog,            color: 'text-yellow-600' },
  { path: '/legal',       labelKey: 'nav.legal',       icon: Scale,          color: 'text-indigo-500' },
  // Τα δύο επίσημα μητρώα: δημόσια δεδομένα, όχι πάροχοι της πλατφόρμας.
  { path: '/shelters',    labelKey: 'nav.shelters',    icon: HomeIcon,       color: 'text-amber-600' },
  { path: '/welfare-organisations', labelKey: 'nav.welfareOrgs', icon: HeartHandshake, color: 'text-rose-500' },
]

/** Ομάδες του «Εξερεύνησε» (κάτω μπάρα) — ίδιες με τις ομάδες της κεφαλίδας. */
const exploreGroups: { labelKey: string; items: NavItem[] }[] = [
  { labelKey: 'navGroups.health',      items: healthDropdown },
  { labelKey: 'navGroups.tools',       items: toolsDropdown },
  { labelKey: 'nav.community',         items: communityDropdown },
  { labelKey: 'navGroups.infoSupport', items: infoDropdown },
]

/**
 * Σελίδες κοινές για κάθε λογαριασμό — και για τον καθαρό πάροχο.
 *
 * Λογαριασμός (προφίλ: αλλαγή κωδικού, ειδοποιήσεις, τα δεδομένα μου),
 * μηνύματα, νομικά, συγκαταθέσεις (cookies) και βοήθεια. Ίδια λίστα με το
 * PROVIDER_SHARED του κινητού (mobile/app/_layout.tsx).
 */
// + οι σελίδες εργασίας: κτηνίατρος (/my-patients → /passport?petId=) και
// γιατρός προσωπικού (/my-appointments) — συνήθως λογαριασμοί παρόχου.
const PROVIDER_SHARED_PATHS = ['/profile', '/inbox', '/privacy', '/terms', '/delete-account', '/account-deletion', '/cookies', '/help', '/faq', '/contact', '/about', '/my-patients', '/my-appointments', '/passport']

/**
 * Υιοθεσία για καταφύγια/φιλοζωικά (καθαροί πάροχοι): η διαχείριση είναι στην
 * καρτέλα «Υιοθεσία» του πίνακα, αλλά η αίτηση (μηνύματα, ολοκλήρωση) και η
 * προβολή της αγγελίας ανοίγουν εδώ — όπως το /services/:id. Ίδια λίστα με το
 * PROVIDER_SHARED του κινητού (adoption-application, adoption).
 */
const PROVIDER_SHARED_PATTERNS = [/^\/adoption\/applications\/[^/]+\/?$/, /^\/adoption\/manage\/?$/, /^\/adoption\/(?!applications\/?$)[^/]+\/?$/]

// ─── Bottom tab bar items (mobile) ───────────────────────────────
// Ίδια σειρά με την εφαρμογή κινητού: Αρχική · Κατοικίδια · Εξερεύνησε ·
// Κατάστημα · Λογαριασμός. Το «Εξερεύνησε» (null) ανοίγει το μενού ομάδων.
const bottomTabs: { path: string | null; labelKey: string; icon: any }[] = [
  { path: '/',            labelKey: 'nav.home',         icon: Home },
  { path: '/my-pets',     labelKey: 'navGroups.pets',   icon: PawPrint },
  { path: null,           labelKey: 'navGroups.explore', icon: Compass },
  { path: '/marketplace', labelKey: 'nav.shop',         icon: ShoppingBag },
  { path: '/profile',     labelKey: 'nav.profile',      icon: User },
]

/**
 * Κάτω μενού του καθαρού παρόχου. Το καταναλωτικό (Κατοικίδια, Κατάστημα,
 * Εξερεύνησε) τον έστελνε πίσω στον πίνακα σε κάθε πάτημα — βλ. φύλακα
 * στο MainLayout. Εδώ μόνο ό,τι μπορεί πράγματι να ανοίξει.
 */
const providerBottomTabs: { path: string | null; labelKey: string; icon: any }[] = [
  { path: '/provider',          labelKey: 'nav.panel',    icon: LayoutDashboard },
  { path: '/provider/packages', labelKey: 'nav.services', icon: Scissors },
  { path: '/inbox',             labelKey: 'nav.inbox',    icon: Inbox },
  { path: '/profile',           labelKey: 'nav.profile',  icon: User },
]

// ─── Desktop NavDropdown ─────────────────────────────────────────
function NavDropdown({ label, icon: Icon, items }: { label: string; icon: any; items: NavItem[] }) {
  const { t } = useTranslation()
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const isActive = items.some(i => location.pathname === i.path)

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => { setOpen(false) }, [location.pathname])

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(o => !o)}
        aria-haspopup="true"
        aria-expanded={open}
        className={cn('flex items-center gap-1 px-1.5 xl:px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all',
          isActive || open
            ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-900 dark:text-brand-400'
            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800')}>
        <Icon size={14} aria-hidden="true" className="hidden 2xl:block" />
        {label}
        <ChevronDown size={12} aria-hidden="true" className={cn('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <div role="menu" className="absolute top-full left-0 mt-1.5 w-52 bg-white dark:bg-gray-900 rounded-2xl shadow-xl border border-gray-100 dark:border-gray-800 py-2 z-50">
          {items.map(item => (
            <Link key={item.path} to={item.path} onClick={() => setOpen(false)}
              role="menuitem"
              aria-current={location.pathname === item.path ? 'page' : undefined}
              className={cn('flex items-center gap-3 px-4 py-2.5 text-sm transition-colors',
                location.pathname === item.path
                  ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-900 dark:text-brand-400 font-medium'
                  : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800')}>
              <item.icon size={16} className={item.color} aria-hidden="true" />
              {t(item.labelKey)}
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}

// ─── Main Layout ─────────────────────────────────────────────────
function ThemeToggle() {
  const { theme, toggleTheme } = useThemeStore()
  const isDark = theme === 'dark'
  return (
    <button
      onClick={toggleTheme}
      className="btn-ghost p-2.5 relative group"
      aria-label={isDark ? 'Light mode' : 'Dark mode'}
      title={isDark ? 'Light mode' : 'Dark mode'}>
      {isDark
        ? <Sun size={18} className="text-yellow-400 group-hover:rotate-45 transition-transform duration-300" />
        : <Moon size={18} className="text-gray-600 group-hover:-rotate-12 transition-transform duration-300" />}
    </button>
  )
}

export default function MainLayout() {
  const { user: authUser } = useAuthStore()
  const navigateGuard = useNavigate()
  const { pathname: guardPath } = useLocation()
  /**
   * Ο καθαρός πάροχος δεν βλέπει το καταναλωτικό site.
   *
   * Καλάθι, κοινότητες, tracker, AI υγείας — τίποτα από αυτά δεν αφορά
   * έναν κτηνίατρο ή ένα κομμωτήριο. Αν φτάσει εδώ (σελιδοδείκτης, πίσω
   * από browser, σύνδεσμος), τον στέλνουμε στον πίνακά του. Ο «both»
   * είναι και ιδιοκτήτης και βλέπει τα πάντα.
   *
   * Εξαίρεση: οι σελίδες λογαριασμού, νομικών και βοήθειας
   * (PROVIDER_SHARED_PATHS). Χωρίς αυτές ο καθαρός πάροχος δεν είχε αλλαγή
   * κωδικού, εξαγωγή/διαγραφή δεδομένων ή τους όρους — τον έστελνε πίσω.
   */
  // + η σελίδα μιας υπηρεσίας (/services/:id): ο πάροχος πρέπει να μπορεί να
  // δει πώς εμφανίζεται η δική του στους πελάτες (σύνδεσμος «Προβολή»).
  const providerAllowed = PROVIDER_SHARED_PATHS.includes(guardPath.replace(/\/+$/, '') || '/')
    || /^\/services\/[^/]+\/?$/.test(guardPath)
    || PROVIDER_SHARED_PATTERNS.some(rx => rx.test(guardPath))
  useEffect(() => {
    if (authUser?.role === 'service_provider' && !providerAllowed) navigateGuard('/provider', { replace: true })
  }, [authUser?.role, providerAllowed, navigateGuard])

  const { t } = useTranslation()
  const location = useLocation()
  const { user, isAuthenticated, logout, refreshUser } = useAuthStore()
  const [moreOpen, setMoreOpen] = useState(false)
  const [cartOpen, setCartOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [userMenuOpen, setUserMenuOpen] = useState(false)
  const userMenuRef = useRef<HTMLDivElement>(null)

  // Pull the freshest user record on mount so users who logged in before a
  // backfill (e.g. Google profile_photo) see updated data without needing to
  // log out. Runs once per mount when authenticated.
  useEffect(() => {
    if (isAuthenticated) refreshUser()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated])

  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) setUserMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  useEffect(() => { setUserMenuOpen(false); setMoreOpen(false) }, [location.pathname])

  // A11Y: close menus on ESC key
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setUserMenuOpen(false)
        setMoreOpen(false)
        setNotifOpen(false)
        setCartOpen(false)
      }
    }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [])

  const { data: cartItems = [] } = useQuery({
    queryKey: ['cart'],
    queryFn: () => api.get('/cart').then(r => r.data?.data ?? []),
    enabled: isAuthenticated,
  })

  // Ε17: αριθμός αδιάβαστων στο καμπανάκι (όχι μόνο κουκκίδα). Το
  // unread_count του GET /notifications μετράει ΟΛΕΣ τις αδιάβαστες (όχι μόνο
  // τις 20 της σελίδας)· limit=1 — η λίστα δεν χρειάζεται εδώ. Δικό του
  // κλειδί κάτω από το ['notifications']: το invalidate του πάνελ το ανανεώνει,
  // και δεν συγκρούεται με το ['notifications'] (πίνακας) του ProviderLayout.
  // Κτηνίατρος με κοινόχρηστους φακέλους / μέλος προσωπικού κλινικής.
  const { data: work } = useWork()
  const workLinks = [
    ...(work?.patients ? [{ to: '/my-patients', icon: Stethoscope, label: t('care.menu.patients') }] : []),
    ...(work?.staff ? [{ to: '/my-appointments', icon: CalendarDays, label: t('care.menu.appointments') }] : []),
  ]

  const { data: unreadNotifications = 0 } = useQuery<number>({
    queryKey: ['notifications', 'unread-count'],
    queryFn: () => api.get('/notifications?unread=true&limit=1').then(r =>
      typeof r.data?.unread_count === 'number' ? r.data.unread_count : (r.data?.data?.length ?? 0)),
    enabled: isAuthenticated,
  })

  // Αδιάβαστα μηνύματα παρόχων — ίδιο query (και cache) με τη σελίδα /inbox.
  const { data: inbox } = useQuery<{ unread: number }>({
    queryKey: ['inbox'],
    queryFn: () => api.get('/customers/inbox').then(r => r.data),
    enabled: isAuthenticated,
  })
  const inboxUnread = inbox?.unread ?? 0
  const inboxBadge = inboxUnread > 0 && (
    <span className="ml-auto min-w-[20px] h-5 px-1.5 rounded-full bg-brand-900 text-white text-[11px] font-bold flex items-center justify-center"
      aria-label={t('nav.unread', { count: inboxUnread })}>
      {inboxUnread > 99 ? '99+' : inboxUnread}
    </span>
  )

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950">
      {/* ── HEADER ────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border-b border-gray-100 dark:border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-14 gap-2 xl:gap-4">

            {/* Logo — icon only on mobile, full logo on desktop */}
            <Link to="/" className="flex items-center shrink-0">
              <img src="/logo-clean.png" alt="GlobiPet"
                className="lg:hidden h-9 w-9 object-cover object-left rounded-xl"
              />
              <img src="/logo-clean.png" alt="GlobiPet"
                className="hidden lg:block h-14 w-auto"
              />
            </Link>

            {/* Desktop nav — Ε17: 3 σύνδεσμοι + 4 ομάδες. Εικονίδια μόνο από 2xl:
                με αυτά η γραμμή δεν χωρούσε στα 1280px. */}
            <nav className="hidden lg:flex items-center gap-0.5" aria-label={t('nav.mainNav')}>
              {simpleNavItems.map(item => (
                <Link key={item.path} to={item.path}
                  aria-current={location.pathname === item.path ? 'page' : undefined}
                  className={cn('flex items-center gap-1 px-1.5 xl:px-2.5 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all',
                    location.pathname === item.path
                      ? 'bg-brand-50 dark:bg-brand-900/20 text-brand-900 dark:text-brand-400'
                      : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800')}>
                  <item.icon size={14} aria-hidden="true" className="hidden 2xl:block" />
                  {t(item.labelKey)}
                </Link>
              ))}
              <NavDropdown label={t('navGroups.health')} icon={HeartPulse} items={healthDropdown} />
              <NavDropdown label={t('navGroups.tools')} icon={Wrench} items={toolsDropdown} />
              <NavDropdown label={t('nav.community')} icon={PawPrint} items={communityDropdown} />
              <NavDropdown label={t('navGroups.info')} icon={Info} items={infoDropdown} />
            </nav>

            {/* Right side */}
            <div className="flex items-center gap-1.5">
              <LanguageSelector />

              <ThemeToggle />

              <button className="btn-ghost p-2.5 hidden sm:flex" aria-label={t('nav.search')}>
                <Search size={18} className="text-gray-500 dark:text-gray-400" aria-hidden="true" />
              </button>

              {isAuthenticated && (
                <>
                  <button onClick={() => setNotifOpen(!notifOpen)} className="btn-ghost p-2.5 relative"
                    aria-label={`${t('nav.notifications')}${unreadNotifications > 0 ? ` (${t('nav.unread', { count: unreadNotifications })})` : ''}`}
                    aria-expanded={notifOpen}>
                    <Bell size={18} className="text-gray-500" aria-hidden="true" />
                    {unreadNotifications > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center" aria-hidden="true">
                        {unreadNotifications > 9 ? '9+' : unreadNotifications}
                      </span>
                    )}
                  </button>
                  {user?.role !== 'service_provider' && <button onClick={() => setCartOpen(true)} className="btn-ghost p-2.5 relative"
                    aria-label={`${t('nav.cart')}${cartItems.length > 0 ? ` (${t('nav.cartItems', { count: cartItems.length })})` : ''}`}>
                    <ShoppingCart size={18} className="text-gray-500" aria-hidden="true" />
                    {cartItems.length > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-brand-900 text-white text-[10px] font-bold rounded-full flex items-center justify-center" aria-hidden="true">
                        {cartItems.length}
                      </span>
                    )}
                  </button>}

                  {/* User menu (desktop) */}
                  <div className="hidden lg:block relative" ref={userMenuRef}>
                    <button onClick={() => setUserMenuOpen(!userMenuOpen)}
                      aria-haspopup="true"
                      aria-expanded={userMenuOpen}
                      aria-label={t('nav.userMenu')}
                      className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
                      <div className="w-8 h-8 rounded-full bg-brand-100 overflow-hidden flex items-center justify-center text-brand-900 font-semibold text-sm shrink-0">
                        {(user?.profile_photo || (user as any)?.picture)
                          ? <img src={user?.profile_photo || (user as any)?.picture} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                          : <span>{getInitials(user?.full_name || 'U')}</span>}
                      </div>
                      <span className="hidden xl:inline text-sm font-medium text-gray-700 dark:text-gray-300 max-w-[100px] truncate">
                        {user?.full_name?.split(' ')[0]}
                      </span>
                      <ChevronDown size={14} className="text-gray-400" />
                    </button>
                    {userMenuOpen && (
                      <div className="absolute right-0 top-full mt-1 w-56 card shadow-modal py-1 z-50">
                        <div className="px-4 py-2.5 border-b border-gray-100 dark:border-gray-800">
                          <p className="text-sm font-semibold text-gray-900 dark:text-white">{user?.full_name}</p>
                          <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                        </div>
                        {[
                          { to: '/profile',    icon: User,          label: t('nav.profile') },
                          { to: '/my-pets',    icon: PawPrint,      label: t('nav.myPets') },
                          { to: '/bookings',   icon: Calendar,      label: t('nav.myBookings') },
                          { to: '/orders',     icon: ShoppingBag,   label: t('nav.orders') },
                          { to: '/wishlist',   icon: Heart,         label: t('nav.wishlist') },
                          { to: '/my-offers',  icon: Tag,           label: t('care.menu.offers') },
                          { to: '/telehealth', icon: Video,         label: t('nav.telehealth') },
                          { to: '/inbox',      icon: Inbox,         label: t('pgInbox.title') },
                          ...workLinks,
                        ].map(item => (
                          <Link key={item.to} to={item.to} onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            <item.icon size={15} className="text-gray-400" />
                            {item.label}
                            {item.to === '/inbox' && inboxBadge}
                          </Link>
                        ))}
                        {(user?.role === 'service_provider' || user?.role === 'both' || user?.role === 'admin') && (
                          <Link to="/provider" onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors border-t border-gray-100 dark:border-gray-800 mt-1">
                            <Settings size={15} className="text-gray-400" />
                            {t('nav.providerDashboard')}
                          </Link>
                        )}
                        {user?.role === 'admin' && (
                          <Link to="/admin" onClick={() => setUserMenuOpen(false)}
                            className="flex items-center gap-3 px-4 py-2.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            <Shield size={15} className="text-gray-400" />
                            {t('nav.admin')}
                          </Link>
                        )}
                        <div className="border-t border-gray-100 dark:border-gray-800 mt-1">
                          <button onClick={() => { setUserMenuOpen(false); logout() }}
                            className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                            <LogOut size={15} />
                            {t('nav.logout')}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {!isAuthenticated && (
                <div className="hidden lg:flex items-center gap-2">
                  <Link to="/login" className="btn-ghost px-4 py-2 text-sm font-medium">{t('nav.login')}</Link>
                  <Link to="/register" className="btn-primary px-4 py-2 text-sm">{t('auth.register')}</Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* ── A11Y: Skip to main content ─────────────────────── */}
      <a href="#main-content" className="skip-link">{t('nav.skipToContent')}</a>

      {/* ── MAIN CONTENT (extra bottom padding on mobile for tab bar) ── */}
      <main id="main-content" className="flex-1 pb-20 lg:pb-0">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}>
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* ── Floating Pet Quick Actions Widget ──────────────────── */}
      <PetQuickWidget />

      {/* ── FOOTER (desktop only) ──────────────────────────────── */}
      <footer className="hidden lg:block bg-gray-900 text-gray-400 py-12 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            <div className="col-span-2 lg:col-span-1">
              <img src="/logo-clean.png" alt="GlobiPet" className="h-14 w-auto mb-3" />
              <p className="text-sm text-gray-500">{t('footer.slogan')}</p>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3 text-sm">{t('footer.explore')}</h4>
              <ul className="space-y-2 text-sm">
                {['/services', '/marketplace', '/events', '/breeds', '/market-insights'].map((path, i) => (
                  <li key={path}>
                    <Link to={path} className="hover:text-white transition-colors">
                      {[t('nav.services'), t('nav.shop'), t('nav.events'), t('nav.breeds'), t('nav.popular')][i]}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3 text-sm">{t('footer.support')}</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/about" className="hover:text-white transition-colors">{t('footer.aboutUs')}</Link></li>
                <li><Link to="/help" className="hover:text-white transition-colors">{t('footer.help')}</Link></li>
                <li><Link to="/faq" className="hover:text-white transition-colors">{t('footer.faq')}</Link></li>
                <li><Link to="/contact" className="hover:text-white transition-colors">{t('footer.contact')}</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-white font-semibold mb-3 text-sm">{t('footer.legal')}</h4>
              <ul className="space-y-2 text-sm">
                <li><Link to="/terms" className="hover:text-white transition-colors">{t('footer.terms')}</Link></li>
                <li><Link to="/privacy" className="hover:text-white transition-colors">{t('footer.privacy')}</Link></li>
                <li><Link to="/cookies" className="hover:text-white transition-colors">{t('footer.cookies')}</Link></li>
                <li><Link to="/delete-account" className="hover:text-white transition-colors">{t('deleteAccount.title')}</Link></li>
              </ul>
            </div>
          </div>
          <div className="border-t border-gray-800 pt-8 text-center text-xs text-gray-600">
            © {new Date().getFullYear()} GLOBIPET Ι.Κ.Ε. · {t('about.company.vatLabel')} {COMPANY.vat}. {t('footer.allRights')}
          </div>
        </div>
      </footer>

      {/* ── MOBILE BOTTOM TAB BAR ─────────────────────────────── */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white dark:bg-gray-900 border-t border-gray-100 dark:border-gray-800 safe-area-bottom" aria-label={t('nav.mobileNav')}>
        <div className="flex items-center justify-around px-1 py-2">
          {(user?.role === 'service_provider' ? providerBottomTabs : bottomTabs).map(tab => {
            // «Εξερεύνησε»: κουμπί που ανοίγει το μενού ομάδων — ενεργό όταν
            // είναι ανοιχτό ή όταν η τρέχουσα σελίδα ανήκει σε κάποια ομάδα.
            if (tab.path === null) {
              const exploreActive = moreOpen || location.pathname === '/services' ||
                exploreGroups.some(g => g.items.some(i => location.pathname.startsWith(i.path)))
              return (
                <button key={tab.labelKey} onClick={() => setMoreOpen(true)}
                  aria-haspopup="dialog"
                  aria-expanded={moreOpen}
                  className={cn('flex-1 flex flex-col items-center gap-0.5 px-0.5 py-1 rounded-xl transition-all min-w-0',
                    exploreActive ? 'text-brand-900 dark:text-brand-400' : 'text-gray-400 dark:text-gray-500')}>
                  <tab.icon size={22} strokeWidth={exploreActive ? 2.5 : 1.8} aria-hidden="true" />
                  <span className="text-[10px] font-medium tracking-tight truncate max-w-full">{t(tab.labelKey)}</span>
                </button>
              )
            }
            const path = tab.path
            const isActive = path === '/' || path === '/provider' ? location.pathname === path : location.pathname.startsWith(path)
            return (
              <Link key={path} to={path}
                aria-current={isActive ? 'page' : undefined}
                className={cn('flex-1 flex flex-col items-center gap-0.5 px-0.5 py-1 rounded-xl transition-all min-w-0',
                  isActive ? 'text-brand-900 dark:text-brand-400' : 'text-gray-400 dark:text-gray-500')}>
                <tab.icon size={22} strokeWidth={isActive ? 2.5 : 1.8} aria-hidden="true" />
                <span className="text-[10px] font-medium tracking-tight truncate max-w-full">{t(tab.labelKey)}</span>
              </Link>
            )
          })}
        </div>
      </nav>

      {/* ── MOBILE "ΠΕΡΙΣΣΟΤΕΡΑ" FULL DRAWER ─────────────────── */}
      <AnimatePresence>
        {moreOpen && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="lg:hidden fixed inset-0 bg-black/40 z-50" onClick={() => setMoreOpen(false)}
              aria-hidden="true" />
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label={t('navGroups.explore')}
              initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="lg:hidden fixed bottom-0 inset-x-0 z-50 bg-white dark:bg-gray-900 rounded-t-3xl max-h-[90vh] overflow-y-auto">

              {/* Handle */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-10 h-1 bg-gray-300 dark:bg-gray-700 rounded-full" />
              </div>

              <div className="px-4 pb-8">
                {/* User info (if logged in) */}
                {isAuthenticated && (
                  <div className="flex items-center gap-3 py-4 mb-2 border-b border-gray-100 dark:border-gray-800">
                    <div className="w-12 h-12 rounded-full bg-brand-100 overflow-hidden flex items-center justify-center text-brand-900 font-bold shrink-0">
                      {(user?.profile_photo || (user as any)?.picture)
                        ? <img src={user?.profile_photo || (user as any)?.picture} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        : <span>{getInitials(user?.full_name || 'U')}</span>}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-900 dark:text-white truncate">{user?.full_name}</p>
                      <p className="text-xs text-gray-500 truncate">{user?.email}</p>
                    </div>
                  </div>
                )}

                {/* Υπηρεσίες — δεν είναι στην κάτω μπάρα, οπότε πρώτες εδώ. */}
                <Link to="/services" onClick={() => setMoreOpen(false)}
                  className={cn('flex items-center gap-3 p-3 rounded-2xl mt-3 mb-4 transition-all',
                    location.pathname === '/services' ? 'bg-brand-50 dark:bg-brand-900/20' : 'bg-gray-50 dark:bg-gray-800')}>
                  <Scissors size={22} className="text-orange-500 shrink-0" />
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('nav.services')}</span>
                </Link>

                {/* Ομάδες — ίδιες με τα μενού της κεφαλίδας. */}
                {exploreGroups.map(group => (
                  <div key={group.labelKey}>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{t(group.labelKey)}</p>
                    <div className="grid grid-cols-3 gap-2 mb-4">
                      {group.items.map(item => (
                        <Link key={item.path} to={item.path} onClick={() => setMoreOpen(false)}
                          className={cn('flex flex-col items-center gap-1.5 p-3 rounded-2xl text-center transition-all',
                            location.pathname === item.path ? 'bg-brand-50 dark:bg-brand-900/20' : 'bg-gray-50 dark:bg-gray-800')}>
                          <item.icon size={22} className={item.color} />
                          <span className="text-xs font-medium text-gray-700 dark:text-gray-300 leading-tight">{t(item.labelKey)}</span>
                        </Link>
                      ))}
                    </div>
                  </div>
                ))}

                {/* Λογαριασμός */}
                {isAuthenticated ? (
                  <>
                    <p className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">{t('nav.account')}</p>
                    <div className="space-y-1">
                      {[
                        { to: '/profile',  icon: User,        label: t('nav.profile') },
                        { to: '/my-pets',  icon: PawPrint,    label: t('nav.myPets') },
                        { to: '/bookings', icon: Calendar,    label: t('nav.myBookings') },
                        { to: '/orders',   icon: ShoppingBag, label: t('nav.orders') },
                        { to: '/wishlist', icon: Heart,       label: t('nav.wishlist') },
                        { to: '/my-offers', icon: Tag,        label: t('care.menu.offers') },
                        { to: '/inbox',    icon: Inbox,       label: t('pgInbox.title') },
                        ...workLinks,
                      ].map(item => (
                        <Link key={item.to} to={item.to} onClick={() => setMoreOpen(false)}
                          className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <item.icon size={18} className="text-gray-400 shrink-0" />
                          {item.label}
                          {item.to === '/inbox' && inboxBadge}
                        </Link>
                      ))}
                      {(user?.role === 'service_provider' || user?.role === 'both' || user?.role === 'admin') && (
                        <Link to="/provider" onClick={() => setMoreOpen(false)}
                          className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                          <Settings size={18} className="text-gray-400 shrink-0" />
                          {t('nav.providerDashboard')}
                        </Link>
                      )}
                      {user?.role === 'admin' && (
                        <Link to="/admin" onClick={() => setMoreOpen(false)}
                          className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-purple-600 hover:bg-purple-50 dark:hover:bg-purple-900/20 transition-colors">
                          <Shield size={18} className="shrink-0" />
                          {t('nav.admin')}
                        </Link>
                      )}
                      <button onClick={() => { setMoreOpen(false); logout() }}
                        className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                        <LogOut size={18} className="shrink-0" />
                        {t('nav.logout')}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex gap-2 mt-4">
                    <Link to="/login" onClick={() => setMoreOpen(false)} className="btn-secondary flex-1 text-center py-3 text-sm">{t('nav.login')}</Link>
                    <Link to="/register" onClick={() => setMoreOpen(false)} className="btn-primary flex-1 text-center py-3 text-sm">{t('auth.register')}</Link>
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ── DRAWERS ────────────────────────────────────────────── */}
      <CartDrawer open={cartOpen} onClose={() => setCartOpen(false)} />
      <NotificationsPanel open={notifOpen} onClose={() => setNotifOpen(false)} />
    </div>
  )
}
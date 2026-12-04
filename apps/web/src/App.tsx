import { Suspense, lazy } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { RouteSeo } from '@/seo/RouteSeo'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import toast from 'react-hot-toast'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { Toaster } from 'react-hot-toast'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/lib/i18n'
import { useAuthStore } from '@/store/auth'
import MainLayout from '@/components/layout/MainLayout'
import AuthLayout from '@/components/layout/AuthLayout'
import ProviderLayout from '@/components/layout/ProviderLayout'
import AdminLayout from '@/components/layout/AdminLayout'
import LoadingScreen from '@/components/ui/LoadingScreen'
import AiFeatureGuard from '@/components/guards/AiFeatureGuard'
import BirthDateGate from '@/components/BirthDateGate'
import PushPrompt from '@/components/PushPrompt'
import EmailVerifyBanner from '@/pages/auth/EmailVerifyBanner'

const Home              = lazy(() => import('@/pages/Home'))
const Social            = lazy(() => import('@/pages/Social'))
const Marketplace       = lazy(() => import('@/pages/Marketplace'))
const ProductDetail     = lazy(() => import('@/pages/ProductDetail'))
const Services          = lazy(() => import('@/pages/Services'))
const ServiceDetail     = lazy(() => import('@/pages/ServiceDetail'))
const AiPetHealth       = lazy(() => import('@/pages/AiPetHealth'))
const AiEmotion         = lazy(() => import('@/pages/AiEmotion'))
const AiStoolUrine      = lazy(() => import('@/pages/AiStoolUrine'))
const PetLegal          = lazy(() => import('@/pages/PetLegal'))
const PetPassport       = lazy(() => import('@/pages/PetPassport'))
const MyPatientsPage    = lazy(() => import('@/pages/MyPatientsPage'))      // κτηνίατρος: κοινόχρηστοι φάκελοι
const MyAppointmentsPage = lazy(() => import('@/pages/MyAppointmentsPage'))  // προσωπικό κλινικής: τα ραντεβού μου
const MyOffersPage      = lazy(() => import('@/pages/MyOffersPage'))        // στοχευμένες προσφορές παρόχων
const Shelters          = lazy(() => import('@/pages/Shelters'))
const WelfareOrgs       = lazy(() => import('@/pages/WelfareOrgs'))
const Playdates         = lazy(() => import('@/pages/Playdates'))
const Communities       = lazy(() => import('@/pages/Communities'))
const Telehealth        = lazy(() => import('@/pages/Telehealth'))
const TelehealthConfirmation = lazy(() => import('@/pages/TelehealthConfirmation'))
const Insurance         = lazy(() => import('@/pages/Insurance'))
const MyPets            = lazy(() => import('@/pages/MyPets'))
const PetDetail         = lazy(() => import('@/pages/PetDetail'))
const PetMedicalCenter  = lazy(() => import('@/pages/PetMedicalCenter'))
const PetTracker        = lazy(() => import('@/pages/PetTracker'))
const MyBookings        = lazy(() => import('@/pages/MyBookings'))
const Events            = lazy(() => import('@/pages/Events'))
const EventDetail       = lazy(() => import('@/pages/EventDetail'))
const EventConfirmation = lazy(() => import('@/pages/EventConfirmation'))
const BookingConfirmation = lazy(() => import('@/pages/BookingConfirmation'))
const Community         = lazy(() => import('@/pages/Community'))
const Forum             = lazy(() => import('@/pages/Forum'))
const ForumTopic        = lazy(() => import('@/pages/ForumTopic'))
const BreedExplorer     = lazy(() => import('@/pages/BreedExplorer'))
const BreedDetail       = lazy(() => import('@/pages/BreedDetail'))
const Profile           = lazy(() => import('@/pages/Profile'))
const Wishlist          = lazy(() => import('@/pages/Wishlist'))
const MyReviews         = lazy(() => import('@/pages/MyReviews'))
const Checkout          = lazy(() => import('@/pages/Checkout'))
const MyOrders          = lazy(() => import('@/pages/MyOrders'))
const OrderConfirmation = lazy(() => import('@/pages/OrderConfirmation'))
const PaymentReturn = lazy(() => import('@/pages/PaymentReturn'))
const MarketInsights    = lazy(() => import('@/pages/MarketInsights'))
const Login             = lazy(() => import('@/pages/auth/Login'))
const Register          = lazy(() => import('@/pages/auth/Register'))
const ForgotPassword    = lazy(() => import('@/pages/auth/ForgotPassword'))
const ResetPassword     = lazy(() => import('@/pages/auth/ResetPassword'))
const VerifyEmail       = lazy(() => import('@/pages/auth/VerifyEmail'))
const ProviderDashboard = lazy(() => import('@/pages/provider/ProviderDashboard'))
const ProviderPackagesPage = lazy(() => import('@/pages/provider/ProviderPackagesPage'))
const ProviderStaffPage = lazy(() => import('@/pages/provider/ProviderStaffPage'))
const ProviderVerificationPage = lazy(() => import('@/pages/ProviderVerificationPage'))
const AdminDashboard    = lazy(() => import('@/pages/admin/AdminDashboard'))
const AdminCatalogPage  = lazy(() => import('@/pages/admin/AdminCatalogPage'))
const AdminServicesPage = lazy(() => import('@/pages/admin/AdminServicesPage'))
const AdminPackagesPage = lazy(() => import('@/pages/admin/AdminPackagesPage'))
const AdminSubscriptionsPage = lazy(() => import('@/pages/admin/AdminSubscriptionsPage'))
const AdminAiPlansPage    = lazy(() => import('@/pages/admin/AdminAiPlansPage'))
const TrialPage           = lazy(() => import('@/pages/TrialPage'))
const PricingPage         = lazy(() => import('@/pages/PricingPage'))
const LoyaltyPage         = lazy(() => import('@/pages/LoyaltyPage'))
const PrivacyPolicyPage   = lazy(() => import('@/pages/PrivacyPolicyPage'))
const TermsOfServicePage  = lazy(() => import('@/pages/TermsOfServicePage'))
const MerchantAgreementPage = lazy(() => import('@/pages/MerchantAgreementPage'))
const DeleteAccountPage   = lazy(() => import('@/pages/DeleteAccountPage'))   // Google Play: δημόσιος σύνδεσμος διαγραφής
const CookiePreferencesPage = lazy(() => import('@/pages/CookiePreferencesPage'))
const AdminCommissionsPage = lazy(() => import('@/pages/admin/AdminCommissionsPage'))
const AdminLoyaltyPage     = lazy(() => import('@/pages/admin/AdminLoyaltyPage'))
const AdminMembershipPage  = lazy(() => import('@/pages/admin/AdminMembershipPage'))
const MembershipPage      = lazy(() => import('@/pages/MembershipPage'))
const PaymentsPage        = lazy(() => import('@/pages/PaymentsPage'))
const InboxPage = lazy(() => import('@/pages/InboxPage'))
const AdminMessagesPage    = lazy(() => import('@/pages/admin/AdminMessagesPage'))
const AdminContentPage     = lazy(() => import('@/pages/admin/AdminContentPage'))
const AdminAuditLogPage    = lazy(() => import('@/pages/admin/AdminAuditLogPage'))
const AdminGovernancePage  = lazy(() => import('@/pages/admin/AdminGovernancePage'))
const AdminTranslationsPage = lazy(() => import('@/pages/admin/AdminTranslationsPage'))
const AdminVerificationsPage = lazy(() => import('@/pages/admin/AdminVerificationsPage'))
const AdminRefundsPage    = lazy(() => import('@/pages/admin/AdminRefundsPage'))
const AdminPayoutsPage    = lazy(() => import('@/pages/admin/AdminPayoutsPage'))
const AdminDeletionRequestsPage = lazy(() => import('@/pages/admin/AdminDeletionRequestsPage'))
const AdminContactMessagesPage = lazy(() => import('@/pages/admin/AdminContactMessagesPage'))
const AdminProviderScanPage = lazy(() => import('@/pages/admin/AdminProviderScanPage'))   // Ε20
// Υιοθεσία ζώων
const AdoptionPage = lazy(() => import('@/pages/Adoption'))
const AdoptionDetail = lazy(() => import('@/pages/AdoptionDetail'))
const AdoptionManagePage = lazy(() => import('@/pages/AdoptionManage'))
const AdoptionApplicationsPage = lazy(() => import('@/pages/AdoptionApplications'))
const AdoptionApplicationPage = lazy(() => import('@/pages/AdoptionApplication'))
const AdminAdoptionPage = lazy(() => import('@/pages/admin/AdminAdoptionPage'))
const ProductSubscribe  = lazy(() => import('@/pages/ProductSubscribe'))
const NotFound          = lazy(() => import('@/pages/NotFound'))
const AboutPage         = lazy(() => import('@/pages/AboutPage'))
const HelpPage          = lazy(() => import('@/pages/HelpPage'))
const FaqPage           = lazy(() => import('@/pages/FaqPage'))
const ContactPage       = lazy(() => import('@/pages/ContactPage'))

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1, refetchOnWindowFocus: false },
    mutations: {
      /**
       * Last-resort failure notice for writes.
       *
       * A third of the mutations in the app had no onError of their own, so a
       * failed save or delete did nothing visible at all — the user pressed
       * delete, the row stayed, and nothing explained why. This default fires
       * only for those; any mutation that defines its own onError overrides
       * it and this never runs.
       *
       * 401 is excluded because the api interceptor already redirects to the
       * login page, and a toast on the way out is just noise.
       */
      onError: (err: any) => {
        if (err?.statusCode === 401) return
        toast.error(err?.message || err?.response?.data?.message || i18n.t('appShell.actionFailed'))
      },
    },
  },
})

// Αλλαγή γλώσσας → ξαναφόρτωση δεδομένων στη νέα γλώσσα (το api στέλνει
// Accept-Language). Επίπεδο module: ένας listener, όσο ζει η εφαρμογή.
const onLanguageChanged = () => { queryClient.invalidateQueries() }
i18n.on('languageChanged', onLanguageChanged)
// Στο dev, το HMR ξανατρέχει το module· αφαιρούμε τον παλιό listener.
import.meta.hot?.dispose(() => { i18n.off('languageChanged', onLanguageChanged) })

/**
 * Ολοκλήρωση σύνδεσης μέσω Google ή Facebook.
 *
 * ΤΙ ΑΛΛΑΞΕ
 *   Πριν, το backend επέστρεφε τον χρήστη με το JWT και ολόκληρο το προφίλ
 *   μέσα στο URL. Έμεναν στο ιστορικό του browser, ταξίδευαν στην κεφαλίδα
 *   Referer προς κάθε τρίτο script, και καταγράφονταν στα logs του
 *   Cloudflare και του Railway — ένα τοκεν επτά ημερών σε τέσσερα σημεία
 *   που δεν ελέγχουμε.
 *
 *   Τώρα επιστρέφει στο /auth/complete μόνο με έναν τυχαίο κωδικό που ζει
 *   δύο λεπτά. Τον ανταλλάσσουμε εδώ με POST, οπότε το τοκεν φτάνει στο
 *   σώμα της απάντησης και δεν γράφεται πουθενά. Ο κωδικός καταναλώνεται
 *   με την πρώτη χρήση: αν κάποιος τον βρει στο ιστορικό, δεν ισχύει πια.
 *
 * ΓΙΑΤΙ ΣΕ ΕΠΙΠΕΔΟ MODULE
 *   Τρέχει πριν από οποιονδήποτε κώδικα React, γράφει κατευθείαν στο
 *   localStorage με τη μορφή που περιμένει το Zustand, και μετά κάνει σκληρή
 *   πλοήγηση ώστε η εφαρμογή να ξεκινήσει από την αρχή με τη συνεδρία στη
 *   θέση της. Ο χειρισμός μέσα σε useEffect άφηνε την πρώτη απεικόνιση
 *   αποσυνδεδεμένη.
 */
if (typeof window !== 'undefined' && window.location.pathname === '/auth/complete') {
  const code = new URLSearchParams(window.location.search).get('code')
  const API = import.meta.env.VITE_API_URL || 'http://localhost:4000/api'

  if (code) {
    fetch(`${API}/auth/exchange`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
    })
      .then(r => r.ok ? r.json() : Promise.reject(new Error('exchange failed')))
      .then(({ user, token }) => {
        localStorage.setItem('globipet-auth', JSON.stringify({
          state: { user, token, isAuthenticated: true },
          version: 0,
        }))
        window.location.replace('/')
      })
      .catch(err => {
        console.error('OAuth exchange failed', err)
        window.location.replace('/login?error=exchange_failed')
      })
  } else {
    window.location.replace('/login?error=no_code')
  }
}

function OAuthHandler() {
  // The work happens above at module scope. This component exists only
  // so <OAuthHandler /> in the JSX below keeps compiling.
  return null
}

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  const location = useLocation()
  // Ε16: μετά τη σύνδεση επιστροφή στη σελίδα που ζητήθηκε (π.χ. σύνδεσμος
  // ειδοποίησης /communities/:id). Το Login δέχεται μόνο εσωτερική διαδρομή.
  const back = location.pathname + location.search
  return isAuthenticated ? <>{children}</> : <Navigate to={back && back !== '/' ? `/login?redirect=${encodeURIComponent(back)}` : '/login'} replace />
}

function ProviderRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  const canAccess = user?.role === 'service_provider' || user?.role === 'both' || user?.role === 'admin'
  return canAccess ? <>{children}</> : <Navigate to="/" replace />
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { user } = useAuthStore()
  return user?.role === 'admin' ? <>{children}</> : <Navigate to="/" replace />
}

export default function App() {
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <OAuthHandler />
          {/* SEO: τίτλος/περιγραφή/canonical ανά σελίδα και στην πλοήγηση εντός εφαρμογής. */}
          <RouteSeo />
          {/* Ε12: «Επιβεβαίωσε το email σου — Ξαναστείλε», πάνω από κάθε layout. */}
          <EmailVerifyBanner />
          {/* Ε13: λογαριασμός χωρίς ημερομηνία γέννησης (Google/Facebook) →
              μόνο η οθόνη συμπλήρωσης, εκτός από τις νομικές σελίδες. */}
          <BirthDateGate>
          <Suspense fallback={<LoadingScreen />}>
            <Routes>
              <Route element={<AuthLayout />}>
                <Route path="/login"           element={<Login />} />
                <Route path="/register"        element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password"  element={<ResetPassword />} />
              </Route>
              {/* Ε12: ο σύνδεσμος του email επιβεβαίωσης. Εκτός AuthLayout, γιατί
                  εκείνο στέλνει τον συνδεδεμένο χρήστη στην αρχική — κι εδώ
                  έρχεται συχνά ήδη συνδεδεμένος. */}
              <Route path="/verify-email"      element={<VerifyEmail />} />

              <Route element={<MainLayout />}>
                <Route path="/"                element={<Home />} />
                <Route path="/about"           element={<AboutPage />} />
                <Route path="/help"            element={<HelpPage />} />
                <Route path="/faq"             element={<FaqPage />} />
                <Route path="/contact"         element={<ContactPage />} />
                <Route path="/social"          element={<Social />} />
                <Route path="/marketplace"     element={<Marketplace />} />
                <Route path="/marketplace/:id" element={<ProductDetail />} />
                <Route path="/marketplace/:id/subscribe" element={<PrivateRoute><ProductSubscribe /></PrivateRoute>} />
                <Route path="/services"        element={<Services />} />
                <Route path="/services/:id"    element={<ServiceDetail />} />
                <Route path="/events"          element={<Events />} />
                <Route path="/events/:id"      element={<EventDetail />} />
                {/* Επιστροφή από τη Viva μετά την πληρωμή εκδήλωσης (successUrl στο
                    routes/events.ts). Χωρίς PrivateRoute — βλ. EventConfirmation. */}
                <Route path="/events/:id/confirmation" element={<EventConfirmation />} />
                <Route path="/breeds"          element={<BreedExplorer />} />
                <Route path="/breeds/:id"      element={<BreedDetail />} />
                <Route path="/forum"           element={<Forum />} />
                <Route path="/forum/:id"       element={<ForumTopic />} />
                <Route path="/insurance"       element={<Insurance />} />
                <Route path="/ai-health"       element={<PrivateRoute><AiFeatureGuard><AiPetHealth /></AiFeatureGuard></PrivateRoute>} />
                <Route path="/ai-emotion"      element={<PrivateRoute><AiFeatureGuard><AiEmotion /></AiFeatureGuard></PrivateRoute>} />
                <Route path="/ai-stool-urine"  element={<PrivateRoute><AiFeatureGuard><AiStoolUrine /></AiFeatureGuard></PrivateRoute>} />
                <Route path="/trial"           element={<TrialPage />} />
                <Route path="/pricing"         element={<PricingPage />} />
                {/* Πρόγραμμα επιβράβευσης: δημόσιο (κανόνες)· συνδεδεμένος βλέπει και την πρόοδό του. */}
                <Route path="/loyalty"         element={<LoyaltyPage />} />
                {/* Ε18 — GlobiPet Plus: δημόσιο (οφέλη/τιμή)· συνδεδεμένος βλέπει και την κατάστασή του. */}
                <Route path="/membership"      element={<MembershipPage />} />
                <Route path="/privacy"         element={<PrivacyPolicyPage />} />
                <Route path="/terms"           element={<TermsOfServicePage />} />
                <Route path="/merchant-agreement" element={<MerchantAgreementPage />} />
                <Route path="/delete-account"  element={<DeleteAccountPage />} />
                <Route path="/account-deletion" element={<DeleteAccountPage />} />
                <Route path="/cookies"         element={<CookiePreferencesPage />} />
                <Route path="/legal"           element={<PetLegal />} />
                <Route path="/passport"        element={<PrivateRoute><PetPassport /></PrivateRoute>} />
                <Route path="/my-patients"     element={<PrivateRoute><MyPatientsPage /></PrivateRoute>} />
                <Route path="/my-appointments" element={<PrivateRoute><MyAppointmentsPage /></PrivateRoute>} />
                <Route path="/my-offers"       element={<PrivateRoute><MyOffersPage /></PrivateRoute>} />
                <Route path="/shelters"       element={<Shelters />} />
                <Route path="/welfare-organisations" element={<WelfareOrgs />} />
                {/* Υιοθεσία: ο κατάλογος και η σελίδα ζώου είναι δημόσια· τα υπόλοιπα με λογαριασμό. */}
                <Route path="/adoption"       element={<AdoptionPage />} />
                <Route path="/adoption/manage" element={<PrivateRoute><AdoptionManagePage /></PrivateRoute>} />
                <Route path="/adoption/applications" element={<PrivateRoute><AdoptionApplicationsPage /></PrivateRoute>} />
                <Route path="/adoption/applications/:id" element={<PrivateRoute><AdoptionApplicationPage /></PrivateRoute>} />
                <Route path="/adoption/:id"   element={<AdoptionDetail />} />
                <Route path="/playdates"       element={<PrivateRoute><Playdates /></PrivateRoute>} />
                <Route path="/communities"     element={<PrivateRoute><Communities /></PrivateRoute>} />
                <Route path="/communities/:id" element={<PrivateRoute><Communities /></PrivateRoute>} />
                <Route path="/telehealth"      element={<PrivateRoute><Telehealth /></PrivateRoute>} />
                <Route path="/telehealth/:id/confirmation" element={<TelehealthConfirmation />} />
                <Route path="/my-pets"         element={<PrivateRoute><MyPets /></PrivateRoute>} />
                <Route path="/my-pets/:id"     element={<PrivateRoute><PetDetail /></PrivateRoute>} />
                <Route path="/medical-center"  element={<PrivateRoute><PetMedicalCenter /></PrivateRoute>} />
                <Route path="/tracker"         element={<PrivateRoute><PetTracker /></PrivateRoute>} />
                <Route path="/bookings"        element={<PrivateRoute><MyBookings /></PrivateRoute>} />
                {/* Επιστροφή από τη Viva μετά την πληρωμή κράτησης (successUrl στο
                    routes/bookings.ts). Χωρίς PrivateRoute — βλ. BookingConfirmation. */}
                <Route path="/bookings/:id/confirmation" element={<BookingConfirmation />} />
                <Route path="/community"       element={<PrivateRoute><Community /></PrivateRoute>} />
                <Route path="/profile"         element={<PrivateRoute><Profile /></PrivateRoute>} />
                {/* Ε18 — πληρωμές, αποδεικτικά, κάρτα συνδρομών (return_url του Stripe portal). */}
                <Route path="/account/payments" element={<PrivateRoute><PaymentsPage /></PrivateRoute>} />
                <Route path="/inbox"           element={<PrivateRoute><InboxPage /></PrivateRoute>} />
                <Route path="/wishlist"        element={<PrivateRoute><Wishlist /></PrivateRoute>} />
                <Route path="/my-reviews"      element={<PrivateRoute><MyReviews /></PrivateRoute>} />
                <Route path="/checkout"        element={<PrivateRoute><Checkout /></PrivateRoute>} />
                <Route path="/orders"          element={<PrivateRoute><MyOrders /></PrivateRoute>} />
                <Route path="/orders/:id"      element={<PrivateRoute><OrderConfirmation /></PrivateRoute>} />
                {/* Viva redirects here after a card payment — see successUrl in
                    lib/viva.ts. The route did not exist, so a customer who had
                    just been charged landed on the 404 page. */}
                {/* Χωρίς PrivateRoute: όποιος πλήρωσε από το κινητό γυρίζει εδώ
                    χωρίς σύνδεση στο web και παίρνει σύνδεσμο πίσω στην εφαρμογή. */}
                <Route path="/orders/:id/confirmation" element={<OrderConfirmation />} />
                {/* Κοινή Success/Failure URL της πηγής πληρωμής στη Viva. */}
                <Route path="/payment/return" element={<PaymentReturn />} />
                <Route path="/market-insights" element={<PrivateRoute><MarketInsights /></PrivateRoute>} />
              </Route>

              <Route element={<ProviderRoute><ProviderLayout /></ProviderRoute>}>
                <Route path="/provider"          element={<ProviderDashboard />} />
                <Route path="/provider/packages" element={<ProviderPackagesPage />} />
                <Route path="/provider/staff"    element={<ProviderStaffPage />} />
                <Route path="/provider/verification" element={<ProviderVerificationPage />} />
                <Route path="/provider/*"        element={<ProviderDashboard />} />
              </Route>

              <Route element={<AdminRoute><AdminLayout /></AdminRoute>}>
                <Route path="/admin"               element={<AdminDashboard />} />
                <Route path="/admin/catalog"       element={<AdminCatalogPage />} />
                <Route path="/admin/services"      element={<AdminServicesPage />} />
                <Route path="/admin/packages"      element={<AdminPackagesPage />} />
                <Route path="/admin/subscriptions" element={<AdminSubscriptionsPage />} />
                <Route path="/admin/ai-plans"      element={<AdminAiPlansPage />} />
                <Route path="/admin/commissions"   element={<AdminCommissionsPage />} />
                <Route path="/admin/loyalty"       element={<AdminLoyaltyPage />} />
                <Route path="/admin/membership"    element={<AdminMembershipPage />} />
                <Route path="/admin/messages"      element={<AdminMessagesPage />} />
                <Route path="/admin/content"       element={<AdminContentPage />} />
                <Route path="/admin/audit-logs"    element={<AdminAuditLogPage />} />
                <Route path="/admin/governance"    element={<AdminGovernancePage />} />
                {/* AdminLayout has linked to this since the translations
                    manager was built, but the route was never added — the
                    menu item fell through to /admin/* and showed the
                    dashboard, so the page was unreachable. */}
                <Route path="/admin/translations"  element={<AdminTranslationsPage />} />
                <Route path="/admin/verifications" element={<AdminVerificationsPage />} />
                <Route path="/admin/refunds"       element={<AdminRefundsPage />} />
                <Route path="/admin/payouts"       element={<AdminPayoutsPage />} />
                <Route path="/admin/deletion-requests" element={<AdminDeletionRequestsPage />} />
                <Route path="/admin/contact-messages" element={<AdminContactMessagesPage />} />
                <Route path="/admin/provider-scan" element={<AdminProviderScanPage />} />
                <Route path="/admin/adoption"     element={<AdminAdoptionPage />} />
                <Route path="/admin/*"             element={<AdminDashboard />} />
              </Route>
              <Route path="*"        element={<NotFound />} />
            </Routes>
          </Suspense>
          </BirthDateGate>
        </BrowserRouter>

        {/* Ε13: χωρίς cookie banner — δεν χρησιμοποιούμε cookies στατιστικών ή
            διαφήμισης, και τα απαραίτητα δεν απαιτούν συγκατάθεση. Οι
            πληροφορίες και τα ενημερωτικά email: /cookies (σύνδεσμος στο footer). */}
        {/* Εμφανίζεται μόνο σε συνδεδεμένο χρήστη που δεν έχει αποφασίσει
            ακόμα, έξι δευτερόλεπτα μετά, και το πολύ μία φορά τον μήνα. */}
        <PushPrompt />
        <Toaster position="top-right" toastOptions={{
          duration: 4000,
          style: { borderRadius: '12px', background: '#1a1a1a', color: '#fff', fontSize: '14px' },
        }} />
        <ReactQueryDevtools initialIsOpen={false} />
      </QueryClientProvider>
    </I18nextProvider>
  )
}
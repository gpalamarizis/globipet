import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Package, ChevronRight, ShoppingBag, Truck } from 'lucide-react'
import { useAuthStore } from '@/store/auth'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'
import toast from 'react-hot-toast'
import { dateLocale } from '@/lib/dates'
import OrderReturns from '@/components/features/marketplace/OrderReturns'

const statusColors: Record<string, string> = {
  pending: 'bg-yellow-100 text-yellow-700',
  confirmed: 'bg-blue-100 text-blue-700',
  // The subscription webhook creates each monthly delivery order with
  // status 'processing'. It had no entry here, so those orders rendered
  // with the grey fallback and an untranslated status key.
  processing: 'bg-indigo-100 text-indigo-700',
  shipped: 'bg-purple-100 text-purple-700',
  delivered: 'bg-green-100 text-green-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function MyOrders() {
  const { t, i18n } = useTranslation()
  const { isAuthenticated } = useAuthStore()

  const { data: orders = [], isLoading } = useQuery({
    queryKey: ['my-orders'],
    queryFn: () => api.get('/orders/my').then(r => r.data?.data ?? []),
    enabled: isAuthenticated,
  })

  // Απλήρωτη παραγγελία (π.χ. εγκατέλειψε τη σελίδα πληρωμής): «Πληρωμή»
  // ξανανοίγει τη Viva για την ΙΔΙΑ παραγγελία (POST /orders/viva/checkout),
  // «Ακύρωση» την ακυρώνει (POST /orders/:id/cancel, μόνο απλήρωτη) — όπως στο κινητό.
  const qc = useQueryClient()
  const pay = useMutation({
    mutationFn: (orderId: string) => api.post('/orders/viva/checkout', { order_id: orderId }).then(r => r.data),
    onSuccess: (data: any) => {
      if (data?.checkoutUrl) { window.location.href = data.checkoutUrl; return }
      toast.error(t('checkout.err_no_page'))
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.message || t('checkout.err_order'))
      qc.invalidateQueries({ queryKey: ['my-orders'] })
    },
  })
  const cancel = useMutation({
    mutationFn: (orderId: string) => api.post(`/orders/${orderId}/cancel`, {}),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['my-orders'] })
      toast.success(t('ordersPay.cancelled'))
    },
    onError: (e: any) => {
      toast.error(e?.response?.data?.message || t('common.error'))
      qc.invalidateQueries({ queryKey: ['my-orders'] })
    },
  })
  const busy = pay.isPending || cancel.isPending

  if (!isAuthenticated) return (
    <div className="page-container py-16 text-center">
      <p className="text-4xl mb-3">🔒</p>
      <p className="font-semibold text-gray-900 dark:text-white mb-2">{t('authExtra.requiredTitle')}</p>
      <Link to="/login" className="btn-primary inline-block">{t('auth.login')}</Link>
    </div>
  )

  return (
    <div className="page-container py-8 pb-24 lg:pb-8 max-w-2xl mx-auto">
      <h1 className="text-2xl font-display font-bold text-gray-900 dark:text-white mb-6">{t('orders.title')}</h1>

      {isLoading ? (
        <div className="space-y-3">{[1,2,3].map(i => <div key={i} className="card p-5"><div className="skeleton h-20 w-full"/></div>)}</div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16">
          <ShoppingBag size={48} className="mx-auto text-gray-300 mb-4" />
          <h3 className="font-bold text-gray-900 dark:text-white mb-2">{t('orders.noOrders')}</h3>
          <p className="text-gray-500 mb-6">{t('orders.noOrdersDesc')}</p>
          <Link to="/marketplace" className="btn-primary">{t('orders.shop')}</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order: any, i: number) => {
            // Τα είδη και ο αριθμός αποστολής, όπως στη λίστα του κινητού.
            const lines: any[] = Array.isArray(order.items) ? order.items : []
            const payable = order.payment_status === 'unpaid' && order.status !== 'cancelled'
            return (
            <motion.div key={order.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }}
              className="card hover:shadow-md transition-shadow">
              <Link to={`/orders/${order.id}`} className="p-5 block">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-brand-50 dark:bg-brand-900/20 flex items-center justify-center shrink-0">
                    <Package size={20} className="text-brand-900" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <p className="font-semibold text-gray-900 dark:text-white text-sm">
                        {t('orders.orderNumber')} #{order.id?.slice(0, 8).toUpperCase()}
                      </p>
                      <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', statusColors[order.status] || 'bg-gray-100 text-gray-700')}>
                        {String(t(`orders.status.${order.status}`, order.status))}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      {new Date(order.created_at).toLocaleDateString(dateLocale(i18n.language), { day: '2-digit', month: 'long', year: 'numeric' })}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-gray-900 dark:text-white">€{order.total_amount?.toFixed(2)}</p>
                    <ChevronRight size={16} className="text-gray-400 ml-auto mt-1" />
                  </div>
                </div>
                {lines.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-1.5">
                    {lines.slice(0, 3).map((it: any, j: number) => (
                      <div key={j} className="flex items-center gap-3 text-xs">
                        <div className="w-7 h-7 rounded-md bg-gray-100 dark:bg-gray-800 overflow-hidden shrink-0 flex items-center justify-center">
                          {it.image ? <img src={it.image} alt="" className="w-full h-full object-cover" /> : <Package size={12} className="text-gray-300" />}
                        </div>
                        <span className="flex-1 min-w-0 truncate text-gray-700 dark:text-gray-300">{it.name || it.product_name}</span>
                        <span className="text-gray-500 font-medium shrink-0">×{it.quantity}</span>
                      </div>
                    ))}
                    {lines.length > 3 && (
                      <p className="text-xs text-gray-400 pl-10">{t('orders.andMore', { count: lines.length - 3 })}</p>
                    )}
                  </div>
                )}
                {/* Marketplace: μία αποστολή ανά πωλητή, με κατάσταση και αριθμό αποστολής. */}
                {Array.isArray(order.shipments) && order.shipments.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 space-y-1.5">
                    {order.shipments.length > 1 && (
                      <p className="text-xs text-gray-500">{t('merchant.shipments.perSeller', { count: order.shipments.length })}</p>
                    )}
                    {order.shipments.map((sh: any) => {
                      const st = sh.status === 'pending' ? 'processing' : sh.status
                      return (
                        <div key={sh.id} className="flex items-center gap-2 text-xs">
                          <Truck size={13} className="text-gray-400 shrink-0" />
                          <span className="flex-1 min-w-0 truncate text-gray-700 dark:text-gray-300">
                            {sh.seller_name ? t('merchant.shipments.from', { seller: sh.seller_name }) : t('merchant.shipments.title')}
                            {sh.tracking_number ? ` · ${sh.carrier ? `${sh.carrier} ` : ''}${sh.tracking_number}` : ''}
                          </span>
                          <span className={cn('px-2 py-0.5 rounded-full font-medium shrink-0', statusColors[st] || 'bg-gray-100 text-gray-700')}>
                            {t(`merchant.orders.st_${st}`)}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                )}
                {!!order.tracking_number && (
                  <p className="mt-3 flex items-center gap-2 text-xs font-medium text-blue-700 bg-blue-50 dark:bg-blue-900/20 rounded-lg px-3 py-2">
                    <Truck size={13} /> {t('orders.tracking', { code: order.tracking_number })}
                  </p>
                )}
              </Link>
              {/* Υπαναχώρηση / επιστροφή προϊόντος ανά αποστολή (έξω από τον σύνδεσμο της κάρτας). */}
              <OrderReturns order={order} />
              {payable && (
                <div className="px-5 pb-4 flex items-center gap-2 flex-wrap">
                  <p className="text-xs text-yellow-700 flex-1 min-w-[140px]">{t('ordersPay.unpaidHint')}</p>
                  <button onClick={() => { if (confirm(t('ordersPay.confirmCancel'))) cancel.mutate(order.id) }} disabled={busy}
                    className="btn-secondary text-xs px-3 py-1.5 text-red-600 border-red-200 hover:bg-red-50 disabled:opacity-60">
                    {t('ordersPay.cancel')}
                  </button>
                  <button onClick={() => pay.mutate(order.id)} disabled={busy}
                    className="btn-primary text-xs px-3 py-1.5 disabled:opacity-60">
                    {pay.isPending && pay.variables === order.id ? t('common.loading') : t('ordersPay.pay')}
                  </button>
                </div>
              )}
            </motion.div>
            )
          })}
        </div>
      )}
    </div>
  )
}

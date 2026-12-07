import axios from 'axios'
import { useToast } from 'vue-toastification'
import { askForCode } from '@ecom/ui/composables/useTwoFactorChallenge.js'

const BASE = import.meta.env.VITE_VENDOR_API_URL || 'http://localhost:8000/api/v1'

export const client = axios.create({
  baseURL: BASE,
  headers: { Accept: 'application/json' },
  timeout: 20000,
})

client.interceptors.request.use(cfg => {
  const t = localStorage.getItem('vendor_token')
  if (t) cfg.headers.Authorization = `Bearer ${t}`
  return cfg
})

let inactiveRedirectLock = false
let onVendorInactiveHandler = null

export function setVendorInactiveHandler(fn) {
  onVendorInactiveHandler = fn
}

client.interceptors.response.use(r => r, async err => {
  if (err.response?.status === 401) {
    localStorage.removeItem('vendor_token')
    localStorage.removeItem('vendor_user')
    localStorage.removeItem('vendor_shop')
    if (window.location.pathname !== '/login') {
      window.location.href = '/login'
    }
  } else if (err.response?.status === 403 && err.response?.data?.code === 'VENDOR_NOT_ACTIVE') {
    const payload = err.response.data.data || {}
    if (!inactiveRedirectLock) {
      inactiveRedirectLock = true
      useToast().warning(err.response.data.message || 'Your shop account is currently inactive.')
      if (onVendorInactiveHandler) {
        onVendorInactiveHandler(payload)
      }
      setTimeout(() => { inactiveRedirectLock = false }, 2500)
    }
  } else if (err.response?.status === 403) {
    useToast().error(err.response?.data?.message || 'Access denied.')
  } else if (err.response?.status === 500) {
    useToast().error('Server error. Please try again.')
  }

  // A payout wants a two-factor code: ask, then replay it once with the code in
  // the header. The server remembers the confirmation for its step-up window.
  if (
    err.response?.status === 423
    && err.response?.data?.code === 'two_factor_required'
    && !err.config?._twoFactorRetry
  ) {
    const code = await askForCode(err.response.data.message)
    if (code) {
      err.config._twoFactorRetry = true
      err.config.headers = { ...(err.config.headers || {}), 'X-2FA-Code': code }
      return client.request(err.config)
    }
  }

  return Promise.reject(err)
})

// ═══════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════
export const authApi = {
  login:       d => client.post('/auth/vendor/login', d),
  sendOtp:     d => client.post('/auth/vendor/otp/send', d),
  verifyOtp:   d => client.post('/auth/vendor/otp/verify', d),
  logout:      () => client.post('/auth/logout'),
  me:          () => client.get('/auth/me'),
  register:    d => client.post('/auth/vendor/register', d),
}

// Two-factor (P4.6)
export const twoFactorApi = {
  status:    () => client.get('/auth/2fa/status'),
  enrol:     () => client.post('/auth/2fa/enrol'),
  confirm:   code => client.post('/auth/2fa/confirm', { code }),
  challenge: code => client.post('/auth/2fa/challenge', { code }),
  disable:   password => client.delete('/auth/2fa', { data: { password } }),
}

// ═══════════════════════════════════════════
// VENDOR PROFILE & SHOP
// ═══════════════════════════════════════════
export const vendorApi = {
  profile:        ()   => client.get('/vendor/profile'),
  updateProfile:  d    => client.post('/vendor/profile?_method=PUT', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadDocument: d    => client.post('/vendor/documents', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  documents:      ()   => client.get('/vendor/documents'),
  deleteDocument: uuid => client.delete(`/vendor/documents/${uuid}`),
  followers:      p    => client.get('/vendor/followers', { params: p }),
}

// ═══════════════════════════════════════════
// PAYOUT BANK ACCOUNTS & SHOP ADDRESSES
// ═══════════════════════════════════════════
export const bankAccountApi = {
  list:       ()       => client.get('/vendor/bank-accounts'),
  store:      d        => client.post('/vendor/bank-accounts', d),
  update:     (id, d)  => client.put(`/vendor/bank-accounts/${id}`, d),
  setDefault: id       => client.post(`/vendor/bank-accounts/${id}/default`),
  destroy:    id       => client.delete(`/vendor/bank-accounts/${id}`),
}

export const addressApi = {
  list:       ()       => client.get('/vendor/addresses'),
  store:      d        => client.post('/vendor/addresses', d),
  update:     (id, d)  => client.put(`/vendor/addresses/${id}`, d),
  setDefault: id       => client.post(`/vendor/addresses/${id}/default`),
  destroy:    id       => client.delete(`/vendor/addresses/${id}`),
}

// ═══════════════════════════════════════════
// CATALOG (vendor-scoped categories & brands)
// ═══════════════════════════════════════════
export const categoryApi = {
  list:  p => client.get('/vendor/categories', { params: p }),
  store: d => client.post('/vendor/categories/store', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
}

export const brandApi = {
  list:  p => client.get('/vendor/brands', { params: p }),
  store: d => client.post('/vendor/brands/store', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
}

// ═══════════════════════════════════════════
// PRODUCTS (vendor-scoped)
// ═══════════════════════════════════════════
export const productApi = {
  list:             p        => client.get('/vendor/products', { params: p }),
  wishlisted:       p        => client.get('/vendor/wishlist-products', { params: p }),
  show:             uuid     => client.get(`/vendor/products/${uuid}`),
  store:            d        => client.post('/vendor/products', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  update:           (uuid,d) => client.post(`/vendor/products/${uuid}?_method=PUT`, d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadImage:      d        => client.post('/vendor/products/upload-image', d, { headers: { 'Content-Type': 'multipart/form-data' } }),
  uploadVideo:      d        => client.post('/vendor/products/upload-video', d, { headers: { 'Content-Type': 'multipart/form-data' }, timeout: 120000 }),
  destroy:          uuid     => client.delete(`/vendor/products/${uuid}`),
  submit:           uuid     => client.post(`/vendor/products/${uuid}/submit`),
  withdraw:         uuid     => client.post(`/vendor/products/${uuid}/withdraw`),
  pause:            uuid     => client.post(`/vendor/products/${uuid}/pause`),
}

// ═══════════════════════════════════════════
// PRODUCT Q&A (vendor-scoped)
// ═══════════════════════════════════════════
export const questionApi = {
  list:   p          => client.get('/vendor/questions', { params: p }),
  answer: (uuid, d)  => client.post(`/vendor/questions/${uuid}/answer`, d),
}

// ═══════════════════════════════════════════
// ORDERS (vendor-scoped)
// ═══════════════════════════════════════════
export const orderApi = {
  list:                p      => client.get('/vendor/orders', { params: p }),
  stats:               ()     => client.get('/vendor/orders/stats'),
  show:                id     => client.get(`/vendor/orders/${id}`),
  updateStatus:        (id,d) => client.patch(`/vendor/orders/${id}/status`, d),
  bulkStatus:          d      => client.post('/vendor/orders/bulk-status', d),
  updateTracking:      (id,d) => client.patch(`/vendor/orders/${id}/tracking`, d),
  pack:                (id,d) => client.post(`/vendor/orders/${id}/pack`, d),
  dispatch:            (id,d) => client.post(`/vendor/orders/${id}/dispatch`, d),
  packingSlip:         id     => client.get(`/vendor/orders/${id}/packing-slip`),
  cancelRequests:      p      => client.get('/vendor/cancel-requests', { params: p }),
  reviewCancelRequest: (id,d) => client.patch(`/vendor/cancel-requests/${id}`, d),
}

export const returnApi = {
  list:     p      => client.get('/vendor/returns', { params: p }),
  show:     id     => client.get(`/vendor/returns/${id}`),
  review:   (id,d) => client.patch(`/vendor/returns/${id}/review`, d),
  submitQc: (id,d) => client.post(`/vendor/returns/${id}/qc`, d),
}

// ═══════════════════════════════════════════
// INVENTORY & WAREHOUSES
// ═══════════════════════════════════════════
export const inventoryApi = {
  list:             p        => client.get('/vendor/inventory', { params: p }),
  summary:          ()       => client.get('/vendor/inventory/summary'),
  lowStock:         ()       => client.get('/vendor/inventory/low-stock'),
  outOfStock:       ()       => client.get('/vendor/inventory/out-of-stock'),
  adjust:           d        => client.post('/vendor/inventory/adjust', d),
  logs:             p        => client.get('/vendor/inventory/logs', { params: p }),
  transfers:        p        => client.get('/vendor/inventory/transfers', { params: p }),
  createTransfer:   d        => client.post('/vendor/inventory/transfers', d),
  dispatchTransfer: id       => client.post(`/vendor/inventory/transfers/${id}/dispatch`),
  receiveTransfer:  id       => client.post(`/vendor/inventory/transfers/${id}/receive`),
  cancelTransfer:   id       => client.post(`/vendor/inventory/transfers/${id}/cancel`),
}

export const warehouseApi = {
  list:        p      => client.get('/vendor/warehouses', { params: p }),
  store:       d      => client.post('/vendor/warehouses', d),
  show:        id     => client.get(`/vendor/warehouses/${id}`),
  update:      (id,d) => client.put(`/vendor/warehouses/${id}`, d),
  destroy:     id     => client.delete(`/vendor/warehouses/${id}`),
  stocks:      (id,p) => client.get(`/vendor/warehouses/${id}/stocks`, { params: p }),
  adjustStock: (id,d) => client.post(`/vendor/warehouses/${id}/stocks/adjust`, d),
}

// ═══════════════════════════════════════════
// WALLET & FINANCE
// ═══════════════════════════════════════════
export const financeApi = {
  wallet:       ()  => client.get('/vendor/finance/wallet'),
  transactions: p   => client.get('/vendor/finance/transactions', { params: p }),
  commissions:  p   => client.get('/vendor/finance/commissions', { params: p }),
  payouts:      p   => client.get('/vendor/finance/payouts', { params: p }),
  requestPayout: d  => client.post('/vendor/finance/payouts', d),
  settlements:  p   => client.get('/vendor/finance/settlements', { params: p }),
  codCollections: p => client.get('/vendor/finance/cod-collections', { params: p }),
}

// ═══════════════════════════════════════════
// COUPONS (vendor-scoped)
// ═══════════════════════════════════════════
export const couponApi = {
  list:    p      => client.get('/vendor/coupons', { params: p }),
  store:   d      => client.post('/vendor/coupons', d),
  update:  (id,d) => client.put(`/vendor/coupons/${id}`, d),
  destroy: id     => client.delete(`/vendor/coupons/${id}`),
}

// ═══════════════════════════════════════════
// REVIEWS (vendor-scoped)
// ═══════════════════════════════════════════
export const reviewApi = {
  list:    p  => client.get('/vendor/reviews', { params: p }),
  reply:   (id,d) => client.post(`/vendor/reviews/${id}/reply`, d),
}

// ═══════════════════════════════════════════
// SHIPPING (vendor-scoped)
// ═══════════════════════════════════════════
export const shippingApi = {
  summary:        ()     => client.get('/vendor/shipping/summary'),
  couriers:       p      => client.get('/vendor/shipping/couriers', { params: p }),
  shipments:      p      => client.get('/vendor/shipping/shipments', { params: p }),
  shipmentShow:   uuid   => client.get(`/vendor/shipping/shipments/${uuid}`),
  createShipment: d      => client.post('/vendor/shipping/shipments', d),
  assignCourier:  (u, d) => client.post(`/vendor/shipping/shipments/${u}/assign-courier`, d),
  updateShipment: (u, d) => client.post(`/vendor/shipping/shipments/${u}/status`, d),
  tracking:       uuid   => client.get(`/vendor/shipping/shipments/${uuid}/tracking`),
  awb:            uuid   => client.get(`/vendor/shipping/shipments/${uuid}/awb`, { responseType: 'blob' }),
  packingSlip:    uuid   => client.get(`/vendor/shipping/shipments/${uuid}/packing-slip`, { responseType: 'blob' }),
  pickups:        p      => client.get('/vendor/shipping/pickups', { params: p }),
  createPickup:   d      => client.post('/vendor/shipping/pickups', d),
  cancelPickup:   uuid   => client.post(`/vendor/shipping/pickups/${uuid}/cancel`),
}

// ═══════════════════════════════════════════
// SUPPORT TICKETS
// ═══════════════════════════════════════════
export const supportApi = {
  tickets:         p       => client.get('/support/tickets', { params: p }),
  ticketShow:      id      => client.get(`/support/tickets/${id}`),
  createTicket:    d       => client.post('/support/tickets', d),
  ticketMessage:   (id,d)  => client.post(`/support/tickets/${id}/messages`, d),
  faqs:            ()      => client.get('/support/faqs'),
}

// ═══════════════════════════════════════════
// DASHBOARD / STATS
// ═══════════════════════════════════════════
export const dashboardApi = {
  stats: () => client.get('/vendor/dashboard'),
}

// ═══════════════════════════════════════════
// STAFF (vendor-specific)
// ═══════════════════════════════════════════
export const staffApi = {
  list:     ()      => client.get('/vendor/staff'),
  store:    d       => client.post('/vendor/staff', d),
  invitations:      ()      => client.get('/vendor/staff/invitations'),
  invite:           d       => client.post('/vendor/staff/invitations', d),
  revokeInvitation: uuid    => client.delete(`/vendor/staff/invitations/${uuid}`),
  toggle:   id      => client.post(`/vendor/staff/${id}/toggle-status`),
  update:   (id,d)  => client.put(`/vendor/staff/${id}`, d),
  destroy:  id      => client.delete(`/vendor/staff/${id}`),
}

// ═══════════════════════════════════════════
// SETTINGS (vendor-specific)
// ═══════════════════════════════════════════
export const settingsApi = {
  list:   ()    => client.get('/vendor/settings'),
  update: d     => client.post('/vendor/settings', d),
}

// ═══════════════════════════════════════════
// NOTIFICATIONS
// ═══════════════════════════════════════════
export const notificationApi = {
  list:        p  => client.get('/notifications', { params: p }),
  markAsRead:  id => client.post(`/notifications/${id}/read`),
  markAllRead: () => client.post('/notifications/read-all'),
  destroy:     id => client.delete(`/notifications/${id}`),
}

const BASE = import.meta.env.VITE_API_BASE_URL || ''

async function request(path, options = {}) {
  const token = sessionStorage.getItem('admin_token')

  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  }

  const res = await fetch(`${BASE}${path}`, { ...options, headers })

  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.error || `HTTP ${res.status}`)
  }

  return res.json()
}

// ── Public ────────────────────────────────────────────────
export const api = {
  getProducts:   ()       => request('/api/products', { cache: 'no-store' }),
  getProduct:    (id)     => request(`/api/products?id=${id}`, { cache: 'no-store' }),
  createOrder:   (body)   => request('/api/orders', { method: 'POST', body: JSON.stringify(body) }),
  getPixelId:    ()       => request('/api/public/pixel'),
  trackEvent:    (body)   => request('/api/public/track', { method: 'POST', body: JSON.stringify(body), keepalive: true }),
  getCapiStatus: ()       => request('/api/admin/capi-status'),
  getShipping:   ()       => fetch(`${BASE}/api/public/shipping`).then(r => r.json()),
  getRecentSales: ()      => fetch(`${BASE}/api/public/recent-sales`).then(r => r.json()),
  getTicker:      ()      => fetch(`${BASE}/api/public/ticker`, { cache: 'no-store' }).then(r => r.json()),
  getWhatsapp:    ()      => fetch(`${BASE}/api/public/whatsapp`, { cache: 'no-store' }).then(r => r.json()),
  getSite:        ()      => fetch(`${BASE}/api/public/site`, { cache: 'no-store' }).then(r => r.json()),
  validateCoupon: (body)  => request('/api/public/coupon-validate', { method: 'POST', body: JSON.stringify(body) }),
  getOrderStatus: (orderId, phone) =>
    fetch(`${BASE}/api/public/order-status?order_id=${encodeURIComponent(orderId)}&phone=${encodeURIComponent(phone)}`)
      .then(async r => {
        if (!r.ok) { const b = await r.json().catch(() => ({})); throw new Error(b.error || 'অর্ডার পাওয়া যায়নি') }
        return r.json()
      }),

  getLandingPage: (slug) => request(`/api/public/landing-page?slug=${encodeURIComponent(slug)}`, { cache: 'no-store' }),

  // Landing pages — admin
  adminGetLandingPages:      ()         => request('/api/admin/landing-pages'),
  adminGetLandingPage:       (id)       => request(`/api/admin/landing-pages?id=${id}`),
  adminCreateLandingPage:    (body)     => request('/api/admin/landing-pages', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateLandingPage:    (id, body) => request(`/api/admin/landing-pages?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDuplicateLandingPage: (id)       => request(`/api/admin/landing-pages?duplicate=${id}`, { method: 'POST' }),
  adminDeleteLandingPage:    (id)       => request(`/api/admin/landing-pages?id=${id}`, { method: 'DELETE' }),

  // ── Admin ───────────────────────────────────────────────
  login:         (body)   => request('/api/admin/login',    { method: 'POST', body: JSON.stringify(body) }),
  getOrders:         ()           => request('/api/admin/orders'),
  deleteOrder:       (id)         => request(`/api/admin/orders?id=${id}`, { method: 'DELETE' }),
  updateOrderStatus: (id, status, extra = {}) => request(`/api/admin/orders?id=${id}`, { method: 'PATCH', body: JSON.stringify({ status, ...extra }) }),
  updateOrder:       (id, body)   => request(`/api/admin/orders?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  getOrderHistory:   (id) => request(`/api/admin/orders?id=${id}&history=1`),
  getOrderNotes:     (id) => request(`/api/admin/orders?id=${id}&notes=1`),
  addOrderNote:      (id, note) => request(`/api/admin/orders?id=${id}&note=1`, { method: 'POST', body: JSON.stringify({ note }) }),
  sendToCourier:     (orderIds)   => request('/api/admin/courier', { method: 'POST', body: JSON.stringify({ order_ids: orderIds }) }),
  addProduct:    (body)   => request('/api/admin/products', { method: 'POST', body: JSON.stringify(body) }),
  updateProduct: (id, body) => request(`/api/admin/products?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  deleteProduct: (id)     => request(`/api/admin/products?id=${id}`, { method: 'DELETE' }),
  // Admin product reads — same shape as the public endpoint but includes
  // cost_price (the public one strips it; needed for editing/reporting).
  adminGetProducts: ()   => request('/api/admin/products'),
  adminGetProduct:  (id) => request(`/api/admin/products?id=${id}`),
  uploadImage:   (file)   => {
    const token = sessionStorage.getItem('admin_token')
    const form  = new FormData()
    form.append('image', file)
    return fetch(`${BASE}/api/admin/upload`, {
      method:  'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body:    form,
    }).then(async r => {
      if (!r.ok) { const b = await r.json().catch(() => ({})); throw new Error(b.error || `HTTP ${r.status}`) }
      return r.json()
    })
  },
  getSettings:    ()       => request('/api/admin/settings'),
  saveSettings:   (body)   => request('/api/admin/settings', { method: 'POST', body: JSON.stringify(body) }),
  getFooterAdmin: ()       => request('/api/admin/settings'),
  saveFooter:     (body)   => request('/api/admin/settings', { method: 'POST', body: JSON.stringify(body) }),
  getFooter:      ()       => fetch(`${BASE}/api/public/footer`, { cache: 'no-store' }).then(r => r.json()),
  getCategories:  ()       => fetch(`${BASE}/api/public/categories`, { cache: 'no-store' }).then(r => r.json()),

  // Categories admin
  adminGetCategories:    ()         => request('/api/admin/categories'),
  adminAddCategory:      (body)     => request('/api/admin/categories', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateCategory:   (id, body) => request(`/api/admin/categories?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteCategory:   (id)       => request(`/api/admin/categories?id=${id}`, { method: 'DELETE' }),

  // Coupons admin
  adminGetCoupons:    ()         => request('/api/admin/coupons'),
  adminAddCoupon:     (body)     => request('/api/admin/coupons', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateCoupon:  (id, body) => request(`/api/admin/coupons?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteCoupon:  (id)       => request(`/api/admin/coupons?id=${id}`, { method: 'DELETE' }),

  // Customers admin
  adminGetCustomers: () => request('/api/admin/customers'),

  // Audit log admin
  getAuditLog: (params = {}) => {
    const qs = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== undefined && v !== ''))
    return request(`/api/admin/audit-log?${qs.toString()}`)
  },

  // Pages admin
  adminGetPages:   ()           => request('/api/admin/pages'),
  adminCreatePage: (body)       => request('/api/admin/pages', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdatePage: (slug, body) => request(`/api/admin/pages?slug=${slug}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeletePage: (slug)       => request(`/api/admin/pages?slug=${slug}`, { method: 'DELETE' }),

  // Users — superadmin
  adminGetUsers:   ()         => request('/api/admin/users'),
  adminCreateUser: (body)     => request('/api/admin/users', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateUser: (id, body) => request(`/api/admin/users?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteUser: (id)       => request(`/api/admin/users?id=${id}`, { method: 'DELETE' }),

  // Moderators admin
  adminGetModerators:   ()     => request('/api/admin/moderators'),
  adminCreateModerator: (body) => request('/api/admin/moderators', { method: 'POST', body: JSON.stringify(body) }),
  adminDeleteModerator: (id)   => request(`/api/admin/moderators?id=${id}`, { method: 'DELETE' }),

  // Blog — public
  getBlogPosts: ()     => fetch(`${BASE}/api/public/blog`, { cache: 'no-store' }).then(r => r.json()),
  getBlogPost:  (slug) => fetch(`${BASE}/api/public/blog?slug=${slug}`, { cache: 'no-store' }).then(r => r.ok ? r.json() : r.json().then(b => Promise.reject(b.error || 'পোস্ট পাওয়া যায়নি'))),

  // Blog — admin
  adminGetBlogPosts:  ()        => request('/api/admin/blog'),
  adminCreateBlogPost:(body)    => request('/api/admin/blog', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateBlogPost:(id, body)=> request(`/api/admin/blog?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteBlogPost:(id)      => request(`/api/admin/blog?id=${id}`, { method: 'DELETE' }),

  // Sliders — public
  getSliders: () => fetch(`${BASE}/api/public/sliders`).then(r => r.json()),

  // Sliders — admin
  adminGetSliders:    ()         => request('/api/admin/sliders'),
  adminAddSlider:     (body)     => request('/api/admin/sliders', { method: 'POST', body: JSON.stringify(body) }),
  adminUpdateSlider:  (id, body) => request(`/api/admin/sliders?id=${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  adminDeleteSlider:  (id)       => request(`/api/admin/sliders?id=${id}`, { method: 'DELETE' }),
}

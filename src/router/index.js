import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/stores/auth'
import { canVisit } from '@/router/access'

import VendorLayout from '@/components/layout/VendorLayout.vue'
import LoginPage from '@/pages/LoginPage.vue'

const routes = [
  {
    path: '/login',
    name: 'login',
    component: LoginPage,
    meta: { guest: true },
  },

  {
    path: '/',
    component: VendorLayout,
    meta: { requiresAuth: true },
    children: [
      {
        path: '',
        name: 'dashboard',
        component: () => import('@/pages/DashboardPage.vue'),
      },
      {
        path: 'forbidden',
        name: 'forbidden',
        component: () => import('@/pages/ForbiddenPage.vue'),
      },
      {
        path: 'account-status',
        name: 'account-status',
        component: () => import('@/pages/AccountStatusPage.vue'),
        meta: { allowInactiveVendor: true },
      },

      // Products
      {
        path: 'products',
        name: 'products',
        component: () => import('@/pages/products/ProductsPage.vue'),
      },
      {
        path: 'products/create',
        name: 'products-create',
        component: () => import('@/pages/products/ProductFormPage.vue'),
      },
      {
        path: 'products/wishlisted',
        name: 'products-wishlisted',
        component: () => import('@/pages/products/WishlistedProductsPage.vue'),
      },
      {
        path: 'questions',
        name: 'questions',
        component: () => import('@/pages/questions/ProductQuestionsPage.vue'),
      },
      {
        path: 'followers',
        name: 'followers',
        component: () => import('@/pages/followers/FollowersPage.vue'),
      },
      {
        path: 'products/:uuid',
        name: 'products-detail',
        component: () => import('@/pages/products/ProductDetailPage.vue'),
      },
      {
        path: 'products/:uuid/edit',
        name: 'products-edit',
        component: () => import('@/pages/products/ProductFormPage.vue'),
      },

      // Catalog (Categories & Brands)
      {
        path: 'categories',
        name: 'categories',
        component: () => import('@/pages/catalog/CategoriesPage.vue'),
      },
      {
        path: 'brands',
        name: 'brands',
        component: () => import('@/pages/catalog/BrandsPage.vue'),
      },

      // Orders
      {
        path: 'orders',
        name: 'orders',
        component: () => import('@/pages/orders/OrdersPage.vue'),
      },
      {
        path: 'orders/:id',
        name: 'orders-detail',
        component: () => import('@/pages/orders/OrderDetailPage.vue'),
      },
      {
        path: 'returns',
        name: 'returns',
        component: () => import('@/pages/orders/ReturnsPage.vue'),
      },

      // Inventory
      {
        path: 'inventory',
        name: 'inventory',
        component: () => import('@/pages/inventory/InventoryPage.vue'),
      },
      {
        path: 'inventory/logs',
        name: 'inventory-logs',
        component: () => import('@/pages/inventory/InventoryLogsPage.vue'),
      },
      {
        path: 'warehouses',
        name: 'warehouses',
        component: () => import('@/pages/inventory/WarehousesPage.vue'),
      },

      // Coupons
      {
        path: 'coupons',
        name: 'coupons',
        component: () => import('@/pages/coupons/CouponsPage.vue'),
      },

      // Reviews
      {
        path: 'reviews',
        name: 'reviews',
        component: () => import('@/pages/reviews/ReviewsPage.vue'),
      },

      // Wallet & Finance
      {
        path: 'wallet',
        name: 'wallet',
        component: () => import('@/pages/wallet/WalletPage.vue'),
      },
      {
        path: 'wallet/payouts',
        name: 'wallet-payouts',
        component: () => import('@/pages/wallet/PayoutsPage.vue'),
      },
      {
        path: 'wallet/transactions',
        name: 'wallet-transactions',
        component: () => import('@/pages/wallet/TransactionsPage.vue'),
      },

      // Shipping
      {
        path: 'shipping',
        name: 'shipping',
        component: () => import('@/pages/shipping/ShippingPage.vue'),
      },
      {
        path: 'shipping/pickups',
        name: 'shipping-pickups',
        component: () => import('@/pages/shipping/PickupsPage.vue'),
      },

      // Support Tickets
      {
        path: 'support',
        name: 'support',
        component: () => import('@/pages/support/SupportPage.vue'),
        meta: { allowInactiveVendor: true },
      },
      {
        path: 'support/:id',
        name: 'support-detail',
        component: () => import('@/pages/support/TicketDetailPage.vue'),
        meta: { allowInactiveVendor: true },
      },

      // Settings
      {
        path: 'settings',
        name: 'settings',
        component: () => import('@/pages/settings/ShopSettingsPage.vue'),
      },
      {
        path: 'settings/documents',
        name: 'settings-documents',
        component: () => import('@/pages/settings/DocumentsPage.vue'),
        meta: { allowInactiveVendor: true },
      },
      {
        path: 'settings/addresses',
        name: 'settings-addresses',
        component: () => import('@/pages/settings/AddressesPage.vue'),
      },
      {
        path: 'settings/bank',
        name: 'settings-bank',
        component: () => import('@/pages/settings/BankSettingsPage.vue'),
      },
      {
        path: 'settings/staff',
        name: 'settings-staff',
        component: () => import('@/pages/settings/StaffPage.vue'),
      },
      {
        // Owner-only: the access map treats everything under /settings that way.
        path: 'settings/security',
        name: 'settings-security',
        component: () => import('@/pages/settings/SecurityPage.vue'),
      },
    ],
  },

  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to, from, next) => {
  const auth = useAuthStore()
  if (to.meta.requiresAuth && !auth.isLoggedIn) return next('/login')
  if (to.meta.guest && auth.isLoggedIn) {
    return next(auth.isShopActive ? (auth.landingPath || '/') : '/account-status')
  }
  if (auth.isLoggedIn && !auth.isShopActive && !to.meta.allowInactiveVendor) {
    return next('/account-status')
  }
  if (auth.isLoggedIn && auth.isShopActive && to.name === 'account-status') {
    return next('/')
  }
  // A staff grant that does not cover this page means the page must not mount:
  // every request inside it would answer 403.
  if (auth.isLoggedIn && to.name !== 'forbidden' && !canVisit(auth, to.path, to.name)) {
    return next({ name: 'forbidden' })
  }
  next()
})

export default router

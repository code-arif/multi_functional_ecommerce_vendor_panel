import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { authApi, vendorApi } from '@/api'
import { useToast } from 'vue-toastification'
import router from '@/router'
import { canVisit } from '@/router/access'

export const useAuthStore = defineStore('auth', () => {
  const user = ref(JSON.parse(localStorage.getItem('vendor_user') || 'null'))
  const token = ref(localStorage.getItem('vendor_token') || null)
  const shop = ref(JSON.parse(localStorage.getItem('vendor_shop') || 'null'))
  // `['*']` for the owner, the staff member's grants otherwise.
  const permissions = ref(JSON.parse(localStorage.getItem('vendor_permissions') || '[]'))

  const isLoggedIn = computed(() => !!token.value)
  const userName = computed(() => user.value?.name || 'Vendor')
  const userEmail = computed(() => user.value?.email || '')
  const shopName = computed(() => shop.value?.shop_name || user.value?.vendor?.shop_name || 'My Shop')
  const shopStatus = computed(() => shop.value?.status || user.value?.vendor?.status || 'active')
  const isShopActive = computed(() => shopStatus.value === 'active')
  const rejectionReason = computed(() => shop.value?.rejection_reason ?? user.value?.vendor?.rejection_reason ?? '')

  const isOwner = computed(() => permissions.value.includes('*'))

  function can(permission) {
    return isOwner.value || permissions.value.includes(permission)
  }

  function canAny(list) {
    if (!list || !list.length) return true
    return isOwner.value || list.some((permission) => permissions.value.includes(permission))
  }

  // Where a signed-in staff member may actually land: the dashboard only opens
  // with an order grant, so fall back to the first section they can use.
  const landingPath = computed(() => {
    const candidates = ['/', '/orders', '/products', '/inventory', '/shipping']
    return candidates.find((path) => canVisit({ isOwner: isOwner.value, can, canAny }, path)) || null
  })

  function setAuthData(u, t, s, granted = null) {
    user.value = u
    token.value = t
    shop.value = s || null
    localStorage.setItem('vendor_user', JSON.stringify(u))
    localStorage.setItem('vendor_token', t)
    if (s) localStorage.setItem('vendor_shop', JSON.stringify(s))
    if (granted) setPermissions(granted)
  }

  function setPermissions(granted) {
    permissions.value = Array.isArray(granted) ? granted : []
    localStorage.setItem('vendor_permissions', JSON.stringify(permissions.value))
  }

  function setInactiveShopStatus(status, reason = null) {
    if (shop.value) {
      shop.value = { ...shop.value, status, rejection_reason: reason }
      localStorage.setItem('vendor_shop', JSON.stringify(shop.value))
    } else {
      shop.value = { status, rejection_reason: reason }
      localStorage.setItem('vendor_shop', JSON.stringify(shop.value))
    }
    if (user.value?.vendor) {
      user.value = {
        ...user.value,
        vendor: { ...user.value.vendor, status, rejection_reason: reason },
      }
      localStorage.setItem('vendor_user', JSON.stringify(user.value))
    }
  }

  function redirectAfterAuth(u, s) {
    const status = s?.status || u?.vendor?.status || 'active'
    if (status !== 'active') {
      useToast().warning(`Signed in — your shop is currently ${status}.`)
      router.push('/account-status')
    } else {
      useToast().success(`Welcome back, ${u.name}!`)
      router.push(landingPath.value || '/')
    }
  }

  async function login(credentials) {
    const res = await authApi.login(credentials)
    const { user: u, token: t, shop: s, permissions: granted } = res.data.data
    setAuthData(u, t, s, granted)
    redirectAfterAuth(u, s)
  }

  async function sendOtp(email) {
    const res = await authApi.sendOtp({ email })
    useToast().success(res.data.message || 'Verification code sent to your email.')
    return res.data
  }

  async function verifyOtp(email, code) {
    const res = await authApi.verifyOtp({ email, code })
    const { user: u, token: t, shop: s, permissions: granted } = res.data.data
    setAuthData(u, t, s, granted)
    redirectAfterAuth(u, s)
    return res.data
  }

  async function logout() {
    try {
      await authApi.logout()
    } catch {}
    user.value = null
    token.value = null
    shop.value = null
    localStorage.removeItem('vendor_user')
    localStorage.removeItem('vendor_token')
    localStorage.removeItem('vendor_shop')
    setPermissions([])
    router.push('/login')
  }

  function setShop(s) {
    shop.value = s || null
    if (s) {
      localStorage.setItem('vendor_shop', JSON.stringify(s))
    } else {
      localStorage.removeItem('vendor_shop')
    }
  }

  async function fetchMe() {
    if (!token.value) return
    try {
      const res = await authApi.me()
      const me = res.data.data
      if (Array.isArray(me.vendor_permissions)) setPermissions(me.vendor_permissions)
      const { vendor_permissions, is_vendor_owner, ...profile } = me
      user.value = profile
      localStorage.setItem('vendor_user', JSON.stringify(user.value))
      try {
        const profileRes = await vendorApi.profile()
        const shopData = profileRes.data?.data
        if (shopData) setShop(shopData)
      } catch {}
    } catch {
      logout()
    }
  }

  return {
    user,
    token,
    shop,
    permissions,
    isOwner,
    can,
    canAny,
    setPermissions,
    landingPath,
    isLoggedIn,
    userName,
    userEmail,
    shopName,
    shopStatus,
    isShopActive,
    rejectionReason,
    setShop,
    setInactiveShopStatus,
    login,
    sendOtp,
    verifyOtp,
    logout,
    fetchMe,
  }
})

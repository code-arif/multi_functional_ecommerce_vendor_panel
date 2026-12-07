/**
 * Which vendor grant a SPA route needs.
 *
 * Mirrors the `vendor.permission:` middleware on the vendor API. Vendor routes
 * that declare no grant are owner-only (`vendor.owner`, or denied to staff by
 * default), so the panel treats them as owner-only too: a staff member must not
 * be offered a page whose first request answers 403.
 *
 * The owner always passes (the backend returns `['*']` for them).
 */
const RULES = [
  // Dashboard reports orders and revenue, so the API gates it on the order desk.
  { prefix: '', anyOf: ['orders.view', 'orders.manage'] },

  { prefix: 'products/create', anyOf: ['products.manage'] },
  { prefix: 'products/wishlisted', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'products', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'categories', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'brands', anyOf: ['products.view', 'products.manage'] },
  { prefix: 'questions', anyOf: ['products.view', 'products.manage'] },

  { prefix: 'orders', anyOf: ['orders.view', 'orders.manage'] },
  { prefix: 'returns', anyOf: ['orders.view', 'orders.manage'] },

  { prefix: 'inventory', anyOf: ['inventory.view', 'inventory.manage'] },
  { prefix: 'warehouses', anyOf: ['inventory.view', 'inventory.manage'] },

  { prefix: 'shipping', anyOf: ['shipping.view', 'shipping.manage'] },

  // Ungated vendor modules: staff are refused by default, so owner only.
  { prefix: 'followers', ownerOnly: true },
  { prefix: 'wallet', ownerOnly: true },
  { prefix: 'coupons', ownerOnly: true },
  { prefix: 'reviews', ownerOnly: true },
  { prefix: 'support', ownerOnly: true },
  { prefix: 'settings', ownerOnly: true },
]

const ordered = [...RULES].sort((a, b) => b.prefix.length - a.prefix.length)

function matches(path, prefix) {
  if (prefix === '') return path === '/'
  const base = `/${prefix}`
  return path === base || path.startsWith(`${base}/`)
}

/**
 * @param {string} path
 * @returns {{ anyOf: string[] }|{ ownerOnly: true }|null}
 */
export function requiredFor(path) {
  const clean = path.replace(/\/+$/, '') || '/'
  return ordered.find((r) => matches(clean, r.prefix)) || null
}

/**
 * Route-level aliases: a detail/edit page inherits from its list page, but write
 * screens that need a stronger grant are declared here.
 */
export const ROUTE_GRANTS = {
  'products-create': ['products.manage'],
  'products-edit': ['products.manage'],
}

/**
 * @param {{ isOwner: boolean, canAny: (perms: string[]) => boolean, can: (perm: string) => boolean }} auth
 * @param {string} path
 * @param {string|null} routeName
 */
export function canVisit(auth, path, routeName = null) {
  const byName = routeName ? ROUTE_GRANTS[routeName] : null
  if (byName) return auth.canAny(byName)

  const required = requiredFor(path)
  if (!required) return true
  if (required.ownerOnly) return auth.isOwner
  return auth.canAny(required.anyOf)
}

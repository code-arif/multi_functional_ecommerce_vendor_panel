/**
 * URL policy for rich text (SEC-01), identical on every surface.
 *
 * Allowed: http://, https://, mailto:, and relative paths that do not start
 * with "//" or "\". A protocol-relative URL ("//host/x") and a backslash URL
 * ("\host/x", which browsers treat as "//host/x") are refused.
 *
 * This is a filter, not a replacement for DOMPurify: the library still checks
 * the scheme. Both layers must agree.
 */
const SCHEME = /^[a-z][a-z0-9+.-]*:/i
const ALLOWED_SCHEME = /^(https?|mailto):/i

export function isAllowedUrl(value) {
  const compact = String(value ?? '').replace(/[\u0000-\u0020]+/g, '')

  if (compact === '') return false
  if (compact.startsWith('//') || compact.startsWith('\\')) return false

  if (!SCHEME.test(compact)) return true // relative path or #anchor

  return ALLOWED_SCHEME.test(compact)
}

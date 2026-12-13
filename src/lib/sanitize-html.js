import DOMPurify from 'dompurify'
import { isAllowedUrl } from './url-policy'

/**
 * Rich-text allowlist for the vendor panel (SEC-01).
 *
 * Mirrors the backend allowlist in ecommerce-backend/config/html_sanitizer.php.
 * The backend already sanitizes, but this is the last line of defence before
 * v-html puts the value into the page.
 *
 * Inline style is not allowed, so editor colors and font sizes are not shown.
 */
const ALLOWED_TAGS = [
  'p', 'br', 'hr', 'strong', 'b', 'em', 'i', 'u', 's',
  'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4',
  'a', 'img', 'blockquote', 'code', 'pre',
  'table', 'thead', 'tbody', 'tr', 'th', 'td',
  'span', 'div',
]

// The allowlist above is exhaustive, so DOMPurify drops every other tag and
// attribute. No separate blocklist is needed.
const CONFIG = {
  ALLOWED_TAGS,
  ALLOWED_ATTR: ['href', 'src', 'alt', 'width', 'height', 'colspan', 'rowspan', 'class', 'title'],
}

/** Tags that may carry a class, same list as the backend allowlist. */
const CLASS_TAGS = new Set(['p', 'span', 'div', 'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'h4', 'blockquote', 'code', 'pre'])

// One URL policy everywhere: no protocol-relative or backslash URLs, and class
// only on tags the backend also allows it on. Quill alignment/list classes stay.
DOMPurify.addHook('uponSanitizeAttribute', (node, data) => {
  const name = String(data.attrName ?? '').toLowerCase()
  const tag = String(node.nodeName ?? '').toLowerCase()

  if ((name === 'href' || name === 'src') && !isAllowedUrl(data.attrValue)) {
    data.keepAttr = false
    return
  }

  if (name === 'class' && !CLASS_TAGS.has(tag)) {
    data.keepAttr = false
  }
})

export function sanitizeHtml(value) {
  if (typeof value !== 'string' || value === '') return ''
  return DOMPurify.sanitize(value, CONFIG)
}

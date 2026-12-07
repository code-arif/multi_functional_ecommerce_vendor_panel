import { reactive } from 'vue'

/**
 * The prompt a 423 (`two_factor_required`) opens.
 *
 * A money action answers 423 when the account has two-factor on and the
 * confirmation window has lapsed. The API layer parks the request here, asks
 * for a code, and replays it with the code in the header. One prompt at a time
 * is enough — concurrent 423s wait on the same answer.
 */
export const twoFactorState = reactive({
  show: false,
  message: '',
  busy: false,
  error: '',
})

let resolver = null

export function askForCode(message) {
  twoFactorState.message = message || 'Enter the six-digit code from your authenticator app.'
  twoFactorState.error = ''
  twoFactorState.show = true

  return new Promise((resolve) => {
    resolver = resolve
  })
}

export function resolveCode(code) {
  const pending = resolver
  resolver = null
  twoFactorState.show = false
  twoFactorState.busy = false
  if (pending) pending(code || null)
}

export function cancelChallenge() {
  resolveCode(null)
}

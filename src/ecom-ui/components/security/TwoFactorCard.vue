<template>
  <div class="rounded-2xl border p-6" :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }">
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="text-base font-bold" :style="{ color: 'var(--text-primary)' }">Two-factor authentication</h2>
        <p class="mt-1 text-sm" :style="{ color: 'var(--text-secondary)' }">{{ description }}</p>
      </div>
      <span class="text-xs font-bold px-2 py-1 rounded-lg whitespace-nowrap"
        :style="status?.enabled
          ? { backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)', color: 'var(--success)' }
          : { backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' }">
        {{ status?.enabled ? 'On' : 'Off' }}
      </span>
    </div>

    <div v-if="!status?.enabled && !pending" class="mt-4">
      <button @click="start" :disabled="busy"
        class="px-4 py-2.5 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
        :style="{ backgroundColor: 'var(--color-primary)' }">
        {{ busy ? 'Preparing…' : 'Set up two-factor' }}
      </button>
    </div>

    <div v-if="pending" class="mt-4 space-y-4">
      <div class="rounded-xl p-3 border" :style="{ borderColor: 'var(--border)' }">
        <p class="text-xs font-semibold" :style="{ color: 'var(--text-secondary)' }">Add this key to your authenticator</p>
        <p class="mt-1 font-mono text-sm break-all" :style="{ color: 'var(--text-primary)' }">{{ pending.secret }}</p>
        <p class="mt-2 text-[11px] break-all" :style="{ color: 'var(--text-secondary)' }">{{ pending.uri }}</p>
      </div>

      <div v-if="pending.recoveryCodes?.length" class="rounded-xl p-3 border"
        :style="{ borderColor: 'var(--border)', backgroundColor: 'color-mix(in srgb, var(--warning) 8%, transparent)' }">
        <p class="text-xs font-semibold" :style="{ color: 'var(--text-primary)' }">
          Recovery codes — save these now, they are shown once
        </p>
        <div class="mt-2 grid grid-cols-2 gap-1 font-mono text-xs" :style="{ color: 'var(--text-secondary)' }">
          <span v-for="c in pending.recoveryCodes" :key="c">{{ c }}</span>
        </div>
      </div>

      <form @submit.prevent="confirm" class="flex flex-wrap gap-2 items-center">
        <input v-model="code" type="text" inputmode="numeric" maxlength="9" placeholder="123456"
          class="w-36 rounded-xl border px-3 py-2 text-center tracking-[0.3em]"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
        <button type="submit" :disabled="busy || code.trim().length < 6"
          class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
          :style="{ backgroundColor: 'var(--color-primary)' }">Confirm</button>
        <button type="button" @click="reset" :disabled="busy"
          class="px-3 py-2 rounded-xl text-sm font-semibold"
          :style="{ color: 'var(--text-secondary)' }">Cancel</button>
      </form>
    </div>

    <form v-if="status?.enabled" @submit.prevent="disable" class="mt-4 flex flex-wrap gap-2 items-center">
      <input v-model="password" type="password" placeholder="Your password"
        class="w-48 rounded-xl border px-3 py-2 text-sm"
        :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />
      <button type="submit" :disabled="busy || !password"
        class="px-4 py-2 rounded-xl text-sm font-semibold border disabled:opacity-50"
        :style="{ borderColor: 'var(--danger)', color: 'var(--danger)' }">Turn off</button>
      <span v-if="status?.verified_until" class="text-xs" :style="{ color: 'var(--text-secondary)' }">
        Confirmed until {{ format(status.verified_until) }}
      </span>
    </form>
  </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { useToast } from 'vue-toastification'

/**
 * Shared between the admin and vendor panels. The only app-specific part is the
 * API surface, passed in by the page that hosts the card.
 */
const props = defineProps({
  api: { type: Object, required: true },
  description: {
    type: String,
    default: 'Your own account. Once it is on, money actions ask for a code from your authenticator app.',
  },
})

const toast = useToast()
const status = ref(null)
const pending = ref(null)
const code = ref('')
const password = ref('')
const busy = ref(false)

async function load() {
  try {
    const res = await props.api.status()
    status.value = res.data.data
  } catch {}
}

async function start() {
  busy.value = true
  try {
    const res = await props.api.enrol()
    pending.value = {
      secret: res.data.data.secret,
      uri: res.data.data.otpauth_uri,
      recoveryCodes: res.data.data.recovery_codes,
    }
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not start two-factor setup.')
  } finally {
    busy.value = false
  }
}

async function confirm() {
  busy.value = true
  try {
    await props.api.confirm(code.value.trim())
    pending.value = null
    code.value = ''
    toast.success('Two-factor authentication is on.')
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || 'That code is not valid.')
  } finally {
    busy.value = false
  }
}

async function disable() {
  busy.value = true
  try {
    await props.api.disable(password.value)
    password.value = ''
    toast.success('Two-factor authentication is off.')
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not turn two-factor off.')
  } finally {
    busy.value = false
  }
}

function reset() {
  pending.value = null
  code.value = ''
}

function format(iso) {
  try {
    return new Date(iso).toLocaleTimeString()
  } catch {
    return iso
  }
}

onMounted(load)
</script>

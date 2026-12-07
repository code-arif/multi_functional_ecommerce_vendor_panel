<template>
  <div v-if="twoFactorState.show"
    class="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50">
    <form @submit.prevent="submit"
      class="w-full max-w-sm rounded-2xl p-6 shadow-xl" :style="{ backgroundColor: 'var(--surface)' }">
      <h2 class="text-lg font-bold" :style="{ color: 'var(--text-primary)' }">Confirm it is you</h2>
      <p class="mt-1 text-sm" :style="{ color: 'var(--text-secondary)' }">{{ twoFactorState.message }}</p>

      <input v-model="code" ref="input" type="text" inputmode="numeric" autocomplete="one-time-code"
        maxlength="9" placeholder="123456"
        class="mt-4 w-full rounded-xl border px-4 py-3 text-center text-xl tracking-[0.4em] focus:outline-none"
        :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)', color: 'var(--text-primary)' }" />

      <p v-if="twoFactorState.error" class="mt-2 text-xs" :style="{ color: 'var(--danger)' }">
        {{ twoFactorState.error }}
      </p>
      <p class="mt-2 text-xs" :style="{ color: 'var(--text-secondary)' }">
        Lost your phone? A recovery code works here too.
      </p>

      <div class="mt-5 flex gap-2 justify-end">
        <button type="button" @click="cancel"
          class="px-4 py-2 rounded-xl text-sm font-semibold border"
          :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">Cancel</button>
        <button type="submit" :disabled="code.trim().length < 6"
          class="px-4 py-2 rounded-xl text-sm font-semibold text-white disabled:opacity-50"
          :style="{ backgroundColor: 'var(--color-primary)' }">Confirm</button>
      </div>
    </form>
  </div>
</template>

<script setup>
import { nextTick, ref, watch } from 'vue'
import { cancelChallenge, resolveCode, twoFactorState } from '../../composables/useTwoFactorChallenge.js'

const code = ref('')
const input = ref(null)

watch(() => twoFactorState.show, async (show) => {
  code.value = ''
  if (show) {
    await nextTick()
    input.value?.focus()
  }
})

function submit() {
  if (code.value.trim().length < 6) return
  // Its rejection surfaces as the original request's error, which the caller
  // already handles.
  resolveCode(code.value.trim())
}

function cancel() {
  cancelChallenge()
}
</script>

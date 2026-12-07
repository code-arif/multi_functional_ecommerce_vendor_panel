<template>
  <div class="flex flex-col items-center justify-center min-h-[70vh] px-6 text-center">
    <div class="w-14 h-14 rounded-2xl flex items-center justify-center mb-5"
      :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)', color: 'var(--warning)' }">
      <LockClosedIcon class="w-7 h-7" />
    </div>
    <h1 class="text-2xl font-bold text-[var(--text-primary)]">You do not have access to this page</h1>
    <p class="mt-2 max-w-md text-sm text-[var(--text-secondary)]">
      Your staff grants do not cover this section, so it is not shown in the menu.
      Ask the shop owner if you need it.
    </p>
    <router-link v-if="auth.landingPath" :to="auth.landingPath"
      class="mt-6 px-4 py-2.5 rounded-xl text-sm font-semibold text-white bg-[var(--color-primary)]">
      Go to my dashboard
    </router-link>
  </div>
</template>

<script setup>
import { LockClosedIcon } from '@heroicons/vue/24/outline'
import { useAuthStore } from '@/stores/auth'

const auth = useAuthStore()
</script>

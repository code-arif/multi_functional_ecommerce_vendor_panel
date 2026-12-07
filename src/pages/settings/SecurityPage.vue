<template>
  <div class="space-y-5 max-w-3xl">
    <div>
      <h1 class="text-xl font-black text-[var(--text-primary)]">Security</h1>
      <p class="mt-1 text-sm text-[var(--text-secondary)]">
        Protect the shop's money: payouts will ask for a code from your authenticator app.
      </p>
    </div>

    <TwoFactorCard :api="twoFactorApi"
      description="Your own account. Once it is on, requesting a payout asks for a code from your authenticator app." />
  </div>
</template>

<script setup>
import { TwoFactorCard } from '@ecom/ui'
import { twoFactorApi } from '@/api'
</script>

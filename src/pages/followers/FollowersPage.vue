<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Summary KPI Cards -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)' }"
        >
          <UsersIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Total Followers
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.total_followers || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Active shop subscribers
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)' }"
        >
          <UserPlusIcon class="w-5 h-5" :style="{ color: 'var(--success)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            New (30 Days)
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.new_this_month || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Monthly store growth
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--info) 15%, transparent)' }"
        >
          <SparklesIcon class="w-5 h-5" :style="{ color: 'var(--info)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            New (7 Days)
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.new_this_week || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Recent followers this week
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)' }"
        >
          <ShoppingBagIcon class="w-5 h-5" :style="{ color: 'var(--warning)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Ordering Followers
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.repeat_buyers || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Followers with shop orders
          </p>
        </div>
      </div>
    </div>

    <!-- Followers DataTable -->
    <DataTable
      :items="followerRows"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search customer name, email, or phone..."
      empty-icon="👥"
      empty-text="No store followers yet"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="sortFilter"
          :options="sortOptions"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="exportFollowers"
          class="px-3 py-2 rounded-lg border text-xs font-medium hover:bg-opacity-80 transition-colors inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
        >
          <ArrowDownTrayIcon class="w-4 h-4" />
          Export
        </button>
        <button
          @click="load(pagination?.current_page || 1)"
          class="px-3 py-2 rounded-lg border text-xs font-medium hover:bg-opacity-80 transition-colors inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
        </button>
      </template>

      <template #default="{ item }">
        <!-- Customer -->
        <td class="table-cell">
          <div class="flex items-center gap-3">
            <div
              class="w-9 h-9 rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold text-xs"
              :style="{ backgroundColor: 'var(--border-light)', color: 'var(--text-primary)' }"
            >
              <img
                v-if="item.customer?.avatar_url"
                :src="item.customer.avatar_url"
                class="w-full h-full object-cover"
              />
              <span v-else>{{ getInitials(item.customer?.name) }}</span>
            </div>
            <div class="min-w-0">
              <p class="font-semibold text-sm truncate" :style="{ color: 'var(--text-primary)' }">
                {{ item.customer?.name || 'Customer' }}
              </p>
              <p class="text-xs truncate" :style="{ color: 'var(--text-muted)' }">
                {{ item.customer?.email || item.customer?.phone || '—' }}
              </p>
            </div>
          </div>
        </td>

        <!-- Orders in Store -->
        <td class="table-cell">
          <span class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
            {{ Number(item.orders_count || 0).toLocaleString() }}
          </span>
        </td>

        <!-- Wishlisted Items -->
        <td class="table-cell">
          <span class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
            {{ Number(item.wishlisted_count || 0).toLocaleString() }}
          </span>
        </td>

        <!-- Product Alerts -->
        <td class="table-cell">
          <span
            class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold"
            :style="{
              backgroundColor: item.notify_new_products
                ? 'color-mix(in srgb, var(--success) 15%, transparent)'
                : 'var(--border-light)',
              color: item.notify_new_products ? 'var(--success)' : 'var(--text-muted)',
            }"
          >
            {{ item.notify_new_products ? 'Subscribed' : 'Muted' }}
          </span>
        </td>

        <!-- Followed Date -->
        <td class="table-cell text-xs" :style="{ color: 'var(--text-muted)' }">
          {{ formatDate(item.followed_at) }}
        </td>
      </template>
    </DataTable>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { vendorApi } from '@/api'
import {
  UsersIcon,
  UserPlusIcon,
  SparklesIcon,
  ShoppingBagIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const followerRows = ref([])
const summary = ref({
  total_followers: 0,
  new_this_month: 0,
  new_this_week: 0,
  repeat_buyers: 0,
})
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const sortFilter = ref('newest')

const breadcrumbItems = computed(() => [
  { label: 'Store Followers', icon: UsersIcon },
])

const sortOptions = [
  { value: 'newest', label: 'Newest Followers' },
  { value: 'oldest', label: 'Oldest Followers' },
  { value: 'customer_name', label: 'Customer Name (A-Z)' },
]

const columns = [
  { key: 'customer', label: 'Follower' },
  { key: 'orders_count', label: 'Shop Orders' },
  { key: 'wishlisted_count', label: 'Wishlisted Items' },
  { key: 'notify_new_products', label: 'Alerts' },
  { key: 'followed_at', label: 'Followed On' },
]

function getInitials(name) {
  if (!name) return '?'
  return name.split(' ').slice(0, 2).map(s => s[0]).join('').toUpperCase()
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return isNaN(d.getTime())
    ? dateStr
    : d.toLocaleDateString(undefined, {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await vendorApi.followers({
      page,
      per_page: 20,
      search: search.value || undefined,
      sort: sortFilter.value,
    })
    followerRows.value = res.data.data || []
    summary.value = res.data.summary || summary.value
    pagination.value = res.data.pagination || null
  } catch {
    toast.error('Failed to load store followers.')
  } finally {
    loading.value = false
  }
}

function exportFollowers() {
  const rows = followerRows.value.map(entry => ({
    name: entry.customer?.name || '',
    email: entry.customer?.email || '',
    phone: entry.customer?.phone || '',
    shop_orders: entry.orders_count || 0,
    wishlisted_items: entry.wishlisted_count || 0,
    followed_at: entry.followed_at || '',
  }))

  const cols = [
    { key: 'name', label: 'Customer Name' },
    { key: 'email', label: 'Email' },
    { key: 'phone', label: 'Phone' },
    { key: 'shop_orders', label: 'Shop Orders' },
    { key: 'wishlisted_items', label: 'Wishlisted Items' },
    { key: 'followed_at', label: 'Followed At' },
  ]
  exportToCsv(rows, cols, `store-followers-${rows.length}-rows`)
}

onMounted(() => load(1))
</script>

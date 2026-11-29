<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Summary KPI Cards (User-first Priority) -->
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
            Customers
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.unique_customers_count || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Shoppers saving your items
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--danger) 12%, transparent)' }"
        >
          <HeartIcon class="w-5 h-5" :style="{ color: 'var(--danger)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Total Wishlists
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.total_wishlists || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Total saves across catalog
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--info) 15%, transparent)' }"
        >
          <ShoppingBagIcon class="w-5 h-5" :style="{ color: 'var(--info)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Wishlisted Products
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.wishlisted_products_count || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Distinct saved products
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)' }"
        >
          <ExclamationTriangleIcon class="w-5 h-5" :style="{ color: 'var(--warning)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Needs Restock
          </p>
          <p
            class="text-xl font-black"
            :style="{ color: summary.low_or_out_of_stock_count > 0 ? 'var(--danger)' : 'var(--text-primary)' }"
          >
            {{ Number(summary.low_or_out_of_stock_count || 0).toLocaleString() }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Low or out-of-stock items
          </p>
        </div>
      </div>
    </div>

    <DataTable
      :items="customerRows"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search customer name, email, phone or product..."
      empty-icon="❤️"
      empty-text="No customers have wishlisted your products yet"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="All Status"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="stockFilter"
          :options="stockOptions"
          placeholder="All Stock"
          size="md"
          @change="load(1)"
        />
        <SelectBox
          v-model="sortFilter"
          :options="sortOptions"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="exportWishlisted"
          class="px-3 py-2 rounded-lg border text-xs font-medium hover:bg-opacity-80 transition-colors inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
          title="Export CSV"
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
        <!-- 1st Priority: Actual Customer -->
        <td class="table-cell align-top">
          <div class="flex items-start gap-3">
            <img
              v-if="item.user?.avatar_url"
              :src="item.user.avatar_url"
              :alt="item.user?.name"
              class="w-10 h-10 rounded-full object-cover shrink-0 border"
              :style="{ borderColor: 'var(--border-color)' }"
            />
            <div
              v-else
              class="w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm text-white shrink-0"
              :style="{ backgroundColor: 'var(--color-primary)' }"
            >
              {{ item.user?.name?.charAt(0)?.toUpperCase() || 'C' }}
            </div>
            <div class="min-w-0">
              <p class="font-bold text-sm truncate" :style="{ color: 'var(--text-primary)' }">
                {{ item.user?.name || 'Customer' }}
              </p>
              <p v-if="item.user?.email" class="text-xs truncate" :style="{ color: 'var(--text-secondary)' }">
                {{ item.user.email }}
              </p>
              <p v-if="item.user?.phone" class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
                {{ item.user.phone }}
              </p>
            </div>
          </div>
        </td>

        <!-- 2nd Priority: Wishlisted Products by this Customer -->
        <td class="table-cell align-top">
          <div class="space-y-2.5">
            <div
              v-for="prod in item.products"
              :key="`${item.user?.uuid}-${prod.uuid}`"
              class="flex items-center justify-between gap-3 p-2.5 rounded-xl border"
              :style="{ borderColor: 'var(--border-light)', backgroundColor: 'var(--surface)' }"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0" :style="{ background: 'var(--border-light)' }">
                  <img
                    v-if="prod.thumbnail_url || prod.primary_image?.url"
                    :src="prod.thumbnail_url || prod.primary_image?.url"
                    class="w-full h-full object-cover"
                  />
                  <div v-else class="w-full h-full flex items-center justify-center">
                    <ShoppingBagIcon class="w-4 h-4" :style="{ color: 'var(--text-muted)' }" />
                  </div>
                </div>

                <div class="min-w-0">
                  <router-link
                    :to="`/products/${prod.uuid}`"
                    class="font-semibold text-xs hover:underline block truncate"
                    :style="{ color: 'var(--text-primary)' }"
                  >
                    {{ prod.name }}
                  </router-link>
                  <div class="flex flex-wrap items-center gap-2 mt-0.5 text-[11px]" :style="{ color: 'var(--text-muted)' }">
                    <span class="font-semibold" :style="{ color: 'var(--text-primary)' }">
                      ৳{{ Number(prod.vendor_price?.sale_price || prod.vendor_price?.price || prod.current_price || 0).toLocaleString() }}
                    </span>
                    <span>•</span>
                    <span>Stock: {{ prod.vendor_price?.stock_quantity ?? prod.stock_quantity ?? 0 }}</span>
                    <span
                      v-if="!prod.is_in_stock"
                      class="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-rose-50 text-rose-700"
                    >
                      Out of stock
                    </span>
                    <span
                      v-else-if="prod.is_low_stock"
                      class="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-amber-50 text-amber-700"
                    >
                      Low stock
                    </span>
                    <span v-if="prod.sku">• {{ prod.sku }}</span>
                  </div>
                </div>
              </div>

              <div class="flex items-center gap-1.5 shrink-0">
                <StatusBadge :value="prod.status" />
                <Tooltip text="View Product">
                  <router-link
                    :to="`/products/${prod.uuid}`"
                    class="p-1.5 rounded-lg border hover:border-gray-400 transition-all"
                    :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
                  >
                    <EyeIcon class="w-3.5 h-3.5" />
                  </router-link>
                </Tooltip>
                <Tooltip text="Edit / Restock">
                  <router-link
                    :to="`/products/${prod.uuid}/edit`"
                    class="p-1.5 rounded-lg border hover:border-blue-400 transition-all"
                    :style="{ borderColor: 'var(--border-color)', color: 'var(--color-primary)' }"
                  >
                    <PencilIcon class="w-3.5 h-3.5" />
                  </router-link>
                </Tooltip>
              </div>
            </div>
          </div>
        </td>

        <!-- Saved Count -->
        <td class="table-cell align-top">
          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700">
            <HeartIcon class="w-3.5 h-3.5" />
            {{ item.wishlisted_count }} {{ item.wishlisted_count === 1 ? 'item' : 'items' }}
          </span>
        </td>

        <!-- Last Activity -->
        <td class="table-cell align-top text-xs" :style="{ color: 'var(--text-muted)' }">
          {{ formatDate(item.last_wishlisted_at) }}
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
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { productApi } from '@/api'
import {
  UsersIcon,
  HeartIcon,
  ShoppingBagIcon,
  PencilIcon,
  EyeIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  ExclamationTriangleIcon,
} from '@heroicons/vue/24/outline'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const customerRows = ref([])
const summary = ref({
  unique_customers_count: 0,
  total_wishlists: 0,
  wishlisted_products_count: 0,
  low_or_out_of_stock_count: 0,
})
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const stockFilter = ref('all')
const sortFilter = ref('recently_wishlisted')

const breadcrumbItems = computed(() => [
  { label: 'Products', to: '/products', icon: ShoppingBagIcon },
  { label: 'Wishlisted Products', icon: HeartIcon },
])

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'inactive', label: 'Inactive' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending', label: 'Pending' },
]

const stockOptions = [
  { value: 'all', label: 'All Stock' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
]

const sortOptions = [
  { value: 'recently_wishlisted', label: 'Recently Wishlisted' },
  { value: 'most_wishlists', label: 'Most Wishlisted Items' },
  { value: 'customer_name', label: 'Customer Name (A-Z)' },
]

const columns = [
  { key: 'user', label: 'Customer', class: 'w-64' },
  { key: 'products', label: 'Wishlisted Products' },
  { key: 'wishlisted_count', label: 'Saved', class: 'w-28' },
  { key: 'last_wishlisted_at', label: 'Last Activity', class: 'w-36' },
]

function formatDate(dateStr) {
  if (!dateStr) return '—'
  const d = new Date(dateStr)
  return isNaN(d.getTime()) ? dateStr : d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await productApi.wishlisted({
      page,
      search: search.value || undefined,
      status: statusFilter.value || undefined,
      stock: stockFilter.value && stockFilter.value !== 'all' ? stockFilter.value : undefined,
      sort: sortFilter.value,
      per_page: 20,
    })
    customerRows.value = res.data.data || []
    summary.value = res.data.summary || summary.value
    pagination.value = res.data.pagination || null
  } catch {
    toast.error('Failed to load wishlisted customers.')
  } finally {
    loading.value = false
  }
}

function exportWishlisted() {
  const flatRows = customerRows.value.flatMap(entry =>
    (entry.products || []).map(prod => ({
      customer_name: entry.user?.name || '',
      customer_email: entry.user?.email || '',
      customer_phone: entry.user?.phone || '',
      product_name: prod.name,
      sku: prod.sku || '',
      price: prod.vendor_price?.sale_price || prod.vendor_price?.price || prod.current_price || 0,
      stock: prod.vendor_price?.stock_quantity ?? prod.stock_quantity ?? 0,
      wishlisted_at: prod.wishlisted_at || entry.last_wishlisted_at || '',
    }))
  )

  const cols = [
    { key: 'customer_name', label: 'Customer Name' },
    { key: 'customer_email', label: 'Customer Email' },
    { key: 'customer_phone', label: 'Customer Phone' },
    { key: 'product_name', label: 'Product Name' },
    { key: 'sku', label: 'SKU' },
    { key: 'price', label: 'Price' },
    { key: 'stock', label: 'Stock' },
    { key: 'wishlisted_at', label: 'Wishlisted At' },
  ]
  exportToCsv(flatRows, cols, `wishlisted-customers-${flatRows.length}-rows`)
}

onMounted(() => load())
</script>

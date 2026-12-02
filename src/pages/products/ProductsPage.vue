<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <DataTable
      :items="products"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search products..."
      empty-icon="📦"
      empty-text="No products found"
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
      </template>
      <template #actions>
        <button @click="exportProducts"
          class="px-3 py-2 rounded-lg border text-xs font-medium hover:bg-opacity-80 transition-colors inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
          title="Export CSV">
          <ArrowDownTrayIcon class="w-4 h-4" />
          Export
        </button>
        <button @click="load()"
          class="px-3 py-2 rounded-lg border text-xs font-medium hover:bg-opacity-80 transition-colors inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
          title="Refresh">
          <ArrowPathIcon class="w-4 h-4" />
        </button>
        <router-link to="/products/create" class="btn-primary">
          Add Product
        </router-link>
      </template>

      <template #default="{ item }">
        <td class="table-cell">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0" :style="{ background: 'var(--border-light)' }">
              <img v-if="item.thumbnail_url" :src="item.thumbnail_url" class="w-full h-full object-cover" />
              <div v-else class="w-full h-full flex items-center justify-center text-lg">
                <ShoppingBagIcon class="w-4 h-4" :style="{ color: 'var(--text-muted)' }" />
              </div>
            </div>
            <div>
              <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">{{ item.name }}</p>
              <p class="text-xs" :style="{ color: 'var(--text-muted)' }">{{ item.sku || 'No SKU' }}</p>
              <p v-if="item.status === 'rejected' && item.rejection_reason" class="text-xs mt-0.5" :style="{ color: '#dc2626' }">
                {{ item.rejection_reason }}
              </p>
            </div>
          </div>
        </td>

        <td class="table-cell">
          <StatusBadge :value="item.type" />
        </td>

        <td class="table-cell">
          <span
            v-if="item.is_owner"
            class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700"
          >
            My Product
          </span>
          <span
            v-else
            class="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600"
          >
            Platform
          </span>
        </td>

        <td class="table-cell">
          <template v-if="item.vendor_price">
            <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
              ৳{{ Number(item.vendor_price.price || item.vendor_price.sale_price || 0).toLocaleString() }}
            </p>
            <p v-if="item.vendor_price.sale_price" class="text-xs line-through" :style="{ color: 'var(--text-muted)' }">
              ৳{{ Number(item.vendor_price.price).toLocaleString() }}
            </p>
          </template>
          <template v-else>
            <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
              ৳{{ Number(item.current_price).toLocaleString() }}
            </p>
          </template>
        </td>

        <td class="table-cell">
          <span class="text-sm" :style="{ color: 'var(--text-primary)' }">
            {{ item.vendor_price?.stock_quantity ?? item.stock_quantity ?? 0 }}
          </span>
        </td>

        <td class="table-cell">
          <StatusBadge :value="item.status" />
        </td>

        <td class="table-cell text-right">
          <div class="flex items-center justify-end gap-1">
            <Tooltip v-if="canSubmit(item)" text="Submit for review">
              <button @click="moderate(item, 'submit', 'Product submitted for review.')"
                :disabled="actingUuid === item.uuid"
                class="p-1.5 rounded-lg border hover:border-emerald-400 transition-all disabled:opacity-40"
                :style="{ borderColor: 'var(--border-color)', color: '#059669' }">
                <PaperAirplaneIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip v-if="item.status === 'pending_review'" text="Withdraw from review">
              <button @click="moderate(item, 'withdraw', 'Product withdrawn from review.')"
                :disabled="actingUuid === item.uuid"
                class="p-1.5 rounded-lg border hover:border-amber-400 transition-all disabled:opacity-40"
                :style="{ borderColor: 'var(--border-color)', color: '#d97706' }">
                <ArrowUturnLeftIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip v-if="item.status === 'active' && item.is_owner" text="Pause listing">
              <button @click="moderate(item, 'pause', 'Product paused and removed from the storefront.')"
                :disabled="actingUuid === item.uuid"
                class="p-1.5 rounded-lg border hover:border-slate-400 transition-all disabled:opacity-40"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }">
                <PauseCircleIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="View">
              <router-link :to="`/products/${item.uuid}`"
                class="p-1.5 rounded-lg border hover:border-gray-400 transition-all"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }">
                <EyeIcon class="w-4 h-4" />
              </router-link>
            </Tooltip>
            <Tooltip text="Edit">
              <router-link :to="`/products/${item.uuid}/edit`"
                class="p-1.5 rounded-lg border hover:border-blue-400 transition-all"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--color-primary)' }">
                <PencilIcon class="w-4 h-4" />
              </router-link>
            </Tooltip>
            <Tooltip text="Remove">
              <button @click="confirmDelete(item)"
                class="p-1.5 rounded-lg border hover:border-red-400 transition-all"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--color-danger, #ef4444)' }">
                <TrashIcon class="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </td>
      </template>
    </DataTable>

    <ConfirmModal
      :show="!!deleteTarget"
      :title="deleteTarget?.is_owner ? 'Delete Product' : 'Remove Product'"
      :message="deleteTarget?.is_owner
        ? `Delete '${deleteTarget?.name}' permanently from your shop and catalog?`
        : `Remove '${deleteTarget?.name}' from your shop? It can be re-added later.`"
      :loading="deleting"
      :confirm-text="deleteTarget?.is_owner ? 'Delete' : 'Remove'"
      @confirm="doDelete"
      @cancel="deleteTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { productApi } from '@/api'
import {
  ShoppingBagIcon,
  PencilIcon,
  TrashIcon,
  EyeIcon,
  ArrowPathIcon,
  ArrowDownTrayIcon,
  PaperAirplaneIcon,
  ArrowUturnLeftIcon,
  PauseCircleIcon,
} from '@heroicons/vue/24/outline'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const products = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const deleteTarget = ref(null)
const deleting = ref(false)

const breadcrumbItems = computed(() => [
  { label: 'Products', icon: ShoppingBagIcon }
])

const statusOptions = [
  { value: '', label: 'All Status' },
  { value: 'active', label: 'Active' },
  { value: 'pending_review', label: 'In Review' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'draft', label: 'Draft' },
  { value: 'inactive', label: 'Paused' },
]

const columns = [
  { key: 'name', label: 'Product', class: 'w-64' },
  { key: 'type', label: 'Type', class: 'w-24' },
  { key: 'owner', label: 'Owner', class: 'w-28' },
  { key: 'price', label: 'Price', class: 'w-28' },
  { key: 'stock', label: 'Stock', class: 'w-20' },
  { key: 'status', label: 'Status', class: 'w-24' },
  { key: 'actions', label: 'Action', class: 'w-28 text-right' },
]

async function load(page = 1) {
  loading.value = true
  try {
    const res = await productApi.list({
      page,
      search: search.value,
      status: statusFilter.value || undefined,
      per_page: 20,
    })
    products.value = res.data.data || []
    pagination.value = res.data.pagination || null
  } catch {
    toast.error('Failed to load products.')
  } finally {
    loading.value = false
  }
}

function exportProducts() {
  const cols = [
    { key: 'name', label: 'Product Name' },
    { key: 'sku', label: 'SKU' },
    { key: 'type', label: 'Type' },
    { key: 'vendor_price', label: 'Price (৳)', transform: (v) => `৳${Number(v?.price || v?.sale_price || 0).toLocaleString()}` },
    { key: 'vendor_price', label: 'Stock', transform: (v) => v?.stock_quantity ?? 0 },
    { key: 'status', label: 'Status' },
  ]
  exportToCsv(products.value, cols, `products-export-${products.value.length}-items`)
}

function confirmDelete(item) {
  deleteTarget.value = item
}

async function doDelete() {
  deleting.value = true
  try {
    await productApi.destroy(deleteTarget.value.uuid)
    toast.success('Product removed from your shop.')
    deleteTarget.value = null
    load()
  } catch {
    toast.error('Failed to remove product.')
  } finally {
    deleting.value = false
  }
}

const actingUuid = ref('')

function canSubmit(item) {
  return item.is_owner && ['draft', 'rejected', 'inactive'].includes(item.status)
}

async function moderate(item, action, message) {
  actingUuid.value = item.uuid
  try {
    await productApi[action](item.uuid)
    toast.success(message)
    load()
  } catch (e) {
    const errors = e?.response?.data?.errors
    const firstError = errors ? Object.values(errors)[0]?.[0] : null
    toast.error(firstError || e?.response?.data?.message || 'Could not update this product.')
  } finally {
    actingUuid.value = ''
  }
}

onMounted(() => load())
</script>

<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Daraz-Style Fulfillment KPIs -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-5">
      <div class="card p-4">
        <p class="text-[11px] font-semibold uppercase" :style="{ color: 'var(--text-muted)' }">Total Orders</p>
        <p class="text-xl font-black mt-1" :style="{ color: 'var(--text-primary)' }">{{ stats.total_orders || 0 }}</p>
      </div>
      <div class="card p-4 cursor-pointer" @click="selectTab('pending')">
        <p class="text-[11px] font-semibold uppercase" :style="{ color: 'var(--text-muted)' }">Pending Accept</p>
        <p class="text-xl font-black mt-1" :style="{ color: 'var(--warning)' }">{{ stats.pending_orders || 0 }}</p>
      </div>
      <div class="card p-4 cursor-pointer" @click="selectTab('ready_to_ship')">
        <p class="text-[11px] font-semibold uppercase" :style="{ color: 'var(--text-muted)' }">Ready to Ship</p>
        <p class="text-xl font-black mt-1" :style="{ color: 'var(--color-primary)' }">{{ stats.ready_to_ship || 0 }}</p>
      </div>
      <div class="card p-4 cursor-pointer" @click="selectTab('sla_breached')">
        <p class="text-[11px] font-semibold uppercase" :style="{ color: 'var(--text-muted)' }">SLA At-Risk / Breached</p>
        <p class="text-xl font-black mt-1" :style="{ color: 'var(--danger)' }">{{ stats.sla_breached || 0 }}</p>
      </div>
    </div>

    <!-- Fulfillment Queue Tabs -->
    <div class="card p-2 mb-4 flex flex-wrap items-center gap-1.5">
      <button
        v-for="tab in fulfillmentTabs"
        :key="tab.key"
        @click="selectTab(tab.key)"
        class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
        :style="activeTab === tab.key
          ? { backgroundColor: 'var(--color-primary)', color: '#fff' }
          : { color: 'var(--text-secondary)' }"
      >
        {{ tab.label }}
      </button>

      <button
        @click="showCancelRequests = !showCancelRequests"
        class="ml-auto px-3 py-1.5 rounded-lg text-xs font-semibold border"
        :style="{
          borderColor: cancelRequests.length ? 'var(--warning)' : 'var(--border)',
          color: cancelRequests.length ? 'var(--warning)' : 'var(--text-secondary)',
        }"
      >
        Cancel Requests ({{ pendingCancelCount }})
      </button>
    </div>

    <!-- Pending Customer Cancel Requests Panel -->
    <transition name="panel-slide">
      <div v-if="showCancelRequests" class="card p-4 mb-4 space-y-3">
        <div class="flex items-center justify-between">
          <h3 class="text-sm font-bold" :style="{ color: 'var(--text-primary)' }">Customer Cancellation Requests</h3>
          <button @click="showCancelRequests = false" class="text-xs" :style="{ color: 'var(--text-muted)' }">Close</button>
        </div>
        <div v-if="cancelRequests.length === 0" class="text-xs py-2" :style="{ color: 'var(--text-muted)' }">
          No cancellation requests for your shop.
        </div>
        <div v-else class="divide-y" :style="{ borderColor: 'var(--border-light)' }">
          <div v-for="req in cancelRequests" :key="req.uuid" class="py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div>
              <router-link :to="`/orders/${req.order?.uuid}`" class="font-bold underline" :style="{ color: 'var(--color-primary)' }">
                #{{ req.order?.order_number }}
              </router-link>
              <span class="ml-2" :style="{ color: 'var(--text-secondary)' }">{{ req.reason }}</span>
            </div>
            <div class="flex items-center gap-2">
              <StatusBadge :value="req.status" />
              <template v-if="req.status === 'pending'">
                <button @click="reviewCancel(req, 'approved')" class="btn-primary text-xs py-1 px-2.5">Approve Cancel</button>
                <button @click="reviewCancel(req, 'rejected')" class="btn-secondary text-xs py-1 px-2.5">Reject</button>
              </template>
            </div>
          </div>
        </div>
      </div>
    </transition>

    <!-- Bulk Action Bar -->
    <transition name="panel-slide">
      <div v-if="selectedOrders.size > 0" class="card p-3 mb-4 flex items-center gap-3"
        :style="{ borderColor: 'var(--color-primary)', borderWidth: '1.5px' }">
        <span class="text-sm font-semibold" :style="{ color: 'var(--text-primary)' }">
          {{ selectedOrders.size }} selected
        </span>
        <div class="flex items-center gap-2 ml-auto">
          <SelectBox
            v-model="bulkStatus"
            :options="bulkStatusOptions"
            placeholder="Change status to..."
            size="sm"
          />
          <button @click="applyBulkStatus" :disabled="!bulkStatus || applyingBulk" class="btn-primary text-xs py-1.5 px-3">
            {{ applyingBulk ? 'Applying...' : 'Apply' }}
          </button>
          <button @click="clearSelection"
            class="px-3 py-1.5 rounded-lg text-xs font-medium border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">
            Clear
          </button>
        </div>
      </div>
    </transition>

    <!-- Date Range Filter Panel -->
    <transition name="panel-slide">
      <div v-if="showFilters" class="card p-4 mb-4 flex flex-wrap items-end gap-4">
        <div>
          <label class="label">Order Date</label>
          <DatePicker
            v-model:from="dateFrom"
            v-model:to="dateTo"
            :presets="datePresets"
            range
            placeholder="Order date"
            display-format="MMM dd, yyyy"
          />
        </div>
        <button @click="load(1)" class="btn-primary text-sm py-1.5 px-4">Apply</button>
        <button @click="clearDateFilter" v-if="dateFrom || dateTo"
          class="px-3 py-1.5 rounded-lg text-xs font-medium border"
          :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">
          Clear Dates
        </button>
      </div>
    </transition>

    <div class="w-full overflow-x-auto">
      <DataTable
        :items="orders"
        :columns="columns"
        :loading="loading"
        searchable
        :pagination="pagination"
        search-placeholder="Order number, name, phone..."
        empty-text="No orders found"
        @search="q => { search = q; load(1) }"
        @page="load"
      >
        <template #actions>
          <button @click="showFilters = !showFilters"
            class="px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border"
            :style="{ borderColor: showFilters ? 'var(--color-primary)' : 'var(--border)', color: showFilters ? 'var(--color-primary)' : 'var(--text-secondary)' }">
            <FunnelIcon class="w-4 h-4" />
            Filters
          </button>
          <button @click="exportOrders"
            class="px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">
            <ArrowDownTrayIcon class="w-4 h-4" />
            Export
          </button>
          <button @click="load()"
            class="px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }"
            title="Refresh">
            <ArrowPathIcon class="w-4 h-4" />
          </button>
        </template>

        <template #filters>
          <SelectBox v-model="statusFilter" :options="statusOptions" placeholder="All Status" size="md" @change="load(1)" />
        </template>

        <template #empty-icon>
          <ClipboardDocumentListIcon class="w-10 h-10 mx-auto" :style="{ color: 'var(--text-muted)' }" />
        </template>

        <template #default="{ item }">
          <td class="table-cell w-10">
            <input type="checkbox"
              :checked="selectedOrders.has(item.uuid)"
              @change="toggleSelect(item.uuid)"
              class="w-4 h-4 rounded cursor-pointer"
              :style="{ accentColor: 'var(--color-primary)' }"
            />
          </td>
          <td class="table-cell">
            <div class="flex items-center gap-1.5">
              <router-link :to="`/orders/${item.uuid}`" class="font-bold text-sm hover:underline" :style="{ color: 'var(--text-primary)' }">
                #{{ item.order_number }}
              </router-link>
              <span v-if="item.sla?.is_sla_breached"
                class="text-[10px] font-bold px-1.5 py-0.5 rounded"
                :style="{ backgroundColor: 'color-mix(in srgb, var(--danger) 15%, transparent)', color: 'var(--danger)' }">
                SLA
              </span>
            </div>
            <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
              {{ formatDate(item.created_at) }}
              <span v-if="item.warehouse?.code"> • {{ item.warehouse.code }}</span>
            </p>
          </td>

          <td class="table-cell">
            <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
              {{ item.shipping_address?.name || item.user?.name || 'N/A' }}
            </p>
            <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
              {{ item.shipping_address?.phone || item.user?.phone || '' }}
            </p>
          </td>

          <td class="table-cell whitespace-nowrap">
            <StatusBadge :value="item.status" />
          </td>

          <td class="table-cell whitespace-nowrap">
            <StatusBadge :value="item.payment_status" />
          </td>

          <td class="table-cell">
            <p class="font-bold" :style="{ color: 'var(--color-primary)' }">
              ৳{{ Number(item.total || item.total_amount).toLocaleString() }}
            </p>
            <p class="text-xs uppercase" :style="{ color: 'var(--text-muted)' }">
              {{ item.payment_method || '' }}
            </p>
          </td>

          <td class="table-cell text-right">
            <div class="flex items-center justify-end gap-1 whitespace-nowrap">
              <Tooltip text="Manage & Pack Order">
                <router-link :to="`/orders/${item.uuid}`"
                  class="p-1.5 rounded-lg border inline-flex items-center"
                  :style="{ borderColor: 'var(--border)', color: 'var(--text-muted)' }">
                  <EyeIcon class="w-4 h-4" />
                </router-link>
              </Tooltip>
            </div>
          </td>
        </template>
      </DataTable>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, onMounted, computed } from 'vue'
import { startOfYear } from 'date-fns'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import DatePicker from '@ecom/ui/components/DatePicker.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { orderApi } from '@/api'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ClipboardDocumentListIcon,
  EyeIcon,
  FunnelIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const orders = ref([])
const cancelRequests = ref([])
const showCancelRequests = ref(false)
const pagination = ref(null)
const loading = ref(true)
const applyingBulk = ref(false)

const search = ref('')
const activeTab = ref('')
const statusFilter = ref('')
const showFilters = ref(false)
const dateFrom = ref('')
const dateTo = ref('')

const stats = reactive({
  total_orders: 0,
  pending_orders: 0,
  ready_to_ship: 0,
  sla_breached: 0,
})

const breadcrumbItems = computed(() => [{ label: 'Orders', icon: ClipboardDocumentListIcon }])
const pendingCancelCount = computed(() => cancelRequests.value.filter(c => c.status === 'pending').length)

const fulfillmentTabs = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'New Pending' },
  { key: 'confirmed', label: 'Confirmed' },
  { key: 'processing', label: 'To Pack' },
  { key: 'ready_to_ship', label: 'Ready to Ship' },
  { key: 'shipped', label: 'Shipped' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
  { key: 'sla_breached', label: 'SLA At-Risk' },
]

/* ─── Bulk Actions ─── */
const selectedOrders = ref(new Set())
const bulkStatus = ref('')
const bulkStatusOptions = [
  { value: '', label: 'Change status to...' },
  { value: 'confirmed', label: 'Accept / Confirm' },
  { value: 'processing', label: 'Mark Packing' },
  { value: 'ready_to_ship', label: 'Mark Ready to Ship' },
  { value: 'shipped', label: 'Mark Shipped' },
  { value: 'delivered', label: 'Mark Delivered' },
  { value: 'cancelled', label: 'Cancel Orders' },
]

const statusOptions = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Packing / Processing' },
  { value: 'ready_to_ship', label: 'Ready to Ship' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed_delivery', label: 'Failed Delivery' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
]

function selectTab(key) {
  activeTab.value = key
  statusFilter.value = key === 'sla_breached' ? '' : key
  load(1)
}

function toggleSelect(uuid) {
  const newSet = new Set(selectedOrders.value)
  if (newSet.has(uuid)) newSet.delete(uuid)
  else newSet.add(uuid)
  selectedOrders.value = newSet
}

function clearSelection() {
  selectedOrders.value = new Set()
  bulkStatus.value = ''
}

async function applyBulkStatus() {
  if (!bulkStatus.value || !selectedOrders.value.size) return
  applyingBulk.value = true
  try {
    const res = await orderApi.bulkStatus({
      order_uuids: Array.from(selectedOrders.value),
      status: bulkStatus.value,
    })
    const result = res.data?.data || {}
    toast.success(`Updated ${result.updated_count || 0} order(s).${result.skipped_count ? ` (${result.skipped_count} skipped)` : ''}`)
    clearSelection()
    await Promise.all([load(pagination.value?.current_page || 1), loadStats()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Bulk update failed.')
  } finally {
    applyingBulk.value = false
  }
}

const datePresets = [
  { label: '7 Days', days: 7 },
  { label: '30 Days', days: 30 },
  { label: '90 Days', days: 90 },
  { label: 'This Year', getRange: () => ({ from: startOfYear(new Date()), to: new Date() }) },
]

function clearDateFilter() {
  dateFrom.value = ''
  dateTo.value = ''
  load(1)
}

const columns = [
  { key: 'select', label: '', class: 'w-10' },
  { key: 'order', label: 'Order / Warehouse', class: 'min-w-[170px]' },
  { key: 'customer', label: 'Customer', class: 'min-w-[170px]' },
  { key: 'status', label: 'Status', class: 'min-w-[140px]' },
  { key: 'payment', label: 'Payment', class: 'min-w-[120px]' },
  { key: 'total', label: 'Total', class: 'min-w-[120px]' },
  { key: 'actions', label: 'Action', class: 'w-20 text-right' },
]

function formatDate(d) {
  return d
    ? new Date(d).toLocaleDateString('en-BD', { day: '2-digit', month: 'short', year: 'numeric' })
    : ''
}

function exportOrders() {
  const cols = [
    { key: 'order_number', label: 'Order #' },
    { key: 'customer_name', label: 'Customer', transform: (_, item) => item.shipping_address?.name || '' },
    { key: 'status', label: 'Status' },
    { key: 'payment_status', label: 'Payment' },
    { key: 'total_amount', label: 'Total (৳)', transform: v => `৳${Number(v || 0).toLocaleString()}` },
    { key: 'created_at', label: 'Date', transform: v => v ? new Date(v).toLocaleDateString() : '' },
  ]
  exportToCsv(orders.value, cols, `vendor-orders-${orders.value.length}`)
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await orderApi.list({
      page,
      search: search.value || undefined,
      status: statusFilter.value || undefined,
      sla_breached: activeTab.value === 'sla_breached' ? 1 : undefined,
      from: dateFrom.value || undefined,
      to: dateTo.value || undefined,
      per_page: 20,
    })
    orders.value = res.data.data || []
    pagination.value = res.data.meta || res.data.pagination
    selectedOrders.value = new Set()
  } finally {
    loading.value = false
  }
}

async function loadStats() {
  try {
    const res = await orderApi.stats()
    Object.assign(stats, res.data?.data || {})
  } catch {}
}

async function loadCancelRequests() {
  try {
    const res = await orderApi.cancelRequests({ per_page: 20 })
    cancelRequests.value = res.data?.data || []
  } catch {}
}

async function reviewCancel(req, status) {
  try {
    await orderApi.reviewCancelRequest(req.uuid, { status })
    toast.success(`Cancellation request ${status}.`)
    await Promise.all([loadCancelRequests(), load(), loadStats()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Could not update request.')
  }
}

onMounted(() => {
  load()
  loadStats()
  loadCancelRequests()
})
</script>

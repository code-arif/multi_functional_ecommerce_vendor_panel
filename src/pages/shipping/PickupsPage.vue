<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- KPI Strip -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)' }"
        >
          <ClipboardDocumentListIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Total Pickups</p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.total_pickups || 0).toLocaleString() }}
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 16%, transparent)' }"
        >
          <ClockIcon class="w-5 h-5" :style="{ color: 'var(--warning)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Pending</p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.pending_pickups || 0).toLocaleString() }}
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--info) 16%, transparent)' }"
        >
          <TruckIcon class="w-5 h-5" :style="{ color: 'var(--info)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Scheduled</p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.scheduled_pickups || 0).toLocaleString() }}
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--success) 16%, transparent)' }"
        >
          <CheckCircleIcon class="w-5 h-5" :style="{ color: 'var(--success)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Collected</p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.completed_pickups || 0).toLocaleString() }}
          </p>
        </div>
      </div>
    </div>

    <DataTable
      :items="pickups"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search reference code, contact name, phone or address..."
      empty-icon="📦"
      empty-text="No courier pickup requests yet"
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
          v-model="courierFilter"
          :options="courierFilterOptions"
          placeholder="All Couriers"
          searchable
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="openModal"
          class="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
        >
          <PlusIcon class="w-4 h-4" />
          New Pickup
        </button>
        <button
          @click="exportCsv"
          class="px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
          title="Export CSV"
        >
          <ArrowDownTrayIcon class="w-4 h-4" />
          Export
        </button>
        <button
          @click="refreshAll"
          class="px-3 py-2 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5"
          :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
          title="Refresh"
        >
          <ArrowPathIcon class="w-4 h-4" />
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <td class="table-cell align-top">
          <p class="font-mono text-xs font-bold" :style="{ color: 'var(--text-primary)' }">
            {{ item.reference_code }}
          </p>
          <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
            Courier: {{ item.courier?.display_name || item.courier?.name || '—' }}
          </p>
          <p v-if="item.warehouse" class="text-[11px] mt-0.5 font-medium" :style="{ color: 'var(--color-primary)' }">
            Hub: {{ item.warehouse.name }} ({{ item.warehouse.code }})
          </p>
          <p v-if="item.orders && item.orders.length" class="text-[10px] mt-0.5 font-mono" :style="{ color: 'var(--text-secondary)' }">
            Orders: {{ item.orders.map(o => '#' + o.order_number).join(', ') }}
          </p>
        </td>

        <td class="table-cell align-top max-w-xs">
          <p class="text-xs font-semibold" :style="{ color: 'var(--text-primary)' }">
            {{ item.pickup_date }} ({{ formatTimeRange(item.pickup_time_from, item.pickup_time_to) }})
          </p>
          <p class="text-[11px] line-clamp-2 mt-0.5" :style="{ color: 'var(--text-muted)' }">{{ item.address }}</p>
          <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
            {{ item.contact_name }} • {{ item.contact_phone }}
          </p>
        </td>

        <td class="table-cell align-top">
          <StatusBadge :value="mapStatusBadge(item.status)" :label="formatStatus(item.status)" />
          <p class="text-[11px] mt-1" :style="{ color: 'var(--text-muted)' }">
            {{ formatDate(item.picked_up_at || item.scheduled_at || item.created_at) }}
          </p>
        </td>

        <td class="table-cell align-top text-right">
          <button
            v-if="item.status === 'pending'"
            @click="cancelTarget = item"
            class="px-3 py-1.5 rounded-lg border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-semibold"
          >
            Cancel
          </button>
          <span v-else class="text-xs" :style="{ color: 'var(--text-muted)' }">—</span>
        </td>
      </template>
    </DataTable>

    <!-- Request Pickup Modal -->
    <Teleport to="body">
      <div v-if="showModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="showModal = false" />
        <div
          class="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden max-h-[90vh] flex flex-col"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <h3 class="text-base font-bold text-slate-900">Request Courier Pickup</h3>
              <p class="text-xs text-slate-500 mt-0.5">Schedule parcel collection from your warehouse/store</p>
            </div>
            <button @click="showModal = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitPickup" class="p-6 overflow-y-auto space-y-4 bg-white">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Courier Partner *</label>
                <SelectBox
                  v-model="form.courier_uuid"
                  :options="courierModalOptions"
                  placeholder="Select courier..."
                  searchable
                  full-width
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Warehouse (Auto-fills Address)</label>
                <SelectBox
                  v-model="form.warehouse_uuid"
                  :options="warehouseModalOptions"
                  placeholder="Optional warehouse..."
                  searchable
                  full-width
                  @change="onWarehouseSelect"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Pickup Date *</label>
                <input
                  v-model="form.pickup_date"
                  type="date"
                  :min="todayDate"
                  required
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">From *</label>
                <input
                  v-model="form.pickup_time_from"
                  type="time"
                  required
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">To *</label>
                <input
                  v-model="form.pickup_time_to"
                  type="time"
                  required
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Contact Name *</label>
                <input
                  v-model="form.contact_name"
                  type="text"
                  required
                  placeholder="Warehouse manager"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Contact Phone *</label>
                <input
                  v-model="form.contact_phone"
                  type="text"
                  required
                  placeholder="017..."
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Pickup Address *</label>
              <textarea
                v-model="form.address"
                rows="3"
                required
                placeholder="Full store or warehouse street address..."
                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              ></textarea>
            </div>

            <div v-if="readyOrders.length">
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                Attach Packed / Ready-to-Ship Orders (Optional)
              </label>
              <div class="max-h-32 overflow-y-auto rounded-xl border border-slate-200 p-2.5 space-y-1.5 bg-slate-50">
                <label
                  v-for="o in readyOrders"
                  :key="o.uuid"
                  class="flex items-center justify-between gap-2 text-xs text-slate-800 cursor-pointer hover:bg-white rounded px-2 py-1"
                >
                  <span class="inline-flex items-center gap-2">
                    <input
                      type="checkbox"
                      :value="o.uuid"
                      v-model="form.order_uuids"
                      class="w-3.5 h-3.5 rounded"
                      style="accent-color: var(--color-primary)"
                    />
                    <span class="font-mono font-bold">#{{ o.order_number }}</span>
                  </span>
                  <span class="text-[11px] text-slate-500">৳{{ Number(o.total_amount || 0).toLocaleString() }}</span>
                </label>
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Notes</label>
              <textarea
                v-model="form.notes"
                rows="2"
                placeholder="Parcel count / handling instructions..."
                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
              <button type="button" @click="showModal = false" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="submitting || !form.courier_uuid"
                class="px-5 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-50"
                :style="{ backgroundColor: 'var(--color-primary, #10b981)' }"
              >
                {{ submitting ? 'Submitting...' : 'Submit Request' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <ConfirmModal
      :show="!!cancelTarget"
      title="Cancel Pickup Request"
      :message="`Cancel pickup '${cancelTarget?.reference_code}'?`"
      :loading="cancelling"
      @confirm="doCancelPickup"
      @cancel="cancelTarget = null"
    />
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { shippingApi, warehouseApi, orderApi } from '@/api'
import {
  TruckIcon,
  ClipboardDocumentListIcon,
  ClockIcon,
  CheckCircleIcon,
  PlusIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()

const pickups = ref([])
const couriers = ref([])
const warehouses = ref([])
const readyOrders = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('all')
const courierFilter = ref('')

const showModal = ref(false)
const submitting = ref(false)
const cancelTarget = ref(null)
const cancelling = ref(false)

const summary = ref({
  total_pickups: 0,
  pending_pickups: 0,
  scheduled_pickups: 0,
  completed_pickups: 0,
})

const todayDate = new Date().toISOString().split('T')[0]

const form = reactive({
  courier_uuid: '',
  warehouse_uuid: '',
  pickup_date: todayDate,
  pickup_time_from: '10:00',
  pickup_time_to: '14:00',
  contact_name: '',
  contact_phone: '',
  address: '',
  notes: '',
  order_uuids: [],
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping', to: '/shipping', icon: TruckIcon },
  { label: 'Pickups', icon: ClipboardDocumentListIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'scheduled', label: 'Scheduled' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'failed', label: 'Failed' },
]

const courierFilterOptions = computed(() => [
  { value: '', label: 'All Couriers' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const courierModalOptions = computed(() =>
  couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name }))
)

const warehouseModalOptions = computed(() => [
  { value: '', label: 'Manual Address' },
  ...warehouses.value.map(w => ({ value: w.uuid, label: `${w.name} (${w.code})` })),
])

const columns = [
  { key: 'reference', label: 'Reference & Courier', class: 'w-56' },
  { key: 'schedule', label: 'Pickup Window & Address' },
  { key: 'status', label: 'Status', class: 'w-36' },
  { key: 'actions', label: 'Action', class: 'w-28 text-right' },
]

function mapStatusBadge(status) {
  if (status === 'picked_up') return 'approved'
  if (['cancelled', 'failed'].includes(status)) return 'rejected'
  if (status === 'scheduled') return 'active'
  return 'pending'
}

function formatStatus(status) {
  return String(status || '').replace(/_/g, ' ')
}

function formatTimeRange(from, to) {
  if (!from && !to) return 'Anytime'
  return `${String(from || '').slice(0, 5)} - ${String(to || '').slice(0, 5)}`
}

function formatDate(d) {
  if (!d) return '—'
  return new Date(d).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

async function loadSummary() {
  try {
    const res = await shippingApi.summary()
    if (res.data?.data) summary.value = res.data.data
  } catch {
    // Non-blocking
  }
}

async function loadCouriers() {
  try {
    const res = await shippingApi.couriers({ active_only: 1, per_page: 100 })
    couriers.value = res.data?.data || []
  } catch {
    couriers.value = []
  }
}

async function loadWarehouseAndOrderOptions() {
  try {
    const [wRes, oRes] = await Promise.all([
      warehouseApi.list({ per_page: 100 }),
      orderApi.list({ status: 'ready_to_ship', per_page: 50 }),
    ])
    warehouses.value = wRes.data?.data || []
    readyOrders.value = oRes.data?.data || []
  } catch {
    // Non-blocking
  }
}

function onWarehouseSelect(uuid) {
  const w = warehouses.value.find(item => item.uuid === uuid)
  if (!w) return
  if (w.contact_name) form.contact_name = w.contact_name
  if (w.contact_phone) form.contact_phone = w.contact_phone
  const parts = [w.address_line_1, w.address_line_2, w.city, w.state, w.postal_code, w.country].filter(Boolean)
  if (parts.length) form.address = parts.join(', ')
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await shippingApi.pickups({
      page,
      search: search.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      courier_uuid: courierFilter.value || undefined,
      per_page: 20,
    })
    pickups.value = res.data.data || []
    pagination.value = res.data.pagination || res.data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load pickup requests')
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  await Promise.all([loadSummary(), load(pagination.value?.current_page || 1)])
}

function openModal() {
  form.courier_uuid = couriers.value[0]?.uuid || ''
  form.warehouse_uuid = ''
  form.pickup_date = todayDate
  form.pickup_time_from = '10:00'
  form.pickup_time_to = '14:00'
  form.contact_name = ''
  form.contact_phone = ''
  form.address = ''
  form.notes = ''
  form.order_uuids = []
  showModal.value = true
}

async function submitPickup() {
  if (!form.courier_uuid || (!form.warehouse_uuid && !form.address.trim())) return
  submitting.value = true
  try {
    await shippingApi.createPickup({
      courier_uuid: form.courier_uuid,
      warehouse_uuid: form.warehouse_uuid || undefined,
      pickup_date: form.pickup_date,
      pickup_time_from: form.pickup_time_from,
      pickup_time_to: form.pickup_time_to,
      contact_name: form.contact_name.trim() || undefined,
      contact_phone: form.contact_phone.trim() || undefined,
      address: form.address.trim() || undefined,
      order_uuids: form.order_uuids.length ? form.order_uuids : undefined,
      notes: form.notes.trim() || undefined,
    })
    toast.success('Pickup request submitted')
    showModal.value = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to submit pickup request')
  } finally {
    submitting.value = false
  }
}

async function doCancelPickup() {
  if (!cancelTarget.value) return
  cancelling.value = true
  try {
    await shippingApi.cancelPickup(cancelTarget.value.uuid)
    toast.success('Pickup request cancelled')
    cancelTarget.value = null
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to cancel pickup')
  } finally {
    cancelling.value = false
  }
}

function exportCsv() {
  if (!pickups.value.length) return toast.info('No pickups to export')
  const cols = [
    { key: 'reference', label: 'Reference' },
    { key: 'courier', label: 'Courier' },
    { key: 'date', label: 'Pickup Date' },
    { key: 'slot', label: 'Slot' },
    { key: 'address', label: 'Address' },
    { key: 'status', label: 'Status' },
  ]
  const rows = pickups.value.map(p => ({
    reference: p.reference_code,
    courier: p.courier?.name || '',
    date: p.pickup_date || '',
    slot: formatTimeRange(p.pickup_time_from, p.pickup_time_to),
    address: p.address,
    status: p.status,
  }))
  exportToCsv(rows, cols, 'vendor-pickups.csv')
}

onMounted(async () => {
  await Promise.all([loadSummary(), loadCouriers(), loadWarehouseAndOrderOptions(), load(1)])
})
</script>

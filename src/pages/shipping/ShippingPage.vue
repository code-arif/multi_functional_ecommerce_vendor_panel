<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Vendor Shipping KPI Strip -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)' }"
        >
          <TruckIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Total Shipments
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.total_shipments || 0).toLocaleString() }}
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
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Pending Dispatch
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number((summary.pending_count || 0) + (summary.processing_count || 0)).toLocaleString() }}
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--info) 16%, transparent)' }"
        >
          <MapPinIcon class="w-5 h-5" :style="{ color: 'var(--info)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            In Transit
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.in_transit_count || 0).toLocaleString() }}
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
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Delivered
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.delivered_count || 0).toLocaleString() }}
          </p>
        </div>
      </div>
    </div>

    <DataTable
      :items="shipments"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search tracking #, order #, recipient or phone..."
      empty-icon="🚚"
      empty-text="No shipments found for your store"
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
          @click="openCreateModal"
          class="btn-primary text-xs px-3.5 py-2 inline-flex items-center gap-1.5"
        >
          <PlusIcon class="w-4 h-4" />
          New Shipment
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
        <!-- Tracking & Order -->
        <td class="table-cell align-top">
          <p class="font-mono text-xs font-bold" :style="{ color: 'var(--text-primary)' }">
            {{ item.tracking_number || 'Pending Tracking' }}
          </p>
          <p v-if="item.order" class="text-[11px] mt-0.5" :style="{ color: 'var(--text-muted)' }">
            Order:
            <router-link
              v-if="item.order_uuid"
              :to="`/orders/${item.order_uuid}`"
              class="font-semibold hover:underline"
              :style="{ color: 'var(--color-primary)' }"
            >
              {{ item.order.order_number }}
            </router-link>
            <span v-else>{{ item.order.order_number }}</span>
          </p>
        </td>

        <!-- Courier -->
        <td class="table-cell align-top">
          <div v-if="item.courier">
            <p class="text-xs font-semibold" :style="{ color: 'var(--text-primary)' }">
              {{ item.courier.display_name || item.courier.name }}
            </p>
            <p class="text-[11px] uppercase" :style="{ color: 'var(--text-muted)' }">
              {{ item.method }} • ৳{{ Number(item.shipping_cost || 0).toLocaleString() }}
            </p>
          </div>
          <span v-else class="inline-block px-2 py-0.5 rounded bg-amber-50 text-amber-800 text-[11px] font-semibold">
            Unassigned
          </span>
        </td>

        <!-- Recipient -->
        <td class="table-cell align-top max-w-xs">
          <p class="text-xs font-semibold truncate" :style="{ color: 'var(--text-primary)' }">
            {{ item.recipient_name || '—' }}
          </p>
          <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">{{ item.recipient_phone || '—' }}</p>
          <p class="text-[11px] line-clamp-2" :style="{ color: 'var(--text-muted)' }">
            {{ item.recipient_address || '—' }}
          </p>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge :value="mapStatusBadge(item.status)" :label="formatStatus(item.status)" />
          <p class="text-[11px] mt-1" :style="{ color: 'var(--text-muted)' }">
            {{ formatDate(item.delivered_at || item.shipped_at || item.created_at) }}
          </p>
        </td>

        <!-- Actions -->
        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center justify-end gap-1.5">
            <Tooltip text="Tracking Timeline">
              <button
                @click="openDetailModal(item)"
                class="p-1.5 rounded-lg border transition-colors"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
              >
                <EyeIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="Print AWB label">
              <button
                @click="printAwb(item)"
                :disabled="printBusy === `${item.uuid}:awb`"
                class="p-1.5 rounded-lg border transition-colors disabled:opacity-40"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
              >
                <PrinterIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="Print packing slip">
              <button
                @click="printPackingSlip(item)"
                :disabled="printBusy === `${item.uuid}:slip`"
                class="p-1.5 rounded-lg border transition-colors disabled:opacity-40"
                :style="{ borderColor: 'var(--border-color)', color: 'var(--text-muted)' }"
              >
                <DocumentTextIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip text="Assign Courier">
              <button
                @click="openAssignModal(item)"
                :disabled="isTerminalStatus(item.status)"
                class="px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold disabled:opacity-40"
              >
                Courier
              </button>
            </Tooltip>
            <Tooltip text="Update Status">
              <button
                @click="openStatusModal(item)"
                class="px-2.5 py-1.5 rounded-lg text-white text-xs font-semibold"
                :style="{ backgroundColor: 'var(--color-primary)' }"
              >
                Update
              </button>
            </Tooltip>
          </div>
        </td>
      </template>
    </DataTable>

    <!-- Create Shipment Modal -->
    <Teleport to="body">
      <div v-if="createModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="createModal.show = false" />
        <div
          class="relative w-full max-w-lg bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">Create Shipment for Order</h3>
              <p class="text-xs text-slate-500 mt-0.5">Dispatch one of your store orders with tracking</p>
            </div>
            <button @click="createModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitCreate" class="p-6 space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Order *</label>
              <SelectBox
                v-model="createModal.order_uuid"
                :options="orderOptions"
                placeholder="Select order..."
                searchable
                full-width
              />
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Courier</label>
                <SelectBox
                  v-model="createModal.courier_uuid"
                  :options="courierModalOptions"
                  placeholder="Assign later"
                  searchable
                  full-width
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Method</label>
                <SelectBox v-model="createModal.method" :options="methodOptions" full-width />
              </div>
            </div>

            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Tracking #</label>
                <input
                  v-model="createModal.tracking_number"
                  type="text"
                  placeholder="Auto if blank"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Weight (kg)</label>
                <input
                  v-model="createModal.weight"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.5"
                  class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Notes</label>
              <textarea
                v-model="createModal.notes"
                rows="2"
                placeholder="Optional packing instructions..."
                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" @click="createModal.show = false" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="createModal.loading || !createModal.order_uuid"
                class="px-5 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-50"
                :style="{ backgroundColor: 'var(--color-primary, #10b981)' }"
              >
                {{ createModal.loading ? 'Creating...' : 'Create Shipment' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Assign Courier Modal -->
    <Teleport to="body">
      <div v-if="assignModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="assignModal.show = false" />
        <div
          class="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">Assign Courier</h3>
              <p class="text-xs text-slate-500 mt-0.5 font-mono">{{ assignModal.item?.tracking_number || assignModal.item?.uuid }}</p>
            </div>
            <button @click="assignModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitAssign" class="p-6 space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Courier Partner *</label>
              <SelectBox
                v-model="assignModal.courier_uuid"
                :options="courierModalOptions.filter(o => o.value !== '')"
                placeholder="Select courier..."
                searchable
                full-width
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Tracking Number</label>
              <input
                v-model="assignModal.tracking_number"
                type="text"
                placeholder="Leave blank to keep or auto-generate"
                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" @click="assignModal.show = false" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="assignModal.loading || !assignModal.courier_uuid"
                class="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
              >
                {{ assignModal.loading ? 'Saving...' : 'Assign Courier' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Update Status Modal -->
    <Teleport to="body">
      <div v-if="statusModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="statusModal.show = false" />
        <div
          class="relative w-full max-w-md bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h3 class="text-base font-bold text-slate-900">Update Shipment Status</h3>
              <p class="text-xs text-slate-500 mt-0.5 font-mono">{{ statusModal.item?.tracking_number || statusModal.item?.uuid }}</p>
            </div>
            <button @click="statusModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <form @submit.prevent="submitStatus" class="p-6 space-y-4 bg-white">
            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">Status *</label>
              <SelectBox
                v-model="statusModal.status"
                :options="statusOptions.filter(o => o.value !== 'all')"
                full-width
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Location / Hub</label>
              <input
                v-model="statusModal.location"
                type="text"
                placeholder="e.g. Store Warehouse / Dhaka Hub"
                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              />
            </div>

            <div>
              <label class="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1">Description</label>
              <textarea
                v-model="statusModal.description"
                rows="3"
                placeholder="Optional tracking update note..."
                class="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:outline-none"
              ></textarea>
            </div>

            <div class="flex items-center justify-end gap-2 pt-2">
              <button type="button" @click="statusModal.show = false" class="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="submit"
                :disabled="statusModal.loading"
                class="px-5 py-2 rounded-xl text-white text-xs font-semibold disabled:opacity-50"
                :style="{ backgroundColor: 'var(--color-primary, #10b981)' }"
              >
                {{ statusModal.loading ? 'Updating...' : 'Save Status' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Tracking Timeline Modal -->
    <Teleport to="body">
      <div v-if="detailModal.show" class="fixed inset-0 z-[100] flex items-center justify-center p-4">
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="detailModal.show = false" />
        <div
          class="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 overflow-hidden max-h-[85vh] flex flex-col"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <div class="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div>
              <h3 class="text-base font-bold text-slate-900">Shipment Tracking Timeline</h3>
              <p class="text-xs text-slate-500 font-mono mt-0.5">{{ detailModal.data?.tracking_number || detailModal.data?.uuid }}</p>
            </div>
            <button @click="detailModal.show = false" class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100">
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <div class="p-6 overflow-y-auto space-y-4 bg-white">
            <div v-if="detailModal.loading" class="py-6 text-center text-xs text-slate-500">Loading tracking events...</div>
            <template v-else-if="detailModal.data">
              <div class="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs space-y-1">
                <p class="font-bold text-slate-900">{{ detailModal.data.recipient_name }}</p>
                <p class="text-slate-600">{{ detailModal.data.recipient_phone }}</p>
                <p class="text-slate-600">{{ detailModal.data.recipient_address }}</p>
              </div>

              <div class="space-y-3 border-l-2 border-slate-200 pl-4 ml-2">
                <div
                  v-for="ev in (detailModal.data.tracking_histories || [])"
                  :key="ev.uuid"
                  class="relative space-y-0.5"
                >
                  <span class="absolute -left-[21px] top-1 w-2.5 h-2.5 rounded-full bg-emerald-600 ring-4 ring-white"></span>
                  <div class="flex items-center justify-between gap-2 text-xs">
                    <span class="font-bold text-slate-900 uppercase">{{ formatStatus(ev.status) }}</span>
                    <span class="text-[11px] text-slate-500">{{ formatDate(ev.tracked_at) }}</span>
                  </div>
                  <p class="text-xs text-slate-700">{{ ev.description }}</p>
                  <p v-if="ev.location" class="text-[11px] text-slate-500">{{ ev.location }}</p>
                </div>
                <p v-if="!(detailModal.data.tracking_histories || []).length" class="text-xs text-slate-500">
                  No tracking checkpoints yet.
                </p>
              </div>
            </template>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import { useDocumentDownload } from '@ecom/ui/composables/useDocumentDownload'
import { shippingApi, orderApi } from '@/api'
import {
  TruckIcon,
  ClockIcon,
  MapPinIcon,
  CheckCircleIcon,
  PlusIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  EyeIcon,
  PrinterIcon,
  DocumentTextIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const { exportToCsv } = useCsvExport()
const { downloadDocument } = useDocumentDownload()
const printBusy = ref('')

const shipments = ref([])
const couriers = ref([])
const orders = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('all')
const courierFilter = ref('')

const summary = ref({
  total_shipments: 0,
  pending_count: 0,
  processing_count: 0,
  in_transit_count: 0,
  delivered_count: 0,
})

const createModal = reactive({
  show: false,
  loading: false,
  order_uuid: '',
  courier_uuid: '',
  method: 'standard',
  tracking_number: '',
  weight: '',
  notes: '',
})

const assignModal = reactive({
  show: false,
  loading: false,
  item: null,
  courier_uuid: '',
  tracking_number: '',
})

const statusModal = reactive({
  show: false,
  loading: false,
  item: null,
  status: 'processing',
  location: '',
  description: '',
})

const detailModal = reactive({
  show: false,
  loading: false,
  data: null,
})

const breadcrumbItems = computed(() => [
  { label: 'Shipping', icon: TruckIcon },
  { label: 'Shipments', icon: TruckIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Statuses' },
  { value: 'pending', label: 'Pending' },
  { value: 'processing', label: 'Processing' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'failed', label: 'Failed' },
  { value: 'returned', label: 'Returned' },
  { value: 'cancelled', label: 'Cancelled' },
]

const methodOptions = [
  { value: 'standard', label: 'Standard' },
  { value: 'express', label: 'Express' },
  { value: 'same_day', label: 'Same Day' },
  { value: 'overnight', label: 'Overnight' },
  { value: 'freight', label: 'Freight' },
]

const courierFilterOptions = computed(() => [
  { value: '', label: 'All Couriers' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const courierModalOptions = computed(() => [
  { value: '', label: 'Assign Later' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

const orderOptions = computed(() =>
  orders.value.map(o => ({
    value: o.uuid,
    label: `${o.order_number} — ${o.shipping_name || o.customer?.name || 'Customer'}`,
  }))
)

const columns = [
  { key: 'tracking', label: 'Tracking & Order', class: 'w-56' },
  { key: 'courier', label: 'Courier', class: 'w-44' },
  { key: 'recipient', label: 'Recipient' },
  { key: 'status', label: 'Status', class: 'w-36' },
  { key: 'actions', label: 'Actions', class: 'w-60 text-right' },
]

function mapStatusBadge(status) {
  if (status === 'delivered') return 'approved'
  if (['failed', 'returned', 'cancelled'].includes(status)) return 'rejected'
  if (['in_transit', 'out_for_delivery', 'picked_up', 'processing'].includes(status)) return 'active'
  return 'pending'
}

function formatStatus(status) {
  return String(status || '').replace(/_/g, ' ')
}

function isTerminalStatus(status) {
  return ['delivered', 'returned', 'cancelled'].includes(status)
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

async function load(page = 1) {
  loading.value = true
  try {
    const res = await shippingApi.shipments({
      page,
      search: search.value || undefined,
      status: statusFilter.value !== 'all' ? statusFilter.value : undefined,
      courier_uuid: courierFilter.value || undefined,
      per_page: 20,
    })
    shipments.value = res.data.data || []
    pagination.value = res.data.pagination || res.data.meta || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load shipments')
  } finally {
    loading.value = false
  }
}

async function refreshAll() {
  await Promise.all([loadSummary(), load(pagination.value?.current_page || 1)])
}

async function openCreateModal() {
  createModal.order_uuid = ''
  createModal.courier_uuid = ''
  createModal.method = 'standard'
  createModal.tracking_number = ''
  createModal.weight = ''
  createModal.notes = ''
  createModal.show = true

  if (!orders.value.length) {
    try {
      const res = await orderApi.list({ per_page: 50 })
      orders.value = res.data?.data || []
    } catch {
      orders.value = []
    }
  }
}

async function submitCreate() {
  if (!createModal.order_uuid) return
  createModal.loading = true
  try {
    await shippingApi.createShipment({
      order_uuid: createModal.order_uuid,
      courier_uuid: createModal.courier_uuid || undefined,
      method: createModal.method,
      tracking_number: createModal.tracking_number || undefined,
      weight: createModal.weight !== '' ? Number(createModal.weight) : undefined,
      notes: createModal.notes || undefined,
    })
    toast.success('Shipment created')
    createModal.show = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to create shipment')
  } finally {
    createModal.loading = false
  }
}

function openAssignModal(item) {
  assignModal.item = item
  assignModal.courier_uuid = item.courier_uuid || ''
  assignModal.tracking_number = item.tracking_number || ''
  assignModal.show = true
}

async function submitAssign() {
  if (!assignModal.item || !assignModal.courier_uuid) return
  assignModal.loading = true
  try {
    await shippingApi.assignCourier(assignModal.item.uuid, {
      courier_uuid: assignModal.courier_uuid,
      tracking_number: assignModal.tracking_number || undefined,
    })
    toast.success('Courier assigned')
    assignModal.show = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to assign courier')
  } finally {
    assignModal.loading = false
  }
}

function openStatusModal(item) {
  statusModal.item = item
  statusModal.status = item.status
  statusModal.location = ''
  statusModal.description = ''
  statusModal.show = true
}

async function submitStatus() {
  if (!statusModal.item) return
  statusModal.loading = true
  try {
    await shippingApi.updateShipment(statusModal.item.uuid, {
      status: statusModal.status,
      location: statusModal.location || undefined,
      description: statusModal.description || undefined,
    })
    toast.success('Shipment status updated')
    statusModal.show = false
    await refreshAll()
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to update status')
  } finally {
    statusModal.loading = false
  }
}

async function openDetailModal(item) {
  detailModal.data = item
  detailModal.show = true
  detailModal.loading = true
  try {
    const res = await shippingApi.shipmentShow(item.uuid)
    detailModal.data = res.data?.data || item
  } catch {
    // Keep row data
  } finally {
    detailModal.loading = false
  }
}

async function printAwb(item) {
  printBusy.value = `${item.uuid}:awb`
  try {
    await downloadDocument(
      () => shippingApi.awb(item.uuid),
      `AWB-${item.tracking_number || 'label'}.pdf`
    )
  } finally {
    printBusy.value = ''
  }
}

async function printPackingSlip(item) {
  printBusy.value = `${item.uuid}:slip`
  try {
    await downloadDocument(
      () => shippingApi.packingSlip(item.uuid),
      `PACKING-SLIP-${item.tracking_number || 'document'}.pdf`
    )
  } finally {
    printBusy.value = ''
  }
}

function exportCsv() {
  if (!shipments.value.length) return toast.info('No shipments to export')
  const cols = [
    { key: 'tracking', label: 'Tracking #' },
    { key: 'order', label: 'Order #' },
    { key: 'courier', label: 'Courier' },
    { key: 'recipient', label: 'Recipient' },
    { key: 'phone', label: 'Phone' },
    { key: 'status', label: 'Status' },
    { key: 'created_at', label: 'Created' },
  ]
  const rows = shipments.value.map(s => ({
    tracking: s.tracking_number || '',
    order: s.order?.order_number || '',
    courier: s.courier?.name || 'Unassigned',
    recipient: s.recipient_name || '',
    phone: s.recipient_phone || '',
    status: s.status || '',
    created_at: s.created_at || '',
  }))
  exportToCsv(rows, cols, 'vendor-shipments.csv')
}

onMounted(async () => {
  await Promise.all([loadSummary(), loadCouriers(), load(1)])
})
</script>

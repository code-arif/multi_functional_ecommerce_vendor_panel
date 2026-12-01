<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- KPI Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)' }">
          <BuildingStorefrontIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Warehouses</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ warehouses.length }}</p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)' }">
          <ArchiveBoxIcon class="w-5 h-5" :style="{ color: 'var(--success)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">On Hand</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ totalOnHand }}</p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)' }">
          <LockClosedIcon class="w-5 h-5" :style="{ color: 'var(--warning)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Reserved in Orders</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ totalReserved }}</p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)' }">
          <CheckCircleIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Sellable Available</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ totalAvailable }}</p>
        </div>
      </div>
    </div>

    <!-- Header Bar -->
    <div class="card p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-bold" :style="{ color: 'var(--text-primary)' }">Shop Fulfillment Warehouses</h2>
        <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
          Manage stock locations, dispatch priorities, and order cutoff times.
        </p>
      </div>
      <div class="flex items-center gap-2">
        <router-link to="/inventory" class="btn-secondary text-xs py-2 px-3">
          Stock Overview
        </router-link>
        <button @click="openCreateModal" class="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5">
          <PlusIcon class="w-4 h-4" />
          <span>Add Warehouse</span>
        </button>
      </div>
    </div>

    <!-- Warehouse List -->
    <div v-if="loading" class="card p-10 text-center text-sm" :style="{ color: 'var(--text-muted)' }">
      Loading warehouses...
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
      <div v-for="wh in warehouses" :key="wh.uuid"
        class="card p-5 flex flex-col justify-between gap-4 border"
        :style="{ borderColor: selectedWarehouse?.uuid === wh.uuid ? 'var(--color-primary)' : 'var(--border)' }">
        <div class="space-y-2">
          <div class="flex items-start justify-between gap-2">
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <h3 class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">{{ wh.name }}</h3>
                <span class="text-[11px] font-mono px-1.5 py-0.5 rounded"
                  :style="{ backgroundColor: 'var(--border-light)', color: 'var(--text-secondary)' }">
                  {{ wh.code || 'WH' }}
                </span>
              </div>
              <p class="text-xs mt-0.5" :style="{ color: 'var(--text-muted)' }">
                Priority #{{ wh.priority || 1 }}
                <span v-if="wh.cutoff_time"> • Cutoff {{ wh.cutoff_time }}</span>
              </p>
            </div>

            <div class="flex items-center gap-1.5">
              <span v-if="wh.is_default"
                class="text-[10px] font-bold px-2 py-0.5 rounded-full text-white"
                :style="{ backgroundColor: 'var(--color-primary)' }">
                Default
              </span>
              <StatusBadge :value="wh.is_active ? 'active' : 'inactive'" />
            </div>
          </div>

          <p class="text-xs leading-relaxed" :style="{ color: 'var(--text-secondary)' }">
            {{ wh.full_address || 'No street address configured' }}
          </p>
          <p v-if="wh.contact_name || wh.contact_phone" class="text-xs" :style="{ color: 'var(--text-muted)' }">
            {{ [wh.contact_name, wh.contact_phone].filter(Boolean).join(' • ') }}
          </p>

          <div class="grid grid-cols-3 gap-2 pt-2 border-t text-center" :style="{ borderColor: 'var(--border-light)' }">
            <div>
              <p class="text-[10px] uppercase" :style="{ color: 'var(--text-muted)' }">On Hand</p>
              <p class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">{{ wh.total_on_hand || 0 }}</p>
            </div>
            <div>
              <p class="text-[10px] uppercase" :style="{ color: 'var(--text-muted)' }">Reserved</p>
              <p class="font-bold text-sm" :style="{ color: 'var(--warning)' }">{{ wh.total_reserved || 0 }}</p>
            </div>
            <div>
              <p class="text-[10px] uppercase" :style="{ color: 'var(--text-muted)' }">Available</p>
              <p class="font-bold text-sm" :style="{ color: 'var(--success)' }">{{ wh.total_available || 0 }}</p>
            </div>
          </div>
        </div>

        <div class="flex items-center justify-between gap-2 pt-2 border-t" :style="{ borderColor: 'var(--border-light)' }">
          <button @click="selectWarehouse(wh)" class="btn-secondary text-xs py-1.5 px-3">
            Inspect SKUs ({{ wh.skus_count || 0 }})
          </button>
          <div class="flex items-center gap-1">
            <Tooltip text="Edit Warehouse">
              <button @click="openEditModal(wh)" class="p-1.5 rounded-lg border" :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }">
                <PencilSquareIcon class="w-4 h-4" />
              </button>
            </Tooltip>
            <Tooltip v-if="!wh.is_default" text="Delete Warehouse">
              <button @click="requestDelete(wh)" class="p-1.5 rounded-lg border" :style="{ borderColor: 'var(--border)', color: 'var(--danger)' }">
                <TrashIcon class="w-4 h-4" />
              </button>
            </Tooltip>
          </div>
        </div>
      </div>
    </div>

    <!-- Selected Warehouse Stock Table -->
    <div v-if="selectedWarehouse" class="card overflow-hidden">
      <div class="px-5 py-4 border-b flex flex-wrap items-center justify-between gap-3" :style="{ borderColor: 'var(--border)' }">
        <div>
          <h3 class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">
            SKU Inventory in "{{ selectedWarehouse.name }}"
          </h3>
          <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
            Real-time on-hand, reserved, and bin locations inside this warehouse.
          </p>
        </div>
        <button @click="selectedWarehouse = null" class="text-xs font-semibold" :style="{ color: 'var(--text-muted)' }">
          Close
        </button>
      </div>

      <DataTable
        :items="warehouseStocks"
        :columns="stockColumns"
        :loading="loadingStocks"
        :pagination="stockPagination"
        searchable
        search-placeholder="Search SKU, product, bin..."
        empty-text="No SKU stock rows initialized in this warehouse yet"
        @search="q => { stockSearch = q; loadWarehouseStocks(1) }"
        @page="loadWarehouseStocks"
      >
        <template #default="{ item }">
          <td class="table-cell">
            <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
              {{ item.product?.name || 'Product' }}
            </p>
            <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
              {{ item.variant?.name ? `${item.variant.name} • ` : '' }}SKU: {{ item.variant?.sku || item.product?.sku || '—' }}
            </p>
          </td>
          <td class="table-cell text-xs font-mono" :style="{ color: 'var(--text-secondary)' }">
            {{ item.bin_location || '—' }}
          </td>
          <td class="table-cell font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
            {{ item.on_hand_quantity }}
          </td>
          <td class="table-cell font-semibold text-sm" :style="{ color: 'var(--warning)' }">
            {{ item.reserved_quantity }}
          </td>
          <td class="table-cell font-bold text-sm" :style="{ color: 'var(--success)' }">
            {{ item.available_quantity }}
          </td>
        </template>
      </DataTable>
    </div>

    <!-- Create / Edit Modal -->
    <transition name="fade">
      <div v-if="showFormModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
        :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="showFormModal = false">
        <form @submit.prevent="submitForm" class="w-full max-w-lg rounded-xl shadow-lg border p-6 space-y-4"
          :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
          <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">
            {{ editingUuid ? 'Edit Warehouse' : 'Add Warehouse' }}
          </h3>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="label">Warehouse Name *</label>
              <input v-model="form.name" class="input" required placeholder="e.g. Dhaka Central Store" />
            </div>
            <div>
              <label class="label">Code</label>
              <input v-model="form.code" class="input" placeholder="e.g. WH-DHK-01" />
            </div>
            <div>
              <label class="label">Dispatch Priority</label>
              <input v-model.number="form.priority" type="number" min="1" max="999" class="input" />
            </div>
            <div>
              <label class="label">Same-Day Cutoff Time</label>
              <input v-model="form.cutoff_time" class="input" placeholder="16:00" />
            </div>
            <div class="sm:col-span-2">
              <label class="label">Street Address</label>
              <input v-model="form.address_line_1" class="input" placeholder="Plot / House / Road" />
            </div>
            <div>
              <label class="label">City</label>
              <input v-model="form.city" class="input" placeholder="Dhaka" />
            </div>
            <div>
              <label class="label">Country</label>
              <input v-model="form.country" class="input" placeholder="Bangladesh" />
            </div>
            <div>
              <label class="label">Contact Name</label>
              <input v-model="form.contact_name" class="input" placeholder="Manager name" />
            </div>
            <div>
              <label class="label">Contact Phone</label>
              <input v-model="form.contact_phone" class="input" placeholder="+880..." />
            </div>
          </div>

          <div class="flex items-center gap-5 pt-1">
            <label class="inline-flex items-center gap-2 text-xs font-medium cursor-pointer" :style="{ color: 'var(--text-primary)' }">
              <input type="checkbox" v-model="form.is_default" class="w-4 h-4 rounded" style="accent-color: var(--color-primary)" />
              <span>Default Fulfillment Warehouse</span>
            </label>
            <label class="inline-flex items-center gap-2 text-xs font-medium cursor-pointer" :style="{ color: 'var(--text-primary)' }">
              <input type="checkbox" v-model="form.is_active" class="w-4 h-4 rounded" style="accent-color: var(--color-primary)" />
              <span>Active</span>
            </label>
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showFormModal = false" class="btn-secondary text-xs py-2 px-4">Cancel</button>
            <button type="submit" :disabled="saving" class="btn-primary text-xs py-2 px-4">
              {{ saving ? 'Saving...' : 'Save Warehouse' }}
            </button>
          </div>
        </form>
      </div>
    </transition>

    <ConfirmModal
      :show="deleteConfirm.show"
      type="danger"
      :title="`Delete Warehouse '${deleteConfirm.item?.name || ''}'?`"
      message="Are you sure you want to remove this warehouse? Warehouses holding reserved order stock cannot be deleted."
      confirm-text="Yes, Delete"
      :loading="deleteConfirm.loading"
      @confirm="confirmDelete"
      @cancel="deleteConfirm.show = false"
    />
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import ConfirmModal from '@ecom/ui/components/ConfirmModal.vue'
import { warehouseApi } from '@/api'
import {
  ArchiveBoxIcon,
  BuildingStorefrontIcon,
  CheckCircleIcon,
  LockClosedIcon,
  PencilSquareIcon,
  PlusIcon,
  TrashIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()
const loading = ref(true)
const saving = ref(false)
const warehouses = ref([])
const selectedWarehouse = ref(null)
const warehouseStocks = ref([])
const stockPagination = ref(null)
const loadingStocks = ref(false)
const stockSearch = ref('')

const showFormModal = ref(false)
const editingUuid = ref(null)
const form = reactive({
  name: '',
  code: '',
  priority: 1,
  cutoff_time: '',
  address_line_1: '',
  city: '',
  country: 'Bangladesh',
  contact_name: '',
  contact_phone: '',
  is_default: false,
  is_active: true,
})

const deleteConfirm = reactive({
  show: false,
  loading: false,
  item: null,
})

const breadcrumbItems = computed(() => [
  { label: 'Inventory', icon: ArchiveBoxIcon, to: '/inventory' },
  { label: 'Warehouses', icon: BuildingStorefrontIcon },
])

const stockColumns = [
  { key: 'product', label: 'Product / SKU', class: 'min-w-[220px]' },
  { key: 'bin', label: 'Bin', class: 'min-w-[100px]' },
  { key: 'on_hand', label: 'On Hand', class: 'min-w-[90px]' },
  { key: 'reserved', label: 'Reserved', class: 'min-w-[90px]' },
  { key: 'available', label: 'Available', class: 'min-w-[90px]' },
]

const totalOnHand = computed(() => warehouses.value.reduce((s, w) => s + Number(w.total_on_hand || 0), 0))
const totalReserved = computed(() => warehouses.value.reduce((s, w) => s + Number(w.total_reserved || 0), 0))
const totalAvailable = computed(() => warehouses.value.reduce((s, w) => s + Number(w.total_available || 0), 0))

async function loadWarehouses() {
  loading.value = true
  try {
    const res = await warehouseApi.list()
    warehouses.value = res.data?.data || []
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to load warehouses.')
  } finally {
    loading.value = false
  }
}

function openCreateModal() {
  editingUuid.value = null
  Object.assign(form, {
    name: '', code: '', priority: 1, cutoff_time: '', address_line_1: '',
    city: '', country: 'Bangladesh', contact_name: '', contact_phone: '',
    is_default: warehouses.value.length === 0, is_active: true,
  })
  showFormModal.value = true
}

function openEditModal(wh) {
  editingUuid.value = wh.uuid
  Object.assign(form, {
    name: wh.name || '',
    code: wh.code || '',
    priority: wh.priority || 1,
    cutoff_time: wh.cutoff_time || '',
    address_line_1: wh.address_line_1 || '',
    city: wh.city || '',
    country: wh.country || 'Bangladesh',
    contact_name: wh.contact_name || '',
    contact_phone: wh.contact_phone || '',
    is_default: Boolean(wh.is_default),
    is_active: Boolean(wh.is_active),
  })
  showFormModal.value = true
}

async function submitForm() {
  saving.value = true
  try {
    if (editingUuid.value) {
      await warehouseApi.update(editingUuid.value, { ...form })
      toast.success('Warehouse updated.')
    } else {
      await warehouseApi.store({ ...form })
      toast.success('Warehouse created.')
    }
    showFormModal.value = false
    await loadWarehouses()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to save warehouse.')
  } finally {
    saving.value = false
  }
}

function requestDelete(wh) {
  deleteConfirm.item = wh
  deleteConfirm.show = true
}

async function confirmDelete() {
  if (!deleteConfirm.item) return
  deleteConfirm.loading = true
  try {
    await warehouseApi.destroy(deleteConfirm.item.uuid)
    toast.success('Warehouse deleted.')
    if (selectedWarehouse.value?.uuid === deleteConfirm.item.uuid) {
      selectedWarehouse.value = null
    }
    deleteConfirm.show = false
    await loadWarehouses()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to delete warehouse.')
  } finally {
    deleteConfirm.loading = false
  }
}

async function selectWarehouse(wh) {
  selectedWarehouse.value = wh
  await loadWarehouseStocks(1)
}

async function loadWarehouseStocks(page = 1) {
  if (!selectedWarehouse.value) return
  loadingStocks.value = true
  try {
    const res = await warehouseApi.stocks(selectedWarehouse.value.uuid, {
      page,
      search: stockSearch.value || undefined,
      per_page: 15,
    })
    warehouseStocks.value = res.data?.data || []
    stockPagination.value = res.data?.meta || res.data?.pagination || null
  } finally {
    loadingStocks.value = false
  }
}

onMounted(loadWarehouses)
</script>

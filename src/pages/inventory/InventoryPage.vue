<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Summary Cards -->
    <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 15%, transparent)' }">
          <ArchiveBoxIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Total SKUs</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ summary.product_count || 0 }}</p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--success) 15%, transparent)' }">
          <CheckCircleIcon class="w-5 h-5" :style="{ color: 'var(--success)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Sellable Available</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ summary.total_available || 0 }}</p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 15%, transparent)' }">
          <ExclamationTriangleIcon class="w-5 h-5" :style="{ color: 'var(--warning)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Reserved / Low Stock</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">
            {{ summary.total_reserved || 0 }} <span class="text-xs font-normal">/ {{ summary.low_stock_count || 0 }} low</span>
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div class="w-10 h-10 rounded-lg flex items-center justify-center"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--danger) 15%, transparent)' }">
          <XCircleIcon class="w-5 h-5" :style="{ color: 'var(--danger)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">Out of Stock</p>
          <p class="text-lg font-black" :style="{ color: 'var(--text-primary)' }">{{ summary.out_of_stock_count || 0 }}</p>
        </div>
      </div>
    </div>

    <!-- Stock Adjust Modal -->
    <transition name="fade">
      <div v-if="showAdjustModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
        :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="showAdjustModal = false">
        <div class="w-full max-w-md rounded-xl shadow-lg border p-6"
          :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
          <h3 class="font-bold text-lg mb-1" :style="{ color: 'var(--text-primary)' }">Adjust Warehouse Stock</h3>
          <p class="text-sm mb-4" :style="{ color: 'var(--text-muted)' }">
            {{ adjustProduct?.name }}
          </p>
          <div class="space-y-4">
            <div>
              <label class="label">Target Warehouse</label>
              <SelectBox v-model="adjustWarehouseUuid" :options="warehouseSelectOptions" placeholder="Select warehouse" full-width />
            </div>
            <div v-if="adjustProduct?.variants?.length > 0">
              <label class="label">Variant</label>
              <SelectBox v-model="adjustVariantUuid" :options="variantOptions" placeholder="Select variant" full-width />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="label">Delta Qty (+/-)</label>
                <input v-model.number="adjustQuantity" type="number" class="input" placeholder="e.g. +10 or -5" />
              </div>
              <div>
                <label class="label">Bin Location</label>
                <input v-model="adjustBin" class="input" placeholder="e.g. A-04-02" />
              </div>
            </div>
            <div>
              <label class="label">Reason / Notes</label>
              <textarea v-model="adjustNote" rows="2" class="input" placeholder="e.g. Supplier restock"></textarea>
            </div>
          </div>
          <div class="flex justify-end gap-3 mt-6">
            <button @click="showAdjustModal = false" class="btn-secondary text-sm py-2 px-4">Cancel</button>
            <button @click="confirmAdjust" :disabled="!adjustQuantity || submittingAdjust" class="btn-primary">
              {{ submittingAdjust ? 'Saving...' : 'Confirm Adjustment' }}
            </button>
          </div>
        </div>
      </div>
    </transition>

    <!-- Transfer Stock Modal -->
    <transition name="fade">
      <div v-if="showTransferModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
        :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="showTransferModal = false">
        <form @submit.prevent="submitTransfer" class="w-full max-w-md rounded-xl shadow-lg border p-6 space-y-4"
          :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
          <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">Inter-Warehouse Stock Transfer</h3>
          <p class="text-xs" :style="{ color: 'var(--text-muted)' }">{{ transferProduct?.name }}</p>

          <div>
            <label class="label">From Warehouse</label>
            <SelectBox v-model="transferForm.from_warehouse_uuid" :options="warehouseSelectOptions" full-width />
          </div>
          <div>
            <label class="label">To Warehouse</label>
            <SelectBox v-model="transferForm.to_warehouse_uuid" :options="warehouseSelectOptions" full-width />
          </div>
          <div v-if="transferProduct?.variants?.length > 0">
            <label class="label">Variant</label>
            <SelectBox v-model="transferForm.variant_uuid" :options="transferVariantOptions" full-width />
          </div>
          <div>
            <label class="label">Transfer Quantity</label>
            <input v-model.number="transferForm.quantity" type="number" min="1" class="input" required />
          </div>
          <div>
            <label class="label">Notes</label>
            <input v-model="transferForm.notes" class="input" placeholder="Reason for transfer" />
          </div>

          <div class="flex justify-end gap-2 pt-2">
            <button type="button" @click="showTransferModal = false" class="btn-secondary text-xs py-2 px-4">Cancel</button>
            <button type="submit" :disabled="submittingTransfer" class="btn-primary text-xs py-2 px-4">
              {{ submittingTransfer ? 'Dispatching...' : 'Create & Dispatch Transfer' }}
            </button>
          </div>
        </form>
      </div>
    </transition>

    <!-- Data Table -->
    <div class="w-full overflow-x-auto mb-6">
      <DataTable
        :items="items"
        :columns="columns"
        :loading="loading"
        searchable
        :pagination="pagination"
        search-placeholder="Search products or SKU..."
        empty-text="No inventory items found"
        @search="q => { search = q; load(1) }"
        @page="load"
      >
        <template #actions>
          <button @click="load()" class="px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border"
            :style="{ borderColor: 'var(--border)', color: 'var(--text-secondary)' }" title="Refresh">
            <ArrowPathIcon class="w-4 h-4" />
          </button>
          <router-link to="/warehouses" class="btn-secondary text-xs py-1.5 px-3">Warehouses ({{ warehouses.length }})</router-link>
          <router-link to="/inventory/logs" class="btn-secondary text-xs py-1.5 px-3">Stock History</router-link>
        </template>

        <template #filters>
          <SelectBox v-model="warehouseFilter" :options="warehouseFilterOptions" placeholder="All Warehouses" size="md" @change="load(1)" />
          <SelectBox v-model="stockStatusFilter" :options="stockStatusOptions" placeholder="All Stock" size="md" @change="load(1)" />
        </template>

        <template #default="{ item }">
          <td class="table-cell">
            <div class="flex items-center gap-3">
              <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0" :style="{ background: 'var(--border-light)' }">
                <img v-if="item.thumbnail_url" :src="item.thumbnail_url" class="w-full h-full object-cover" />
                <div v-else class="w-full h-full flex items-center justify-center">
                  <ArchiveBoxIcon class="w-4 h-4" :style="{ color: 'var(--text-muted)' }" />
                </div>
              </div>
              <div>
                <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">{{ item.name }}</p>
                <p class="text-xs" :style="{ color: 'var(--text-muted)' }">{{ item.sku || 'No SKU' }}</p>
              </div>
            </div>
          </td>

          <td class="table-cell">
            <div class="flex flex-wrap gap-1">
              <span v-for="ws in (item.warehouse_stocks || [])" :key="ws.uuid"
                class="text-[11px] px-2 py-0.5 rounded border whitespace-nowrap"
                :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--border-light)', color: 'var(--text-secondary)' }">
                {{ ws.warehouse_code || ws.warehouse_name }}: <strong>{{ ws.available_quantity }}</strong>
                <span v-if="ws.reserved_quantity > 0" :style="{ color: 'var(--warning)' }">({{ ws.reserved_quantity }} res.)</span>
              </span>
              <span v-if="!(item.warehouse_stocks && item.warehouse_stocks.length)" class="text-xs" :style="{ color: 'var(--text-muted)' }">
                Default Warehouse
              </span>
            </div>
          </td>

          <td class="table-cell">
            <div class="text-xs space-y-0.5">
              <div>On Hand: <strong>{{ item.on_hand_quantity ?? item.stock_quantity ?? 0 }}</strong></div>
              <div v-if="(item.reserved_quantity || 0) > 0" :style="{ color: 'var(--warning)' }">
                Reserved: <strong>{{ item.reserved_quantity }}</strong>
              </div>
              <div :style="{ color: 'var(--success)' }">
                Sellable: <strong>{{ item.available_quantity ?? item.stock_quantity ?? 0 }}</strong>
              </div>
            </div>
          </td>

          <td class="table-cell">
            <StatusBadge :value="stockStatusLabel(item)" />
          </td>

          <td class="table-cell text-right">
            <div class="flex items-center justify-end gap-1">
              <Tooltip text="Adjust Stock">
                <button @click="openAdjust(item)" class="p-1.5 rounded-lg border"
                  :style="{ borderColor: 'var(--border)', color: 'var(--text-muted)' }">
                  <AdjustmentsHorizontalIcon class="w-4 h-4" />
                </button>
              </Tooltip>
              <Tooltip v-if="warehouses.length > 1" text="Transfer Between Warehouses">
                <button @click="openTransfer(item)" class="p-1.5 rounded-lg border"
                  :style="{ borderColor: 'var(--border)', color: 'var(--color-primary)' }">
                  <ArrowsRightLeftIcon class="w-4 h-4" />
                </button>
              </Tooltip>
            </div>
          </td>
        </template>
      </DataTable>
    </div>

    <!-- Active Stock Transfers -->
    <div v-if="transfers.length > 0" class="card overflow-hidden">
      <div class="px-5 py-4 border-b flex items-center justify-between" :style="{ borderColor: 'var(--border)' }">
        <h3 class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">Recent Inter-Warehouse Transfers</h3>
      </div>
      <div class="divide-y" :style="{ borderColor: 'var(--border-light)' }">
        <div v-for="tr in transfers" :key="tr.uuid" class="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div>
            <span class="font-mono font-bold" :style="{ color: 'var(--text-primary)' }">{{ tr.transfer_number }}</span>
            <span class="ml-2" :style="{ color: 'var(--text-secondary)' }">
              {{ tr.from_warehouse?.name }} → {{ tr.to_warehouse?.name }}
            </span>
          </div>
          <div class="flex items-center gap-2">
            <StatusBadge :value="tr.status" />
            <button v-if="tr.status === 'in_transit'" @click="receiveTransfer(tr)" class="btn-primary text-xs py-1 px-2.5">
              Mark Received
            </button>
            <button v-if="tr.status === 'in_transit' || tr.status === 'draft'" @click="cancelTransfer(tr)" class="btn-secondary text-xs py-1 px-2.5">
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import Tooltip from '@ecom/ui/components/Tooltip.vue'
import { inventoryApi, warehouseApi } from '@/api'
import {
  ArrowPathIcon,
  ArchiveBoxIcon,
  ArrowsRightLeftIcon,
  CheckCircleIcon,
  ExclamationTriangleIcon,
  XCircleIcon,
  AdjustmentsHorizontalIcon,
} from '@heroicons/vue/24/outline'

const toast = useToast()

const items = ref([])
const warehouses = ref([])
const transfers = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const stockStatusFilter = ref('')
const warehouseFilter = ref('')

const summary = reactive({
  product_count: 0,
  in_stock_count: 0,
  low_stock_count: 0,
  out_of_stock_count: 0,
  total_reserved: 0,
  total_available: 0,
})

const breadcrumbItems = computed(() => [{ label: 'Inventory', icon: ArchiveBoxIcon }])

const stockStatusOptions = [
  { value: '', label: 'All Stock' },
  { value: 'in_stock', label: 'In Stock' },
  { value: 'low_stock', label: 'Low Stock' },
  { value: 'out_of_stock', label: 'Out of Stock' },
]

const warehouseFilterOptions = computed(() => [
  { value: '', label: 'All Warehouses' },
  ...warehouses.value.map(w => ({ value: w.uuid, label: `${w.name} (${w.code || 'WH'})` })),
])

const warehouseSelectOptions = computed(() =>
  warehouses.value.map(w => ({ value: w.uuid, label: `${w.name}${w.is_default ? ' (Default)' : ''}` }))
)

const columns = [
  { key: 'product', label: 'Product / SKU', class: 'min-w-[200px]' },
  { key: 'warehouses', label: 'Warehouse Allocation', class: 'min-w-[220px]' },
  { key: 'stock', label: 'On Hand / Reserved / Available', class: 'min-w-[160px]' },
  { key: 'status', label: 'Status', class: 'min-w-[110px]' },
  { key: 'actions', label: 'Action', class: 'w-24 text-right' },
]

function stockStatusLabel(item) {
  const qty = Number(item.available_quantity ?? item.stock_quantity ?? 0)
  if (qty <= 0) return 'Out of Stock'
  if (qty <= Number(item.low_stock_threshold ?? 5)) return 'Low Stock'
  return 'In Stock'
}

/* ─── Adjust Modal ─── */
const showAdjustModal = ref(false)
const submittingAdjust = ref(false)
const adjustProduct = ref(null)
const adjustWarehouseUuid = ref('')
const adjustVariantUuid = ref('')
const adjustQuantity = ref(0)
const adjustBin = ref('')
const adjustNote = ref('')

const variantOptions = computed(() =>
  (adjustProduct.value?.variants || []).map(v => ({ value: v.uuid, label: `${v.name} (${v.stock_quantity})` }))
)

function openAdjust(item) {
  adjustProduct.value = item
  adjustWarehouseUuid.value = warehouseFilter.value || warehouses.value.find(w => w.is_default)?.uuid || warehouses.value[0]?.uuid || ''
  adjustVariantUuid.value = item.variants?.[0]?.uuid || ''
  adjustQuantity.value = 0
  adjustBin.value = ''
  adjustNote.value = ''
  showAdjustModal.value = true
}

async function confirmAdjust() {
  if (!adjustQuantity.value || !adjustProduct.value) return
  submittingAdjust.value = true
  try {
    await inventoryApi.adjust({
      warehouse_uuid: adjustWarehouseUuid.value || undefined,
      product_uuid: adjustProduct.value.uuid,
      variant_uuid: adjustVariantUuid.value || undefined,
      quantity: adjustQuantity.value,
      bin_location: adjustBin.value || undefined,
      notes: adjustNote.value || undefined,
    })
    toast.success('Warehouse stock adjusted successfully.')
    showAdjustModal.value = false
    await Promise.all([load(pagination.value?.current_page || 1), loadSummary(), loadWarehouses()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to adjust stock.')
  } finally {
    submittingAdjust.value = false
  }
}

/* ─── Transfer Modal ─── */
const showTransferModal = ref(false)
const submittingTransfer = ref(false)
const transferProduct = ref(null)
const transferForm = reactive({
  from_warehouse_uuid: '',
  to_warehouse_uuid: '',
  variant_uuid: '',
  quantity: 1,
  notes: '',
})

const transferVariantOptions = computed(() =>
  (transferProduct.value?.variants || []).map(v => ({ value: v.uuid, label: `${v.name} (${v.stock_quantity})` }))
)

function openTransfer(item) {
  transferProduct.value = item
  const def = warehouses.value.find(w => w.is_default) || warehouses.value[0]
  const alt = warehouses.value.find(w => w.uuid !== def?.uuid) || warehouses.value[1]
  transferForm.from_warehouse_uuid = def?.uuid || ''
  transferForm.to_warehouse_uuid = alt?.uuid || ''
  transferForm.variant_uuid = item.variants?.[0]?.uuid || ''
  transferForm.quantity = 1
  transferForm.notes = ''
  showTransferModal.value = true
}

async function submitTransfer() {
  submittingTransfer.value = true
  try {
    await inventoryApi.createTransfer({
      from_warehouse_uuid: transferForm.from_warehouse_uuid,
      to_warehouse_uuid: transferForm.to_warehouse_uuid,
      dispatch_immediately: true,
      notes: transferForm.notes || undefined,
      items: [
        {
          product_uuid: transferProduct.value.uuid,
          variant_uuid: transferForm.variant_uuid || undefined,
          quantity: transferForm.quantity,
        },
      ],
    })
    toast.success('Stock transfer dispatched.')
    showTransferModal.value = false
    await Promise.all([load(pagination.value?.current_page || 1), loadTransfers(), loadWarehouses()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Transfer failed.')
  } finally {
    submittingTransfer.value = false
  }
}

async function receiveTransfer(tr) {
  try {
    await inventoryApi.receiveTransfer(tr.uuid)
    toast.success('Transfer marked received.')
    await Promise.all([load(), loadTransfers(), loadSummary()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to receive transfer.')
  }
}

async function cancelTransfer(tr) {
  try {
    await inventoryApi.cancelTransfer(tr.uuid)
    toast.info('Transfer cancelled.')
    await Promise.all([load(), loadTransfers(), loadSummary()])
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to cancel transfer.')
  }
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await inventoryApi.list({
      page,
      search: search.value || undefined,
      stock_status: stockStatusFilter.value || undefined,
      warehouse_uuid: warehouseFilter.value || undefined,
      per_page: 20,
    })
    items.value = res.data.data || []
    pagination.value = res.data.meta || res.data.pagination
  } finally {
    loading.value = false
  }
}

async function loadSummary() {
  try {
    const res = await inventoryApi.summary()
    const data = res.data.data || res.data
    Object.assign(summary, {
      product_count: data.product_count || data.total_products || 0,
      in_stock_count: data.in_stock_count || 0,
      low_stock_count: data.low_stock_count || 0,
      out_of_stock_count: data.out_of_stock_count || 0,
      total_reserved: data.total_reserved || 0,
      total_available: data.total_available || 0,
    })
  } catch {}
}

async function loadWarehouses() {
  try {
    const res = await warehouseApi.list()
    warehouses.value = res.data?.data || []
  } catch {}
}

async function loadTransfers() {
  try {
    const res = await inventoryApi.transfers({ per_page: 5 })
    transfers.value = res.data?.data || []
  } catch {}
}

onMounted(() => {
  load()
  loadSummary()
  loadWarehouses()
  loadTransfers()
})
</script>

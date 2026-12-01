<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <DataTable
      :items="returns"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search RMA #..."
      empty-icon="↩️"
      empty-text="No return requests found"
      @search="q => { search = q; load(1) }"
      @page="load"
    >
      <template #filters>
        <SelectBox
          v-model="statusFilter"
          :options="statusOptions"
          placeholder="All Statuses"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #default="{ item }">
        <td class="table-cell align-top">
          <p class="font-mono text-xs font-bold" :style="{ color: 'var(--text-primary)' }">
            {{ item.rma_number }}
          </p>
          <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
            Order #{{ item.order?.order_number || '—' }}
          </p>
          <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
            {{ formatDate(item.created_at) }}
          </p>
        </td>

        <td class="table-cell align-top">
          <p class="text-xs font-semibold" :style="{ color: 'var(--text-primary)' }">
            {{ item.customer?.name || 'Customer' }}
          </p>
          <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
            {{ (item.items || []).length }} item(s) • {{ item.reason_code }}
          </p>
          <p v-if="item.return_tracking_number" class="text-[11px] font-mono" :style="{ color: 'var(--color-primary)' }">
            Reverse AWB: {{ item.return_tracking_number }}
          </p>
        </td>

        <td class="table-cell align-top text-xs font-bold" :style="{ color: 'var(--text-primary)' }">
          ৳{{ Number(item.refund_amount || 0).toLocaleString() }}
          <p class="text-[10px] font-normal capitalize" :style="{ color: 'var(--text-muted)' }">
            {{ String(item.resolution_type || 'refund').replace(/_/g, ' ') }}
          </p>
        </td>

        <td class="table-cell align-top">
          <StatusBadge :value="mapBadge(item.status)" :label="formatStatus(item.status)" />
        </td>

        <td class="table-cell align-top text-right">
          <div class="inline-flex items-center gap-1.5">
            <button
              v-if="['requested', 'disputed'].includes(item.status)"
              @click="openReviewModal(item)"
              class="btn-primary text-xs py-1.5 px-2.5"
            >
              Review
            </button>
            <button
              v-if="['vendor_approved', 'pickup_scheduled', 'in_transit', 'received_at_warehouse'].includes(item.status)"
              @click="openQcModal(item)"
              class="btn-secondary text-xs py-1.5 px-2.5"
            >
              Warehouse QC
            </button>
          </div>
        </td>
      </template>
    </DataTable>

    <!-- Review Modal -->
    <div v-if="reviewTarget" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="reviewTarget = null">
      <form @submit.prevent="submitReview" class="w-full max-w-md rounded-xl border p-6 space-y-4"
        :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
        <div>
          <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">
            Review RMA #{{ reviewTarget.rma_number }}
          </h3>
          <p class="text-xs mt-0.5" :style="{ color: 'var(--text-muted)' }">
            Order #{{ reviewTarget.order?.order_number }} • {{ reviewTarget.reason_code }}
          </p>
        </div>

        <div>
          <label class="label">Decision</label>
          <SelectBox v-model="reviewForm.action" :options="reviewActionOptions" full-width />
        </div>

        <template v-if="reviewForm.action === 'approve'">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="label">Receiving Warehouse</label>
              <SelectBox v-model="reviewForm.warehouse_uuid" :options="warehouseOptions" searchable full-width />
            </div>
            <div>
              <label class="label">Reverse Pickup Courier</label>
              <SelectBox v-model="reviewForm.courier_uuid" :options="courierOptions" searchable full-width />
            </div>
          </div>
        </template>

        <div>
          <label class="label">Vendor Note</label>
          <textarea v-model="reviewForm.note" rows="2" class="input" placeholder="Instructions or reason..." />
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="reviewTarget = null" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="submitting" class="btn-primary text-xs py-2 px-4">
            {{ submitting ? 'Saving...' : 'Submit Decision' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Warehouse QC Modal -->
    <div v-if="qcTarget" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="qcTarget = null">
      <form @submit.prevent="submitQc" class="w-full max-w-lg rounded-xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto"
        :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
        <div>
          <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">
            Warehouse QC Inspection — #{{ qcTarget.rma_number }}
          </h3>
          <p class="text-xs mt-0.5" :style="{ color: 'var(--text-muted)' }">
            Inspect returned items before restocking warehouse stock &amp; issuing refund.
          </p>
        </div>

        <div>
          <label class="label">Receiving Warehouse</label>
          <SelectBox v-model="qcForm.warehouse_uuid" :options="warehouseOptions" searchable full-width />
        </div>

        <div class="space-y-2.5">
          <label class="label">Returned Items</label>
          <div v-for="(it, idx) in qcForm.items" :key="it.return_item_uuid"
            class="p-3 rounded-lg border space-y-2 text-xs"
            :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--border-light)' }">
            <div class="flex items-center justify-between font-semibold" :style="{ color: 'var(--text-primary)' }">
              <span>{{ it.product_name }}</span>
              <span>Returned Qty: {{ it.max_qty }}</span>
            </div>
            <div class="grid grid-cols-2 gap-2.5">
              <div>
                <label class="label">QC Outcome</label>
                <SelectBox v-model="qcForm.items[idx].qc_outcome" :options="qcOutcomeOptions" full-width />
              </div>
              <div v-if="qcForm.items[idx].qc_outcome === 'restockable'">
                <label class="label">Restock Qty</label>
                <input
                  v-model.number="qcForm.items[idx].restocked_quantity"
                  type="number"
                  min="0"
                  :max="it.max_qty"
                  class="input"
                />
              </div>
            </div>
          </div>
        </div>

        <div>
          <label class="label">QC Notes</label>
          <textarea v-model="qcForm.qc_notes" rows="2" class="input" placeholder="Seal intact / slight box dent..." />
        </div>

        <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" :style="{ color: 'var(--text-primary)' }">
          <input type="checkbox" v-model="qcForm.auto_refund" class="w-4 h-4 rounded" style="accent-color: var(--color-primary)" />
          <span>Automatically issue refund &amp; adjust commission when QC passes</span>
        </label>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="qcTarget = null" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="submitting" class="btn-primary text-xs py-2 px-4">
            {{ submitting ? 'Submitting...' : 'Complete QC Inspection' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import { returnApi, warehouseApi, shippingApi } from '@/api'
import { ClipboardDocumentListIcon, ArrowUturnLeftIcon } from '@heroicons/vue/24/outline'

const toast = useToast()
const returns = ref([])
const warehouses = ref([])
const couriers = ref([])
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('')
const submitting = ref(false)

const reviewTarget = ref(null)
const reviewForm = reactive({
  action: 'approve',
  warehouse_uuid: '',
  courier_uuid: '',
  note: '',
})

const qcTarget = ref(null)
const qcForm = reactive({
  warehouse_uuid: '',
  qc_notes: '',
  auto_refund: true,
  items: [],
})

const breadcrumbItems = [
  { label: 'Orders', to: '/orders', icon: ClipboardDocumentListIcon },
  { label: 'Returns & RMA', icon: ArrowUturnLeftIcon },
]

const columns = [
  { key: 'rma', label: 'RMA & Order' },
  { key: 'details', label: 'Customer & Reason' },
  { key: 'refund', label: 'Refund Amount' },
  { key: 'status', label: 'Status' },
  { key: 'actions', label: 'Actions', class: 'text-right' },
]

const statusOptions = [
  { value: '', label: 'All Statuses' },
  { value: 'requested', label: 'Requested' },
  { value: 'vendor_approved', label: 'Approved' },
  { value: 'pickup_scheduled', label: 'Pickup Scheduled' },
  { value: 'received_at_warehouse', label: 'At Warehouse' },
  { value: 'qc_passed', label: 'QC Passed' },
  { value: 'qc_failed', label: 'QC Failed' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'disputed', label: 'Disputed' },
  { value: 'rejected', label: 'Rejected' },
]

const reviewActionOptions = [
  { value: 'approve', label: 'Approve Return' },
  { value: 'reject', label: 'Reject Return' },
]

const qcOutcomeOptions = [
  { value: 'restockable', label: 'Restockable (Add to Warehouse Stock)' },
  { value: 'damaged', label: 'Damaged (Write Off - Do Not Restock)' },
  { value: 'missing', label: 'Missing / Short' },
]

const warehouseOptions = computed(() => [
  { value: '', label: 'Order / Default Warehouse' },
  ...warehouses.value.map(w => ({ value: w.uuid, label: `${w.name} (${w.code})` })),
])

const courierOptions = computed(() => [
  { value: '', label: 'No Reverse Courier Now' },
  ...couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name })),
])

function formatDate(d) {
  return d ? new Date(d).toLocaleDateString('en-BD', { day: '2-digit', month: 'short', year: 'numeric' }) : ''
}

function formatStatus(s) {
  return String(s || '').replace(/_/g, ' ')
}

function mapBadge(s) {
  if (['refunded', 'qc_passed', 'vendor_approved'].includes(s)) return 'approved'
  if (['rejected', 'qc_failed', 'disputed'].includes(s)) return 'rejected'
  if (['pickup_scheduled', 'received_at_warehouse', 'in_transit'].includes(s)) return 'active'
  return 'pending'
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await returnApi.list({
      page,
      status: statusFilter.value || undefined,
      search: search.value || undefined,
      per_page: 20,
    })
    returns.value = res.data?.data || []
    pagination.value = res.data?.pagination || res.data?.meta || null
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to load returns.')
  } finally {
    loading.value = false
  }
}

async function loadOptions() {
  try {
    const [wRes, cRes] = await Promise.all([
      warehouseApi.list({ per_page: 100 }),
      shippingApi.couriers({ active_only: 1, per_page: 100 }),
    ])
    warehouses.value = wRes.data?.data || []
    couriers.value = cRes.data?.data || []
  } catch {
    // Non-blocking
  }
}

function openReviewModal(item) {
  reviewTarget.value = item
  reviewForm.action = 'approve'
  reviewForm.warehouse_uuid = item.warehouse?.uuid || ''
  reviewForm.courier_uuid = ''
  reviewForm.note = ''
}

async function submitReview() {
  if (!reviewTarget.value) return
  submitting.value = true
  try {
    await returnApi.review(reviewTarget.value.uuid, {
      action: reviewForm.action,
      warehouse_uuid: reviewForm.warehouse_uuid || undefined,
      courier_uuid: reviewForm.courier_uuid || undefined,
      note: reviewForm.note || undefined,
    })
    toast.success('Return request updated.')
    reviewTarget.value = null
    await load(pagination.value?.current_page || 1)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to update return request.')
  } finally {
    submitting.value = false
  }
}

function openQcModal(item) {
  qcTarget.value = item
  qcForm.warehouse_uuid = item.warehouse?.uuid || ''
  qcForm.qc_notes = ''
  qcForm.auto_refund = true
  qcForm.items = (item.items || []).map(it => ({
    return_item_uuid: it.uuid,
    product_name: it.product_name || 'Item',
    max_qty: it.quantity,
    qc_outcome: 'restockable',
    restocked_quantity: it.quantity,
  }))
}

async function submitQc() {
  if (!qcTarget.value) return
  submitting.value = true
  try {
    await returnApi.submitQc(qcTarget.value.uuid, {
      warehouse_uuid: qcForm.warehouse_uuid || undefined,
      qc_notes: qcForm.qc_notes || undefined,
      auto_refund: qcForm.auto_refund,
      items: qcForm.items.map(i => ({
        return_item_uuid: i.return_item_uuid,
        qc_outcome: i.qc_outcome,
        restocked_quantity: i.qc_outcome === 'restockable' ? Number(i.restocked_quantity || 0) : 0,
      })),
    })
    toast.success('QC inspection completed & financial settlement processed.')
    qcTarget.value = null
    await load(pagination.value?.current_page || 1)
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to submit QC inspection.')
  } finally {
    submitting.value = false
  }
}

onMounted(async () => {
  await Promise.all([load(1), loadOptions()])
})
</script>

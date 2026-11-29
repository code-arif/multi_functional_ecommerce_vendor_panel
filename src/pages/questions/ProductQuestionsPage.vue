<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Vendor Q&A & SLA KPI Strip -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--warning) 16%, transparent)' }"
        >
          <ClockIcon class="w-5 h-5" :style="{ color: 'var(--warning)' }" />
        </div>
        <div class="min-w-0">
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Awaiting Reply
          </p>
          <div class="flex items-center gap-2">
            <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
              {{ Number(summary.pending_count || 0).toLocaleString() }}
            </p>
            <button
              v-if="Number(summary.overdue_pending_24h || 0) > 0"
              @click="filterOverdue"
              class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 hover:bg-rose-200 transition-colors"
              title="Click to filter overdue (>24h) questions"
            >
              {{ summary.overdue_pending_24h }} overdue
            </button>
          </div>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            Open customer questions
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
            Answer Rate
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.answer_rate_pct || 0).toFixed(1) }}%
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            {{ Number(summary.answered_count || 0).toLocaleString() }} of {{ Number(summary.total_questions || 0).toLocaleString() }} answered
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--color-primary) 16%, transparent)' }"
        >
          <BoltIcon class="w-5 h-5" :style="{ color: 'var(--color-primary)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Avg Reply Time
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ formatDuration(summary.avg_response_seconds) || '—' }}
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            {{ Number(summary.timing_ratios?.within_24h_pct || 0).toFixed(1) }}% within 24h SLA
          </p>
        </div>
      </div>

      <div class="card p-4 flex items-center gap-3">
        <div
          class="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
          :style="{ backgroundColor: 'color-mix(in srgb, var(--info) 16%, transparent)' }"
        >
          <ChatBubbleLeftRightIcon class="w-5 h-5" :style="{ color: 'var(--info)' }" />
        </div>
        <div>
          <p class="text-[10px] font-semibold uppercase tracking-wide" :style="{ color: 'var(--text-muted)' }">
            Fast Replies (&lt;1h)
          </p>
          <p class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
            {{ Number(summary.timing_ratios?.under_1h?.pct || 0).toFixed(1) }}%
          </p>
          <p class="text-[10px]" :style="{ color: 'var(--text-muted)' }">
            {{ summary.admin_fallback_count > 0 ? `${summary.admin_fallback_count} admin fallback` : '100% store handled' }}
          </p>
        </div>
      </div>
    </div>

    <DataTable
      :items="rows"
      :columns="columns"
      :loading="loading"
      searchable
      :pagination="pagination"
      search-placeholder="Search question, answer, product name, SKU or customer..."
      empty-icon="❓"
      empty-text="No customer questions found for your products"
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
          v-model="sortFilter"
          :options="sortOptions"
          size="md"
          @change="load(1)"
        />
      </template>

      <template #actions>
        <button
          @click="exportQuestions"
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
          Refresh
        </button>
      </template>

      <template #default="{ item }">
        <!-- Product -->
        <td class="table-cell align-top">
          <div class="flex items-center gap-2.5 max-w-[230px]">
            <img
              v-if="item.product?.thumbnail_url"
              :src="item.product.thumbnail_url"
              :alt="item.product?.name"
              class="w-10 h-10 rounded-lg object-cover border shrink-0"
              :style="{ borderColor: 'var(--border-color)' }"
            />
            <div
              v-else
              class="w-10 h-10 rounded-lg flex items-center justify-center border shrink-0"
              :style="{ backgroundColor: 'var(--border-light)', borderColor: 'var(--border-color)' }"
            >
              <ShoppingBagIcon class="w-4 h-4" :style="{ color: 'var(--text-muted)' }" />
            </div>
            <div class="min-w-0">
              <p class="text-xs font-semibold truncate" :style="{ color: 'var(--text-primary)' }">
                {{ item.product?.name || 'Product' }}
              </p>
              <p class="text-[11px] font-mono truncate" :style="{ color: 'var(--text-muted)' }">
                SKU: {{ item.product?.sku || '—' }}
              </p>
            </div>
          </div>
        </td>

        <!-- Customer Question -->
        <td class="table-cell align-top max-w-md">
          <p class="text-xs font-semibold leading-snug" :style="{ color: 'var(--text-primary)' }">
            {{ item.question }}
          </p>
          <div class="flex flex-wrap items-center gap-2 mt-1.5 text-[11px]" :style="{ color: 'var(--text-muted)' }">
            <span class="font-medium">{{ item.asker_name }}</span>
            <span>•</span>
            <span>{{ formatDateTime(item.created_at) }}</span>
            <span v-if="item.helpful_count > 0" class="inline-flex items-center gap-0.5 text-emerald-700 font-semibold">
              • {{ item.helpful_count }} helpful
            </span>
          </div>
        </td>

        <!-- Answer & Response Timing -->
        <td class="table-cell align-top max-w-md">
          <div v-if="item.answer" class="space-y-1">
            <p class="text-xs leading-relaxed line-clamp-3" :style="{ color: 'var(--text-primary)' }">
              {{ item.answer }}
            </p>
            <div class="flex flex-wrap items-center gap-1.5 text-[10px]">
              <span
                class="px-1.5 py-0.5 rounded font-semibold"
                :class="item.is_admin_fallback ? 'bg-indigo-100 text-indigo-700' : 'bg-emerald-100 text-emerald-700'"
              >
                {{ item.is_admin_fallback ? 'Admin Fallback' : 'Seller Reply' }}
              </span>
              <span v-if="item.response_seconds !== null" :style="{ color: 'var(--text-muted)' }">
                Replied in {{ formatDuration(item.response_seconds) }}
              </span>
            </div>
          </div>
          <div v-else class="space-y-1">
            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
              :class="item.is_overdue_24h ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'"
            >
              <ClockIcon class="w-3 h-3" />
              {{ item.is_overdue_24h ? 'Overdue >24h' : 'Pending Reply' }}
            </span>
            <p v-if="item.waiting_seconds !== null" class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
              Waiting {{ formatDuration(item.waiting_seconds) }}
            </p>
          </div>
        </td>

        <!-- Status -->
        <td class="table-cell align-top">
          <StatusBadge
            :value="item.status === 'answered' ? 'approved' : (item.status === 'hidden' ? 'inactive' : item.status)"
            :label="item.status"
          />
        </td>

        <!-- Action -->
        <td class="table-cell align-top text-right">
          <button
            @click="openAnswerModal(item)"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors inline-flex items-center gap-1.5"
            :style="
              item.status === 'pending'
                ? { backgroundColor: 'var(--color-primary)', color: '#ffffff' }
                : { border: '1px solid var(--border-color)', color: 'var(--text-primary)' }
            "
          >
            <PencilSquareIcon class="w-3.5 h-3.5" />
            {{ item.status === 'pending' ? 'Answer' : 'Edit Answer' }}
          </button>
        </td>
      </template>
    </DataTable>

    <!-- Answer Question Modal -->
    <Teleport to="body">
      <div
        v-if="answerModal.show"
        class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      >
        <div class="absolute inset-0 bg-slate-900/55 backdrop-blur-sm" @click="closeAnswerModal" />

        <div
          class="relative w-full max-w-xl bg-white rounded-2xl border border-slate-200 overflow-hidden"
          style="box-shadow: 0 24px 60px rgba(15, 23, 42, 0.25)"
        >
          <!-- Modal Header -->
          <div class="px-6 py-4 bg-white border-b border-slate-200 flex items-start justify-between gap-4">
            <div class="flex items-center gap-3 min-w-0">
              <img
                v-if="answerModal.item?.product?.thumbnail_url"
                :src="answerModal.item.product.thumbnail_url"
                :alt="answerModal.item?.product?.name"
                class="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
              />
              <div
                v-else
                class="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shrink-0"
              >
                <ChatBubbleLeftRightIcon class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <h3 class="text-base font-bold text-slate-900 leading-tight">
                  {{ answerModal.item?.status === 'pending' ? 'Answer Customer Question' : 'Update Product Answer' }}
                </h3>
                <p class="text-xs text-slate-500 mt-0.5 truncate">
                  {{ answerModal.item?.product?.name || 'Product' }}
                  <span v-if="answerModal.item?.product?.sku" class="font-mono text-slate-400">
                    • {{ answerModal.item.product.sku }}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              @click="closeAnswerModal"
              class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
            >
              <XMarkIcon class="w-5 h-5" />
            </button>
          </div>

          <!-- Modal Form -->
          <form @submit.prevent="submitAnswer">
            <div class="p-6 space-y-5 bg-white">
              <!-- Question Box -->
              <div class="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-2">
                <div class="flex flex-wrap items-center justify-between gap-2">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Customer Question
                  </span>
                  <span
                    v-if="answerModal.item?.status === 'pending' && answerModal.item?.waiting_seconds !== null"
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold"
                    :class="answerModal.item?.is_overdue_24h ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'"
                  >
                    <ClockIcon class="w-3 h-3" />
                    Waiting {{ formatDuration(answerModal.item.waiting_seconds) }}
                  </span>
                </div>
                <p class="text-sm font-semibold text-slate-900 leading-relaxed">
                  {{ answerModal.item?.question }}
                </p>
                <p class="text-xs text-slate-500">
                  Asked by <span class="font-medium text-slate-700">{{ answerModal.item?.asker_name }}</span>
                  • {{ formatDateTime(answerModal.item?.created_at) }}
                </p>
              </div>

              <!-- Reply Field -->
              <div class="space-y-2">
                <div class="flex items-center justify-between">
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-700">
                    Your Answer
                  </label>
                  <span class="text-[11px] font-medium text-slate-400">
                    {{ answerModal.text.length }} / 2000
                  </span>
                </div>
                <textarea
                  v-model="answerModal.text"
                  rows="5"
                  required
                  minlength="2"
                  maxlength="2000"
                  placeholder="Write a clear, accurate, professional reply for the customer..."
                  class="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-3 text-sm text-slate-900 placeholder:text-slate-400 leading-relaxed focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                ></textarea>
              </div>
            </div>

            <!-- Modal Footer -->
            <div class="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p class="text-xs text-slate-500">
                The customer receives an alert immediately once published.
              </p>
              <div class="flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  @click="closeAnswerModal"
                  class="px-4 py-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  :disabled="answerModal.loading || answerModal.text.trim().length < 2"
                  class="px-5 py-2 rounded-xl text-xs font-semibold text-white shadow-sm disabled:opacity-50 transition-opacity"
                  :style="{ backgroundColor: 'var(--color-primary, #10b981)' }"
                >
                  {{ answerModal.loading ? 'Publishing...' : 'Publish Answer' }}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import DataTable from '@ecom/ui/components/DataTable.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { questionApi } from '@/api'
import { useCsvExport } from '@ecom/ui/composables/useCsvExport'
import {
  ShoppingBagIcon,
  QuestionMarkCircleIcon,
  ClockIcon,
  CheckCircleIcon,
  BoltIcon,
  ChatBubbleLeftRightIcon,
  ArrowDownTrayIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  XMarkIcon,
} from '@heroicons/vue/24/outline'

const route = useRoute()
const toast = useToast()
const { exportToCsv } = useCsvExport()

const rows = ref([])
const summary = ref({
  total_questions: 0,
  answered_count: 0,
  pending_count: 0,
  answer_rate_pct: 0,
  overdue_pending_24h: 0,
  avg_response_seconds: null,
  admin_fallback_count: 0,
  timing_ratios: {
    under_1h: { count: 0, pct: 0 },
    between_1h_6h: { count: 0, pct: 0 },
    between_6h_24h: { count: 0, pct: 0 },
    over_24h: { count: 0, pct: 0 },
    within_24h_pct: 0,
  },
})
const pagination = ref(null)
const loading = ref(true)
const search = ref('')
const statusFilter = ref('all')
const sortFilter = ref('pending_first')

const answerModal = reactive({
  show: false,
  loading: false,
  item: null,
  text: '',
})

const breadcrumbItems = computed(() => [
  { label: 'Products', to: '/products', icon: ShoppingBagIcon },
  { label: 'Customer Q&A', icon: QuestionMarkCircleIcon },
])

const statusOptions = [
  { value: 'all', label: 'All Questions' },
  { value: 'pending', label: 'Pending Reply' },
  { value: 'overdue_24h', label: 'Overdue (>24h)' },
  { value: 'answered', label: 'Answered' },
]

const sortOptions = [
  { value: 'pending_first', label: 'Pending First' },
  { value: 'latest', label: 'Newest First' },
  { value: 'oldest', label: 'Oldest First' },
  { value: 'popular', label: 'Most Helpful' },
]

const columns = [
  { key: 'product', label: 'Product', class: 'w-60' },
  { key: 'question', label: 'Customer Question' },
  { key: 'answer', label: 'Reply & Response SLA' },
  { key: 'status', label: 'Status', class: 'w-28' },
  { key: 'actions', label: 'Action', class: 'w-32 text-right' },
]

function formatDuration(seconds) {
  if (seconds === null || seconds === undefined || Number(seconds) < 0) return null
  const val = Number(seconds)
  if (val < 60) return `${val}s`
  if (val < 3600) return `${Math.max(1, Math.round(val / 60))}m`
  if (val < 86400) return `${(val / 3600).toFixed(1).replace(/\.0$/, '')}h`
  return `${(val / 86400).toFixed(1).replace(/\.0$/, '')}d`
}

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

async function load(page = 1) {
  loading.value = true
  try {
    const res = await questionApi.list({
      search: search.value || undefined,
      status: statusFilter.value,
      sort: sortFilter.value,
      page,
      per_page: 15,
    })
    rows.value = res.data.data || []
    if (res.data.summary) summary.value = res.data.summary
    pagination.value = res.data.pagination || null
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to load product questions')
  } finally {
    loading.value = false
  }
}

function filterOverdue() {
  statusFilter.value = 'overdue_24h'
  load(1)
}

function openAnswerModal(item) {
  answerModal.item = item
  answerModal.text = item.answer || ''
  answerModal.show = true
}

function closeAnswerModal() {
  if (answerModal.loading) return
  answerModal.show = false
  answerModal.item = null
  answerModal.text = ''
}

async function submitAnswer() {
  if (!answerModal.item || answerModal.text.trim().length < 2) return
  answerModal.loading = true
  try {
    await questionApi.answer(answerModal.item.uuid, {
      answer: answerModal.text.trim(),
    })
    toast.success('Answer published successfully')
    answerModal.show = false
    answerModal.item = null
    answerModal.text = ''
    await load(pagination.value?.current_page || 1)
  } catch (err) {
    toast.error(err?.response?.data?.message || 'Failed to publish answer')
  } finally {
    answerModal.loading = false
  }
}

function exportQuestions() {
  if (!rows.value.length) {
    toast.info('No questions to export')
    return
  }

  const cols = [
    { key: 'product', label: 'Product' },
    { key: 'sku', label: 'SKU' },
    { key: 'customer', label: 'Customer' },
    { key: 'question', label: 'Question' },
    { key: 'status', label: 'Status' },
    { key: 'answer', label: 'Answer' },
    { key: 'reply_by', label: 'Answered By Role' },
    { key: 'response_time', label: 'Response Time' },
    { key: 'asked_at', label: 'Asked At' },
  ]

  const exportRows = rows.value.map(item => ({
    product: item.product?.name || '',
    sku: item.product?.sku || '',
    customer: item.asker_name || '',
    question: item.question || '',
    status: item.status || '',
    answer: item.answer || '',
    reply_by: item.answered_by_role || 'pending',
    response_time: formatDuration(item.response_seconds) || 'pending',
    asked_at: item.created_at || '',
  }))

  exportToCsv(exportRows, cols, 'vendor-product-questions.csv')
}

onMounted(() => {
  if (typeof route.query.status === 'string' && ['all', 'pending', 'overdue_24h', 'answered'].includes(route.query.status)) {
    statusFilter.value = route.query.status
  }
  if (typeof route.query.search === 'string' && route.query.search.trim()) {
    search.value = route.query.search.trim()
  }
  load(1)
})
</script>

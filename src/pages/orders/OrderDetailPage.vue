<template>
  <div>
    <Breadcrumb :items="breadcrumbItems" />

    <!-- Loading -->
    <div v-if="loading" class="card p-12 text-center" :style="{ color: 'var(--text-muted)' }">
      <div class="animate-spin w-6 h-6 border-2 border-t-transparent rounded-full mx-auto mb-3"
        :style="{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }"></div>
      Loading order details...
    </div>

    <!-- Error -->
    <div v-else-if="error" class="card p-12 text-center">
      <ExclamationTriangleIcon class="w-10 h-10 mx-auto mb-3" :style="{ color: 'var(--danger)' }" />
      <h3 class="text-lg font-semibold mb-1" :style="{ color: 'var(--text-primary)' }">Order Not Found</h3>
      <p class="text-sm mb-4" :style="{ color: 'var(--text-muted)' }">{{ error }}</p>
      <router-link to="/orders" class="btn-primary">Back to Orders</router-link>
    </div>

    <!-- Order Detail -->
    <template v-if="!loading && !error && order">
      <!-- Header + Quick Fulfillment Actions -->
      <div class="card p-5 mb-6">
        <div class="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-xl font-black" :style="{ color: 'var(--text-primary)' }">
                Order #{{ order.order_number }}
              </h2>
              <StatusBadge :value="order.status" />
              <span v-if="order.sla?.is_sla_breached"
                class="text-[11px] font-bold px-2 py-0.5 rounded-full"
                :style="{ backgroundColor: 'color-mix(in srgb, var(--danger) 15%, transparent)', color: 'var(--danger)' }">
                SLA Breached
              </span>
            </div>
            <p class="text-xs mt-1" :style="{ color: 'var(--text-muted)' }">
              Placed on {{ formatDate(order.created_at) }}
              <span v-if="order.warehouse"> • Fulfilling Warehouse: <strong>{{ order.warehouse.name }}</strong> ({{ order.warehouse.code }})</span>
              <span v-if="order.sla?.ship_deadline_at"> • Ship By: <strong>{{ formatDate(order.sla.ship_deadline_at) }}</strong></span>
            </p>
          </div>

          <div class="flex flex-wrap items-center gap-2">
            <button
              v-if="['pending', 'confirmed', 'processing', 'ready_to_ship'].includes(order.status)"
              @click="openDispatchModal = true"
              class="btn-primary text-xs py-2 px-3 inline-flex items-center gap-1.5"
            >
              <TruckIcon class="w-4 h-4" />
              <span>Dispatch Courier</span>
            </button>
            <button
              v-if="['pending', 'confirmed', 'processing'].includes(order.status)"
              @click="openPackModal = true"
              class="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5"
            >
              <CubeIcon class="w-4 h-4" />
              <span>Pack &amp; Create Package</span>
            </button>
            <button @click="openSlipModal" class="btn-secondary text-xs py-2 px-3 inline-flex items-center gap-1.5">
              <PrinterIcon class="w-4 h-4" />
              <span>Packing Slip / AWB</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Pending Cancel Request Banner -->
      <div v-if="pendingCancelRequest" class="card p-4 mb-6 border" :style="{ borderColor: 'var(--warning)' }">
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p class="text-sm font-bold" :style="{ color: 'var(--text-primary)' }">
              Customer Requested Cancellation
            </p>
            <p class="text-xs mt-0.5" :style="{ color: 'var(--text-secondary)' }">
              Reason: {{ pendingCancelRequest.reason }}
            </p>
          </div>
          <div class="flex items-center gap-2">
            <button @click="reviewCancel('approved')" class="btn-primary text-xs py-1.5 px-3">Approve &amp; Cancel</button>
            <button @click="reviewCancel('rejected')" class="btn-secondary text-xs py-1.5 px-3">Reject</button>
          </div>
        </div>
      </div>

      <!-- Order Summary Grid -->
      <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
        <div class="card p-5">
          <h3 class="font-bold text-sm mb-3" :style="{ color: 'var(--text-primary)' }">Customer</h3>
          <div class="space-y-1.5 text-sm">
            <p :style="{ color: 'var(--text-secondary)' }">
              <span class="font-semibold">Name:</span> {{ order.shipping_address?.name || order.user?.name || 'N/A' }}
            </p>
            <p :style="{ color: 'var(--text-secondary)' }">
              <span class="font-semibold">Email:</span> {{ order.shipping_address?.email || order.user?.email || 'N/A' }}
            </p>
            <p :style="{ color: 'var(--text-secondary)' }">
              <span class="font-semibold">Phone:</span> {{ order.shipping_address?.phone || order.user?.phone || 'N/A' }}
            </p>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="font-bold text-sm mb-3" :style="{ color: 'var(--text-primary)' }">Shipping Address</h3>
          <div class="space-y-1 text-sm" :style="{ color: 'var(--text-secondary)' }">
            <p class="font-semibold" :style="{ color: 'var(--text-primary)' }">{{ order.shipping_address?.name || 'N/A' }}</p>
            <p>{{ order.shipping_address?.address_line1 || '' }}</p>
            <p v-if="order.shipping_address?.address_line2">{{ order.shipping_address.address_line2 }}</p>
            <p>{{ [order.shipping_address?.city, order.shipping_address?.state, order.shipping_address?.postal_code].filter(Boolean).join(', ') }}</p>
            <p>{{ order.shipping_address?.country }}</p>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="font-bold text-sm mb-3" :style="{ color: 'var(--text-primary)' }">Payment &amp; Fulfillment</h3>
          <div class="space-y-2 text-sm">
            <div class="flex justify-between">
              <span :style="{ color: 'var(--text-secondary)' }">Payment Method</span>
              <span class="font-semibold uppercase" :style="{ color: 'var(--text-primary)' }">{{ order.payment_method || 'N/A' }}</span>
            </div>
            <div class="flex justify-between">
              <span :style="{ color: 'var(--text-secondary)' }">Payment Status</span>
              <StatusBadge :value="order.payment_status" />
            </div>
            <div class="flex justify-between">
              <span :style="{ color: 'var(--text-secondary)' }">Stock Reservation</span>
              <StatusBadge :value="order.stock_reservation_status || 'none'" />
            </div>
            <div class="flex justify-between">
              <span :style="{ color: 'var(--text-secondary)' }">Carrier / Tracking</span>
              <span class="font-mono text-xs" :style="{ color: 'var(--text-primary)' }">
                {{ order.tracking_number || order.shipping_carrier || 'Not assigned' }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <!-- Packages Section (if split/packed) -->
      <div v-if="order.packages && order.packages.length > 0" class="card p-5 mb-6">
        <h3 class="font-bold text-sm mb-3" :style="{ color: 'var(--text-primary)' }">
          Fulfillment Packages ({{ order.packages.length }})
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div v-for="pkg in order.packages" :key="pkg.uuid" class="p-3.5 rounded-lg border text-xs space-y-1.5"
            :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--border-light)' }">
            <div class="flex items-center justify-between">
              <span class="font-mono font-bold" :style="{ color: 'var(--text-primary)' }">{{ pkg.package_number }}</span>
              <StatusBadge :value="pkg.status" />
            </div>
            <p :style="{ color: 'var(--text-secondary)' }">
              Warehouse: <strong>{{ pkg.warehouse?.name || 'Default' }}</strong>
            </p>
            <p v-if="pkg.courier_name || pkg.tracking_number" :style="{ color: 'var(--text-secondary)' }">
              {{ pkg.courier_name || 'Courier' }} • {{ pkg.tracking_number || 'Pending AWB' }}
            </p>
          </div>
        </div>
      </div>

      <!-- Order Items -->
      <div class="card overflow-hidden mb-6">
        <div class="px-5 py-4 border-b" :style="{ borderColor: 'var(--border-light)' }">
          <h3 class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">Order Items</h3>
        </div>
        <div class="overflow-x-auto">
          <table class="w-full">
            <thead>
              <tr>
                <th class="table-header">Product / Warehouse</th>
                <th class="table-header">Price</th>
                <th class="table-header">Qty / Packed</th>
                <th class="table-header">Fulfillment</th>
                <th class="table-header text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in (order.items || [])" :key="item.uuid || item.id" class="table-row">
                <td class="table-cell">
                  <div class="flex items-center gap-3">
                    <div class="w-10 h-10 rounded-lg overflow-hidden shrink-0" :style="{ background: 'var(--border-light)' }">
                      <img v-if="item.product_image" :src="item.product_image" class="w-full h-full object-cover" />
                      <div v-else class="w-full h-full flex items-center justify-center">
                        <ShoppingBagIcon class="w-4 h-4" :style="{ color: 'var(--text-muted)' }" />
                      </div>
                    </div>
                    <div>
                      <p class="font-semibold text-sm" :style="{ color: 'var(--text-primary)' }">
                        {{ item.product_name || 'Product' }}
                      </p>
                      <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
                        {{ item.product_sku ? `SKU: ${item.product_sku}` : '' }}
                        <span v-if="item.warehouse?.name"> • {{ item.warehouse.name }}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td class="table-cell font-semibold" :style="{ color: 'var(--text-primary)' }">
                  ৳{{ Number(item.unit_price || 0).toLocaleString() }}
                </td>
                <td class="table-cell text-xs">
                  <span>× {{ item.quantity }}</span>
                  <span v-if="item.packed_quantity" class="ml-1" :style="{ color: 'var(--success)' }">({{ item.packed_quantity }} packed)</span>
                </td>
                <td class="table-cell">
                  <StatusBadge :value="item.fulfillment_status || order.status" />
                </td>
                <td class="table-cell text-right font-bold" :style="{ color: 'var(--text-primary)' }">
                  ৳{{ Number(item.subtotal || 0).toLocaleString() }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- Order Totals -->
      <div class="card p-5 mb-6">
        <div class="max-w-xs ml-auto space-y-2">
          <div class="flex justify-between text-sm" :style="{ color: 'var(--text-secondary)' }">
            <span>Subtotal</span>
            <span>৳{{ Number(order.subtotal || 0).toLocaleString() }}</span>
          </div>
          <div class="flex justify-between text-sm" :style="{ color: 'var(--text-secondary)' }">
            <span>Shipping</span>
            <span>৳{{ Number(order.shipping_charge || 0).toLocaleString() }}</span>
          </div>
          <div v-if="order.discount_amount > 0" class="flex justify-between text-sm" :style="{ color: 'var(--success)' }">
            <span>Discount</span>
            <span>-৳{{ Number(order.discount_amount).toLocaleString() }}</span>
          </div>
          <div v-if="order.tax_amount > 0" class="flex justify-between text-sm" :style="{ color: 'var(--text-secondary)' }">
            <span>Tax</span>
            <span>৳{{ Number(order.tax_amount).toLocaleString() }}</span>
          </div>
          <div class="flex justify-between font-bold text-base pt-2 border-t"
            :style="{ color: 'var(--text-primary)', borderTopColor: 'var(--border)' }">
            <span>Total</span>
            <span>৳{{ Number(order.total_amount || 0).toLocaleString() }}</span>
          </div>
        </div>
      </div>

      <!-- Update Status + Tracking -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
        <div class="card p-5">
          <h3 class="font-bold text-sm mb-4" :style="{ color: 'var(--text-primary)' }">Update Fulfillment Status</h3>
          <div class="flex flex-wrap items-center gap-3">
            <SelectBox v-model="newStatus" :options="statusTransitionOptions" placeholder="Select new status..." />
            <input v-model="statusNote" class="input flex-1" placeholder="Optional note..." />
            <button @click="updateStatus" :disabled="!newStatus || updating" class="btn-primary text-xs py-2 px-4">
              {{ updating ? 'Updating...' : 'Update Status' }}
            </button>
          </div>
        </div>

        <div class="card p-5">
          <h3 class="font-bold text-sm mb-4" :style="{ color: 'var(--text-primary)' }">Courier &amp; Tracking</h3>
          <div class="grid grid-cols-2 gap-3 mb-3">
            <input v-model="trackingNumber" class="input" placeholder="Tracking number" />
            <input v-model="shippingCarrier" class="input" placeholder="Carrier name" />
          </div>
          <button @click="saveTracking" :disabled="savingTracking" class="btn-secondary text-xs py-2 px-4">
            {{ savingTracking ? 'Saving...' : 'Save Tracking' }}
          </button>
        </div>
      </div>

      <!-- Status History & Courier Tracking -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div class="card overflow-hidden">
          <div class="px-5 py-4 border-b" :style="{ borderColor: 'var(--border-light)' }">
            <h3 class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">Order Status History</h3>
          </div>
          <div class="p-5">
            <div v-if="!(order.status_histories && order.status_histories.length)" class="text-center py-4 text-sm" :style="{ color: 'var(--text-muted)' }">
              No status history available.
            </div>
            <div v-else class="relative">
              <div v-for="(history, index) in order.status_histories" :key="history.uuid || index" class="flex gap-4 pb-5 relative">
                <div class="flex flex-col items-center">
                  <div class="w-3 h-3 rounded-full shrink-0"
                    :style="{ backgroundColor: index === 0 ? 'var(--color-primary)' : 'var(--text-muted)' }"></div>
                  <div v-if="index < order.status_histories.length - 1" class="w-0.5 flex-1 mt-1"
                    :style="{ backgroundColor: 'var(--border)' }"></div>
                </div>
                <div>
                  <p class="text-sm font-semibold capitalize" :style="{ color: 'var(--text-primary)' }">
                    {{ history.old_status ? `${history.old_status} → ` : '' }}{{ history.new_status }}
                  </p>
                  <p v-if="history.notes" class="text-xs mt-0.5" :style="{ color: 'var(--text-secondary)' }">{{ history.notes }}</p>
                  <p class="text-xs" :style="{ color: 'var(--text-muted)' }">
                    {{ formatDate(history.created_at) }}
                    <span v-if="history.changed_by_name"> • by {{ history.changed_by_name }}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div class="card overflow-hidden">
          <div class="px-5 py-4 border-b flex items-center justify-between" :style="{ borderColor: 'var(--border-light)' }">
            <h3 class="font-bold text-sm" :style="{ color: 'var(--text-primary)' }">Courier Shipments &amp; Tracking</h3>
            <span class="text-xs font-semibold" :style="{ color: 'var(--text-muted)' }">
              {{ (order.shipments || []).length }} shipment(s)
            </span>
          </div>
          <div class="p-5 space-y-4">
            <div v-if="!(order.shipments && order.shipments.length)" class="text-center py-4 text-sm" :style="{ color: 'var(--text-muted)' }">
              No courier shipment created yet. Click <strong>Dispatch Courier</strong> above to create one.
            </div>
            <div v-for="shipment in order.shipments || []" :key="shipment.uuid"
              class="rounded-xl border p-4 space-y-3"
              :style="{ borderColor: 'var(--border)' }">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p class="font-mono text-xs font-bold" :style="{ color: 'var(--text-primary)' }">
                    {{ shipment.tracking_number }}
                  </p>
                  <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">
                    {{ shipment.courier?.display_name || shipment.courier?.name || 'Unassigned Courier' }}
                    <span v-if="shipment.warehouse"> • Dispatch Hub: {{ shipment.warehouse.name }}</span>
                  </p>
                </div>
                <div class="flex items-center gap-2">
                  <StatusBadge :value="shipment.status" />
                  <a v-if="shipment.tracking_url" :href="shipment.tracking_url" target="_blank" rel="noopener"
                    class="text-[11px] font-semibold underline" :style="{ color: 'var(--color-primary)' }">
                    Track Link
                  </a>
                </div>
              </div>

              <div v-if="shipment.tracking_histories && shipment.tracking_histories.length" class="space-y-2 border-t pt-3"
                :style="{ borderColor: 'var(--border-light)' }">
                <div v-for="(th, idx) in shipment.tracking_histories" :key="idx" class="flex items-start gap-2.5 text-xs">
                  <span class="w-2 h-2 rounded-full mt-1 shrink-0" :style="{ backgroundColor: idx === 0 ? 'var(--color-primary)' : 'var(--text-muted)' }"></span>
                  <div>
                    <p class="font-semibold capitalize" :style="{ color: 'var(--text-primary)' }">
                      {{ String(th.status || '').replace(/_/g, ' ') }}
                      <span v-if="th.location" class="font-normal" :style="{ color: 'var(--text-muted)' }"> — {{ th.location }}</span>
                    </p>
                    <p v-if="th.description" :style="{ color: 'var(--text-secondary)' }">{{ th.description }}</p>
                    <p class="text-[11px]" :style="{ color: 'var(--text-muted)' }">{{ formatDate(th.tracked_at) }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </template>

    <!-- Dispatch Courier Modal (One-step Pack + Shipment + Optional Pickup) -->
    <div v-if="openDispatchModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="openDispatchModal = false">
      <form @submit.prevent="submitDispatch" class="w-full max-w-lg rounded-xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto"
        :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
        <div class="flex items-center justify-between">
          <div>
            <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">Dispatch Courier &amp; Create Shipment</h3>
            <p class="text-xs mt-0.5" :style="{ color: 'var(--text-muted)' }">
              Packs order #{{ order.order_number }}, creates linked courier shipment &amp; sets status Ready to Ship.
            </p>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="label">Courier Partner *</label>
            <SelectBox
              v-model="dispatchForm.courier_uuid"
              :options="courierOptions"
              placeholder="Select courier..."
              searchable
              full-width
            />
          </div>
          <div>
            <label class="label">Dispatch Warehouse</label>
            <SelectBox
              v-model="dispatchForm.warehouse_uuid"
              :options="warehouseOptions"
              placeholder="Default warehouse..."
              searchable
              full-width
            />
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label class="label">Tracking / AWB # (auto if blank)</label>
            <input v-model="dispatchForm.tracking_number" class="input" placeholder="e.g. TRK-2026..." />
          </div>
          <div>
            <label class="label">Weight (kg)</label>
            <input v-model.number="dispatchForm.weight" type="number" step="0.01" min="0" class="input" placeholder="0.50" />
          </div>
        </div>

        <div>
          <label class="label">Dispatch Notes</label>
          <input v-model="dispatchForm.notes" class="input" placeholder="Fragile, handle with care..." />
        </div>

        <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" :style="{ color: 'var(--text-primary)' }">
          <input type="checkbox" v-model="dispatchForm.schedule_pickup" class="w-4 h-4 rounded" style="accent-color: var(--color-primary)" />
          <span>Schedule courier pickup from warehouse automatically</span>
        </label>

        <div v-if="dispatchForm.schedule_pickup" class="grid grid-cols-3 gap-2.5 p-3 rounded-lg border"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--border-light)' }">
          <div>
            <label class="label">Pickup Date</label>
            <input v-model="dispatchForm.pickup_date" type="date" class="input" required />
          </div>
          <div>
            <label class="label">From</label>
            <input v-model="dispatchForm.pickup_time_from" type="time" class="input" required />
          </div>
          <div>
            <label class="label">To</label>
            <input v-model="dispatchForm.pickup_time_to" type="time" class="input" required />
          </div>
        </div>

        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="openDispatchModal = false" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="dispatching" class="btn-primary text-xs py-2 px-4">
            {{ dispatching ? 'Dispatching...' : 'Confirm Dispatch' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Pack & Ready to Ship Modal -->
    <div v-if="openPackModal" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      :style="{ backgroundColor: 'rgba(0,0,0,0.5)' }" @click.self="openPackModal = false">
      <form @submit.prevent="submitPack" class="w-full max-w-md rounded-xl border p-6 space-y-4"
        :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
        <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">Pack &amp; Create Fulfillment Package</h3>
        <div class="grid grid-cols-2 gap-3">
          <div>
            <label class="label">Courier Carrier</label>
            <input v-model="packForm.shipping_carrier" class="input" placeholder="e.g. Pathao / Steadfast" />
          </div>
          <div>
            <label class="label">Tracking / AWB #</label>
            <input v-model="packForm.tracking_number" class="input" placeholder="Optional AWB number" />
          </div>
        </div>
        <div>
          <label class="label">Package Weight (kg)</label>
          <input v-model.number="packForm.weight" type="number" step="0.01" min="0" class="input" placeholder="0.50" />
        </div>
        <label class="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer" :style="{ color: 'var(--text-primary)' }">
          <input type="checkbox" v-model="packForm.mark_ready_to_ship" class="w-4 h-4 rounded" style="accent-color: var(--color-primary)" />
          <span>Mark Ready to Ship immediately</span>
        </label>
        <div class="flex justify-end gap-2 pt-2">
          <button type="button" @click="openPackModal = false" class="btn-secondary text-xs py-2 px-4">Cancel</button>
          <button type="submit" :disabled="packing" class="btn-primary text-xs py-2 px-4">
            {{ packing ? 'Packing...' : 'Confirm Package' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Printable Packing Slip & AWB Label Modal -->
    <div v-if="showSlipModal && slipData" class="fixed inset-0 z-[100] flex items-center justify-center p-4"
      :style="{ backgroundColor: 'rgba(0,0,0,0.55)' }" @click.self="showSlipModal = false">
      <div class="w-full max-w-xl rounded-xl border p-6 space-y-4"
        :style="{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)' }">
        <div class="flex items-center justify-between border-b pb-3" :style="{ borderColor: 'var(--border)' }">
          <div>
            <h3 class="font-bold text-base" :style="{ color: 'var(--text-primary)' }">Shipping AWB &amp; Packing Slip</h3>
            <p class="text-xs font-mono" :style="{ color: 'var(--text-muted)' }">#{{ slipData.order_number }}</p>
          </div>
          <button @click="printSlip" class="btn-primary text-xs py-1.5 px-3 inline-flex items-center gap-1.5">
            <PrinterIcon class="w-4 h-4" />
            <span>Print</span>
          </button>
        </div>

        <div class="grid grid-cols-2 gap-4 text-xs">
          <div class="p-3 rounded-lg border" :style="{ borderColor: 'var(--border)' }">
            <p class="font-bold uppercase text-[10px] mb-1" :style="{ color: 'var(--text-muted)' }">From (Warehouse)</p>
            <p class="font-bold">{{ slipData.sender?.shop_name }} — {{ slipData.sender?.warehouse }}</p>
            <p>{{ slipData.sender?.address || 'Shop Warehouse' }}</p>
            <p>{{ slipData.sender?.phone }}</p>
          </div>
          <div class="p-3 rounded-lg border" :style="{ borderColor: 'var(--border)' }">
            <p class="font-bold uppercase text-[10px] mb-1" :style="{ color: 'var(--text-muted)' }">Deliver To</p>
            <p class="font-bold">{{ slipData.recipient?.name }}</p>
            <p>{{ slipData.recipient?.address_line1 }}, {{ slipData.recipient?.city }}</p>
            <p>{{ slipData.recipient?.phone }}</p>
          </div>
        </div>

        <div class="p-3 rounded-lg border flex items-center justify-between text-xs"
          :style="{ borderColor: 'var(--border)', backgroundColor: 'var(--border-light)' }">
          <span>COD Collectible: <strong class="text-sm">৳{{ Number(slipData.cod_collectible || 0).toLocaleString() }}</strong></span>
          <span class="font-mono">Carrier: {{ slipData.shipping_carrier || 'Pending' }} / {{ slipData.tracking_number || slipData.tracking_token }}</span>
        </div>

        <div class="space-y-1 text-xs">
          <p class="font-bold">Items in Shipment:</p>
          <div v-for="it in slipData.items" :key="it.uuid" class="flex justify-between py-1 border-b" :style="{ borderColor: 'var(--border-light)' }">
            <span>{{ it.product_name }} ({{ it.product_sku || 'SKU' }}) × {{ it.quantity }}</span>
            <span>{{ it.warehouse_name || 'Main Warehouse' }}</span>
          </div>
        </div>

        <div class="flex justify-end">
          <button @click="showSlipModal = false" class="btn-secondary text-xs py-1.5 px-4">Close</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useToast } from 'vue-toastification'
import Breadcrumb from '@ecom/ui/components/Breadcrumb.vue'
import StatusBadge from '@ecom/ui/components/StatusBadge.vue'
import SelectBox from '@ecom/ui/components/SelectBox.vue'
import { orderApi, shippingApi, warehouseApi } from '@/api'
import {
  ClipboardDocumentListIcon,
  CubeIcon,
  ExclamationTriangleIcon,
  PrinterIcon,
  ShoppingBagIcon,
  TruckIcon,
} from '@heroicons/vue/24/outline'

const route = useRoute()
const toast = useToast()

const order = ref(null)
const loading = ref(true)
const error = ref(null)
const newStatus = ref('')
const statusNote = ref('')
const updating = ref(false)
const trackingNumber = ref('')
const shippingCarrier = ref('')
const savingTracking = ref(false)

const openPackModal = ref(false)
const packing = ref(false)
const packForm = reactive({
  shipping_carrier: '',
  tracking_number: '',
  weight: '',
  mark_ready_to_ship: true,
})

const openDispatchModal = ref(false)
const dispatching = ref(false)
const couriers = ref([])
const warehouses = ref([])
const todayDate = new Date().toISOString().split('T')[0]
const dispatchForm = reactive({
  courier_uuid: '',
  warehouse_uuid: '',
  tracking_number: '',
  weight: '',
  notes: '',
  schedule_pickup: false,
  pickup_date: todayDate,
  pickup_time_from: '10:00',
  pickup_time_to: '17:00',
})

const courierOptions = computed(() =>
  couriers.value.map(c => ({ value: c.uuid, label: c.display_name || c.name }))
)
const warehouseOptions = computed(() => [
  { value: '', label: 'Order / Default Warehouse' },
  ...warehouses.value.map(w => ({ value: w.uuid, label: `${w.name} (${w.code})` })),
])

const showSlipModal = ref(false)
const slipData = ref(null)

const breadcrumbItems = computed(() => [
  { label: 'Orders', icon: ClipboardDocumentListIcon, to: '/orders' },
  { label: order.value ? `#${order.value.order_number}` : 'Loading...', icon: null },
])

const pendingCancelRequest = computed(() =>
  (order.value?.cancel_requests || []).find(r => r.status === 'pending') || null
)

const statusTransitionOptions = [
  { value: '', label: 'Select new status...' },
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

function formatDate(d) {
  if (!d) return ''
  return new Date(d).toLocaleDateString('en-BD', {
    day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}

async function load() {
  loading.value = true
  error.value = null
  try {
    const res = await orderApi.show(route.params.id)
    order.value = res.data.data || res.data
    trackingNumber.value = order.value.tracking_number || ''
    shippingCarrier.value = order.value.shipping_carrier || ''
    packForm.shipping_carrier = order.value.shipping_carrier || ''
    packForm.tracking_number = order.value.tracking_number || ''
    dispatchForm.tracking_number = order.value.tracking_number || ''
    dispatchForm.warehouse_uuid = order.value.warehouse?.uuid || ''
  } catch (e) {
    error.value = e.response?.data?.message || 'Failed to load order details.'
  } finally {
    loading.value = false
  }
}

async function updateStatus() {
  if (!newStatus.value || !order.value) return
  updating.value = true
  try {
    const res = await orderApi.updateStatus(order.value.uuid, {
      status: newStatus.value,
      note: statusNote.value || undefined,
    })
    order.value = res.data.data || res.data
    newStatus.value = ''
    statusNote.value = ''
    toast.success('Order status updated successfully.')
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to update status.')
  } finally {
    updating.value = false
  }
}

async function saveTracking() {
  savingTracking.value = true
  try {
    const res = await orderApi.updateTracking(order.value.uuid, {
      tracking_number: trackingNumber.value,
      shipping_carrier: shippingCarrier.value,
    })
    order.value = res.data.data || res.data
    toast.success('Tracking updated.')
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to update tracking.')
  } finally {
    savingTracking.value = false
  }
}

async function submitPack() {
  packing.value = true
  try {
    const res = await orderApi.pack(order.value.uuid, {
      mark_ready_to_ship: packForm.mark_ready_to_ship,
      shipping_carrier: packForm.shipping_carrier || undefined,
      tracking_number: packForm.tracking_number || undefined,
      weight: packForm.weight ? Number(packForm.weight) : undefined,
    })
    order.value = res.data.data || res.data
    openPackModal.value = false
    toast.success(res.data?.message || 'Order packed successfully.')
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to pack order.')
  } finally {
    packing.value = false
  }
}

async function openSlipModal() {
  try {
    const res = await orderApi.packingSlip(order.value.uuid)
    slipData.value = res.data?.data || res.data
    showSlipModal.value = true
  } catch (e) {
    toast.error('Failed to generate packing slip.')
  }
}

function printSlip() {
  window.print()
}

async function loadDispatchOptions() {
  try {
    const [cRes, wRes] = await Promise.all([
      shippingApi.couriers({ active_only: 1, per_page: 100 }),
      warehouseApi.list({ per_page: 100 }),
    ])
    couriers.value = cRes.data?.data || []
    warehouses.value = wRes.data?.data || []
    if (!dispatchForm.courier_uuid && couriers.value[0]?.uuid) {
      dispatchForm.courier_uuid = couriers.value[0].uuid
    }
  } catch {
    // Non-blocking
  }
}

async function submitDispatch() {
  dispatching.value = true
  try {
    const res = await orderApi.dispatch(order.value.uuid, {
      courier_uuid: dispatchForm.courier_uuid || undefined,
      warehouse_uuid: dispatchForm.warehouse_uuid || undefined,
      tracking_number: dispatchForm.tracking_number || undefined,
      weight: dispatchForm.weight ? Number(dispatchForm.weight) : undefined,
      notes: dispatchForm.notes || undefined,
      schedule_pickup: dispatchForm.schedule_pickup,
      pickup_date: dispatchForm.schedule_pickup ? dispatchForm.pickup_date : undefined,
      pickup_time_from: dispatchForm.schedule_pickup ? dispatchForm.pickup_time_from : undefined,
      pickup_time_to: dispatchForm.schedule_pickup ? dispatchForm.pickup_time_to : undefined,
    })
    const payload = res.data?.data
    if (payload?.order) {
      order.value = payload.order
    } else {
      await load()
    }
    openDispatchModal.value = false
    toast.success(res.data?.message || 'Order dispatched to courier.')
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to dispatch order.')
  } finally {
    dispatching.value = false
  }
}

async function reviewCancel(status) {
  if (!pendingCancelRequest.value) return
  try {
    await orderApi.reviewCancelRequest(pendingCancelRequest.value.uuid, { status })
    toast.success(`Cancellation request ${status}.`)
    await load()
  } catch (e) {
    toast.error(e.response?.data?.message || 'Failed to process cancel request.')
  }
}

onMounted(() => {
  load()
  loadDispatchOptions()
})
</script>

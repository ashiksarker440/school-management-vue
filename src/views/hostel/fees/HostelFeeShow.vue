<template>
    <section class="container-fluid py-4 fee-show-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Hostel fee details</h1>
                <p class="text-secondary mb-0">Billing, balance, and payment history.</p>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelFeesIndex' }">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to fees
                </RouterLink>
                <RouterLink v-if="fee" class="btn btn-primary" :to="{ name: 'HostelFeeEdit', params: { id: fee.id } }">
                    <i class="bi bi-pencil me-1" aria-hidden="true"></i>Edit due date
                </RouterLink>
            </div>
        </header>

        <div class="alert alert-info" role="note">Fee amount comes from the allocation’s monthly fee. Paid, due, and payment status are maintained by the backend when payments are recorded.</div>
        <div v-if="successMessage" class="alert alert-success" role="status">{{ successMessage }}</div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadFee(route.params.id)">Try again</button>
        </div>
        <div v-if="allocationError" class="alert alert-warning" role="status">
            Fee details loaded, but the allocation location could not be loaded: {{ allocationError }}
        </div>

        <div v-if="loading" class="card fee-detail-card mb-4">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading hostel fee...
            </div>
        </div>

        <template v-else-if="fee">
            <section class="card fee-detail-card mb-4">
                <div class="card-body p-3 p-lg-4">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-3 mb-4">
                        <div>
                            <h2 class="h4 mb-1">{{ studentName }}</h2>
                            <span class="text-secondary">Fee #{{ fee.id }} · Student ID {{ fee.allocation?.student?.id ?? fee.allocation?.student_id ?? '—' }}</span>
                        </div>
                        <span class="status-badge" :class="statusClass(fee.status)">{{ statusLabel(fee.status) }}</span>
                    </div>

                    <div class="row g-4">
                        <div class="col-12 col-lg-6">
                            <h3 class="h6 text-uppercase text-secondary detail-section-title">Student and allocation</h3>
                            <dl class="row detail-list mb-0">
                                <dt class="col-5">Student name</dt>
                                <dd class="col-7">{{ studentName }}</dd>
                                <dt class="col-5">Student ID</dt>
                                <dd class="col-7">{{ fee.allocation?.student?.id ?? fee.allocation?.student_id ?? '—' }}</dd>
                                <dt class="col-5">Hostel</dt>
                                <dd class="col-7">{{ allocation?.bed?.room?.floor?.hostel?.name || '—' }}</dd>
                                <dt class="col-5">Room / bed</dt>
                                <dd class="col-7">Room {{ allocation?.bed?.room?.room_number || '—' }} / Bed {{ allocation?.bed?.bed_number || '—' }}</dd>
                                <dt class="col-5">Allocation status</dt>
                                <dd class="col-7 text-capitalize">{{ statusLabel(allocation?.status) }}</dd>
                            </dl>
                        </div>
                        <div class="col-12 col-lg-6">
                            <h3 class="h6 text-uppercase text-secondary detail-section-title">Fee summary</h3>
                            <dl class="row detail-list mb-0">
                                <dt class="col-5">Billing month</dt>
                                <dd class="col-7">{{ billingMonth }}</dd>
                                <dt class="col-5">Due date</dt>
                                <dd class="col-7">{{ formatDate(fee.due_date) }}</dd>
                                <dt class="col-5">Fee amount</dt>
                                <dd class="col-7">{{ formatMoney(fee.amount) }}</dd>
                                <dt class="col-5">Paid amount</dt>
                                <dd class="col-7">{{ formatMoney(fee.paid_amount) }}</dd>
                                <dt class="col-5">Due amount</dt>
                                <dd class="col-7">{{ formatMoney(fee.due_amount ?? fee.remaining_amount) }}</dd>
                                <dt class="col-5">Overdue amount</dt>
                                <dd class="col-7">{{ formatMoney(fee.overdue_amount) }}</dd>
                                <dt class="col-5">Payment status</dt>
                                <dd class="col-7"><span class="status-badge" :class="statusClass(fee.status)">{{ statusLabel(fee.status) }}</span></dd>
                            </dl>
                        </div>
                    </div>
                </div>
            </section>

            <section class="card fee-detail-card mb-4">
                <div class="card-header bg-white border-0 p-3 p-lg-4">
                    <h2 class="h5 mb-0">Payment history</h2>
                </div>
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0 payment-table">
                        <thead>
                            <tr>
                                <th scope="col">Receipt number</th>
                                <th scope="col">Payment date</th>
                                <th scope="col">Method</th>
                                <th scope="col">Transaction reference</th>
                                <th scope="col">Amount</th>
                                <th scope="col">Received by</th>
                                <th scope="col">Notes</th>
                                <th scope="col" class="text-end">Actions</th>
                            </tr>
                        </thead>
                        <tbody v-if="payments.length">
                            <tr v-for="payment in payments" :key="payment.id">
                                <td>{{ payment.receipt_number }}</td>
                                <td>{{ formatDate(payment.payment_date) }}</td>
                                <td>{{ payment.payment_method }}</td>
                                <td>{{ payment.transaction_reference || '—' }}</td>
                                <td>{{ formatMoney(payment.amount) }}</td>
                                <td>{{ payment.received_by ?? '—' }}</td>
                                <td>{{ payment.notes || '—' }}</td>
                                <td class="text-end">
                                    <button
                                        class="btn btn-sm btn-outline-primary text-nowrap"
                                        type="button"
                                        :disabled="printingPaymentId === payment.id"
                                        @click="printReceipt(payment)"
                                    >
                                        <span v-if="printingPaymentId === payment.id" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                                        <i v-else class="bi bi-printer me-1" aria-hidden="true"></i>
                                        {{ printingPaymentId === payment.id ? 'Preparing...' : 'Print receipt' }}
                                    </button>
                                </td>
                            </tr>
                        </tbody>
                        <tbody v-else>
                            <tr><td colspan="8" class="table-empty">No payments have been recorded for this fee.</td></tr>
                        </tbody>
                    </table>
                </div>
            </section>

            <section v-if="remainingAmount > 0" class="card payment-form-card">
                <div class="card-body p-3 p-lg-4">
                    <h2 class="h5 mb-1">Record a payment</h2>
                    <p class="text-secondary small mb-4">The amount cannot exceed the remaining balance of {{ formatMoney(remainingAmount) }}.</p>
                    <form ref="paymentFormElement" class="needs-validation" :class="{ 'was-validated': paymentValidated }" novalidate @submit.prevent="recordPayment">
                        <div class="row g-3">
                            <div class="col-12 col-md-6">
                                <label class="form-label" for="payment-receipt">Receipt number <span class="text-danger">*</span></label>
                                <input id="payment-receipt" v-model.trim="payment.receipt_number" class="form-control" type="text" maxlength="60" required>
                                <div class="invalid-feedback">Enter a unique receipt number (maximum 60 characters).</div>
                            </div>
                            <div class="col-12 col-md-6">
                                <label class="form-label" for="payment-amount">Payment amount <span class="text-danger">*</span></label>
                                <input id="payment-amount" v-model.trim="payment.amount" class="form-control" type="number" min="0.01" :max="remainingAmount" step="0.01" inputmode="decimal" required>
                                <div class="invalid-feedback">Enter an amount above zero, no greater than the outstanding balance.</div>
                            </div>
                            <div class="col-12 col-md-6">
                                <label class="form-label" for="payment-date">Payment date <span class="text-danger">*</span></label>
                                <input id="payment-date" v-model="payment.payment_date" class="form-control" type="date" required>
                                <div class="invalid-feedback">Choose a payment date.</div>
                            </div>
                            <div class="col-12 col-md-6">
                                <label class="form-label" for="payment-method">Payment method <span class="text-danger">*</span></label>
                                <input id="payment-method" v-model.trim="payment.payment_method" class="form-control" type="text" maxlength="40" required>
                                <div class="invalid-feedback">Enter a payment method (maximum 40 characters).</div>
                            </div>
                            <div class="col-12 col-md-6">
                                <label class="form-label" for="payment-reference">Transaction reference</label>
                                <input id="payment-reference" v-model.trim="payment.transaction_reference" class="form-control" type="text" maxlength="120">
                            </div>
                            <div class="col-12">
                                <label class="form-label" for="payment-notes">Notes</label>
                                <textarea id="payment-notes" v-model.trim="payment.notes" class="form-control" rows="2"></textarea>
                            </div>
                        </div>
                        <div class="d-flex justify-content-end mt-4">
                            <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="recordingPayment">
                                <span v-if="recordingPayment" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                {{ recordingPayment ? 'Recording...' : 'Record payment' }}
                            </button>
                        </div>
                    </form>
                </div>
            </section>
            <div v-else class="alert alert-success" role="status">This fee has no remaining balance.</div>
        </template>

        <div v-if="paymentError" class="alert alert-danger" role="alert">{{ paymentError }}</div>

        <section v-if="selectedReceipt && fee" class="receipt-preview" aria-label="Hostel payment receipt preview">
            <div class="receipt-screen-actions">
                <div>
                    <strong>Receipt preview</strong>
                    <span>Print or save a copy as PDF.</span>
                </div>
                <div class="d-flex flex-wrap gap-2">
                    <button class="btn btn-primary btn-sm" type="button" @click="printReceipt(selectedReceipt)">
                        <i class="bi bi-printer me-1" aria-hidden="true"></i>Print receipt
                    </button>
                    <button class="btn btn-outline-secondary btn-sm" type="button" @click="closeReceiptPreview">Close preview</button>
                </div>
            </div>

            <article class="receipt-paper">
                <span class="receipt-watermark" aria-hidden="true">{{ receiptStatus }}</span>
                <header class="receipt-hero">
                    <div class="receipt-hero-top">
                        <div class="receipt-school">
                            <span class="receipt-school-icon" aria-hidden="true"><i class="bi bi-buildings"></i></span>
                            <div>
                                <span class="receipt-kicker">STUDENT ACCOUNTS</span>
                                <h1>School Management System</h1>
                            </div>
                        </div>
                        <div class="receipt-status" :class="`receipt-status--${fee.status}`">
                            <span>Payment status</span>
                            <strong>{{ receiptStatus }}</strong>
                        </div>
                    </div>
                    <div class="receipt-hero-bottom">
                        <div>
                            <span class="receipt-kicker">OFFICIAL PAYMENT DOCUMENT</span>
                            <h2>HOSTEL FEE PAYMENT RECEIPT</h2>
                        </div>
                        <div class="receipt-number">
                            <span>RECEIPT NO.</span>
                            <strong>{{ selectedReceipt.receipt_number || '—' }}</strong>
                        </div>
                    </div>
                </header>

                <div class="receipt-content">
                    <section class="receipt-panel">
                        <header class="receipt-panel-heading">
                            <span class="receipt-section-icon" aria-hidden="true"><i class="bi bi-person-vcard"></i></span>
                            <div>
                                <h3>Student & accommodation</h3>
                                <p>Hostel assignment details</p>
                            </div>
                        </header>
                        <div class="receipt-student-grid">
                            <div><span class="receipt-label">Student name</span><strong>{{ studentName }}</strong></div>
                            <div><span class="receipt-label">Student ID</span><strong>{{ fee.allocation?.student?.id ?? fee.allocation?.student_id ?? '—' }}</strong></div>
                            <div><span class="receipt-label">Admission number</span><strong>Not included in payment record</strong></div>
                            <div><span class="receipt-label">Class / session</span><strong>Not included in payment record</strong></div>
                            <div><span class="receipt-label">Hostel</span><strong>{{ allocation?.bed?.room?.floor?.hostel?.name || '—' }}</strong></div>
                            <div><span class="receipt-label">Room / bed</span><strong>{{ allocation?.bed?.room?.room_number || '—' }} / {{ allocation?.bed?.bed_number || '—' }}</strong></div>
                        </div>
                    </section>

                    <section class="receipt-summary" aria-label="Payment summary">
                        <div class="receipt-summary-card">
                            <span>Total fee</span>
                            <strong>{{ formatMoney(fee.amount) }}</strong>
                        </div>
                        <div class="receipt-summary-card">
                            <span>Previously paid</span>
                            <strong>{{ formatMoney(previousPaidCents / 100) }}</strong>
                        </div>
                        <div class="receipt-summary-card receipt-summary-card--current">
                            <span><i class="bi bi-check2-circle me-1" aria-hidden="true"></i>Current payment</span>
                            <strong>{{ formatMoney(selectedReceipt.amount) }}</strong>
                        </div>
                        <div class="receipt-summary-card">
                            <span>Remaining due</span>
                            <strong>{{ formatMoney(remainingAfterPaymentCents / 100) }}</strong>
                        </div>
                    </section>

                    <section class="receipt-block">
                        <header class="receipt-block-heading">
                            <span class="receipt-section-icon receipt-section-icon--teal" aria-hidden="true"><i class="bi bi-journal-check"></i></span>
                            <h3>Fee information</h3>
                        </header>
                        <table class="receipt-fee-table">
                            <thead>
                                <tr>
                                    <th>Fee description</th>
                                    <th>Fee month</th>
                                    <th>Fee year</th>
                                    <th class="text-end">Amount</th>
                                </tr>
                            </thead>
                            <tbody>
                                <tr>
                                    <td>Hostel fee</td>
                                    <td>{{ billingMonthName }}</td>
                                    <td>{{ billingYear }}</td>
                                    <td class="text-end">{{ formatMoney(fee.amount) }}</td>
                                </tr>
                            </tbody>
                        </table>
                    </section>

                    <section class="receipt-block">
                        <header class="receipt-block-heading">
                            <span class="receipt-section-icon receipt-section-icon--teal" aria-hidden="true"><i class="bi bi-credit-card-2-front"></i></span>
                            <h3>Payment information</h3>
                        </header>
                        <div class="receipt-payment-grid">
                            <div><span class="receipt-label">Payment date</span><strong>{{ formatDate(selectedReceipt.payment_date) }}</strong></div>
                            <div><span class="receipt-label">Payment method</span><strong>{{ selectedReceipt.payment_method || '—' }}</strong></div>
                            <div><span class="receipt-label">Transaction ID</span><strong>{{ selectedReceipt.transaction_reference || '—' }}</strong></div>
                            <div><span class="receipt-label">Received by</span><strong>{{ receiverName(selectedReceipt) }}</strong></div>
                        </div>
                    </section>

                    <p v-if="selectedReceipt.notes" class="receipt-notes"><strong>Payment note:</strong> {{ selectedReceipt.notes }}</p>

                    <footer class="receipt-footer">
                        <div class="receipt-signatures">
                            <div class="receipt-signature"><span></span><strong>Authorized signature</strong></div>
                            <div class="receipt-signature"><span></span><strong>Accountant signature</strong></div>
                        </div>
                        <p class="receipt-thanks">Thank you. Please keep this receipt for your records.</p>
                        <div class="receipt-footer-brand">SCHOOL MANAGEMENT SYSTEM <span>·</span> HOSTEL ACCOUNTS</div>
                    </footer>
                </div>
            </article>
        </section>
    </section>
</template>

<script setup>
import { computed, nextTick, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const fee = ref(null)
const allocation = ref(null)
const loading = ref(false)
const recordingPayment = ref(false)
const printingPaymentId = ref(null)
const paymentValidated = ref(false)
const errorMessage = ref('')
const allocationError = ref('')
const paymentError = ref('')
const successMessage = ref('')
const paymentFormElement = ref(null)
const payment = ref(initialPayment())
const selectedReceipt = ref(null)

const payments = computed(() => Array.isArray(fee.value?.payments) ? fee.value.payments : [])
const studentName = computed(() => fee.value?.allocation?.student?.name || `Student #${fee.value?.allocation?.student_id ?? '—'}`)
const billingMonth = computed(() => formatBillingMonth(fee.value?.billing_month))
const billingMonthName = computed(() => formatBillingMonthParts(fee.value?.billing_month).month)
const billingYear = computed(() => formatBillingMonthParts(fee.value?.billing_month).year)
const receiptStatus = computed(() => statusLabel(fee.value?.status).toUpperCase())
const previousPaidCents = computed(() => {
    if (!selectedReceipt.value) return 0
    return payments.value
        .filter(paymentRow => Number(paymentRow.id) < Number(selectedReceipt.value.id))
        .reduce((total, paymentRow) => total + amountToCents(paymentRow.amount), 0)
})
const remainingAfterPaymentCents = computed(() => {
    if (!selectedReceipt.value) return 0
    return Math.max(
        amountToCents(fee.value?.amount) - previousPaidCents.value - amountToCents(selectedReceipt.value.amount),
        0
    )
})
const remainingAmount = computed(() => {
    const amount = Number(fee.value?.due_amount ?? fee.value?.remaining_amount ?? 0)
    return Number.isFinite(amount) ? Math.max(amount, 0) : 0
})

async function loadFee(id) {
    if (!id) {
        errorMessage.value = 'A hostel fee ID is required.'
        return
    }

    loading.value = true
    errorMessage.value = ''
    allocationError.value = ''
    try {
        const response = await hostelApi.hostelFee(id)
        const record = response?.data?.data
        if (!record || record.id === undefined) throw new Error('The API returned an invalid hostel fee record.')
        fee.value = record
        allocation.value = null

        const allocationId = record.hostel_allocation_id ?? record.allocation?.id
        if (allocationId) {
            try {
                const allocationResponse = await hostelApi.allocation(allocationId)
                allocation.value = allocationResponse?.data?.data || null
                if (!allocation.value) throw new Error('The API returned an invalid allocation record.')
            } catch (error) {
                allocationError.value = getHostelApiErrorMessage(error)
            }
        }
    } catch (error) {
        fee.value = null
        allocation.value = null
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function recordPayment() {
    paymentValidated.value = true
    if (!paymentFormElement.value?.reportValidity()) return

    recordingPayment.value = true
    paymentError.value = ''
    successMessage.value = ''
    try {
        const response = await hostelApi.createHostelPayment({
            hostel_fee_id: fee.value.id,
            receipt_number: payment.value.receipt_number,
            amount: payment.value.amount,
            payment_date: payment.value.payment_date,
            payment_method: payment.value.payment_method,
            transaction_reference: payment.value.transaction_reference || null,
            notes: payment.value.notes || null
        })
        successMessage.value = response?.data?.message || 'Payment recorded successfully.'
        payment.value = initialPayment()
        paymentValidated.value = false
        await loadFee(fee.value.id)
    } catch (error) {
        paymentError.value = getHostelApiErrorMessage(error)
    } finally {
        recordingPayment.value = false
    }
}

function printReceipt(paymentRow) {
    printingPaymentId.value = paymentRow.id
    paymentError.value = ''
    selectedReceipt.value = paymentRow
    nextTick(() => {
        window.print()
        printingPaymentId.value = null
    })
}

function closeReceiptPreview() {
    selectedReceipt.value = null
}

function initialPayment() {
    return {
        receipt_number: '',
        amount: '',
        payment_date: localDateToday(),
        payment_method: '',
        transaction_reference: '',
        notes: ''
    }
}

function localDateToday() {
    const date = new Date()
    date.setMinutes(date.getMinutes() - date.getTimezoneOffset())
    return date.toISOString().slice(0, 10)
}

function formatBillingMonth(value) {
    const match = String(value ?? '').match(/^(\d{4})-(\d{2})/)
    if (!match) return '—'
    const month = new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' })
        .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)))
    return `${month} ${match[1]}`
}

function formatBillingMonthParts(value) {
    const match = String(value ?? '').match(/^(\d{4})-(\d{2})/)
    if (!match) return { month: '—', year: '—' }
    return {
        month: new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' })
            .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1))),
        year: match[1]
    }
}

function amountToCents(value) {
    const amount = Number(value)
    return Number.isFinite(amount) ? Math.round(amount * 100) : 0
}

function formatDate(value) {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

function formatMoney(value) {
    const amount = Number(value)
    return Number.isFinite(amount) ? amount.toFixed(2) : '—'
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function statusClass(status) {
    if (status === 'paid') return 'status-badge--good'
    if (status === 'partial') return 'status-badge--partial'
    return 'status-badge--muted'
}

function receiverName(paymentRecord) {
    return paymentRecord.receiver?.name || paymentRecord.received_by || '—'
}

watch(() => route.params.id, loadFee, { immediate: true })
</script>

<style scoped>
.fee-show-page { max-width: 1250px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.fee-detail-card, .payment-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.detail-section-title { letter-spacing: .06em; }
.detail-list dt { color: #64748b; font-size: .85rem; font-weight: 650; padding: .55rem 0; }
.detail-list dd { border-bottom: 1px solid #edf1f6; color: #26354d; margin-bottom: 0; padding: .55rem 0; }
.payment-table { min-width: 820px; }
.payment-table thead th { background: #f8fafc; border-bottom-color: #e7edf5; color: #64748b; font-size: .72rem; letter-spacing: .04em; padding: .8rem 1rem; text-transform: uppercase; white-space: nowrap; }
.payment-table tbody td { border-bottom-color: #edf1f6; color: #34425a; padding: .85rem 1rem; }
.table-empty { color: #64748b !important; padding: 2rem 1rem !important; text-align: center; }
.form-label { color: #34425a; font-weight: 600; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 700; padding: .3rem .65rem; text-transform: capitalize; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--partial { background: #fff7ed; color: #c2410c; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
.receipt-preview { background: #f0f4f8; border: 1px solid #e2e8f0; border-radius: 1.25rem; margin: 1.5rem 0 2rem; padding: 1rem; }
.receipt-screen-actions { align-items: center; display: flex; flex-wrap: wrap; gap: 1rem; justify-content: space-between; margin: 0 auto 1rem; max-width: 860px; }
.receipt-screen-actions > div:first-child { display: flex; flex-direction: column; gap: .15rem; }
.receipt-screen-actions strong { color: #14283f; font-size: .95rem; }
.receipt-screen-actions span { color: #64748b; font-size: .8rem; }
.receipt-paper { background: #fff; border: 1px solid #dce4ec; border-radius: 1.15rem; box-shadow: 0 1.5rem 3.5rem rgba(13, 30, 52, .14); color: #172b42; font-family: Inter, "Segoe UI", Arial, sans-serif; margin: 0 auto; max-width: 860px; overflow: hidden; position: relative; }
.receipt-watermark { color: rgba(15, 41, 66, .035); font-size: 5rem; font-weight: 900; letter-spacing: .14em; pointer-events: none; position: absolute; right: -7rem; top: 52%; transform: rotate(-90deg); white-space: nowrap; z-index: 0; }
.receipt-hero { background: linear-gradient(118deg, #0d2038 0%, #142f4b 70%, #123e4b 100%); color: #fff; overflow: hidden; padding: 1.7rem 2rem 1.45rem; position: relative; }
.receipt-hero::before, .receipt-hero::after { border: 1px solid rgba(202, 241, 238, .16); content: ""; height: 17rem; position: absolute; right: -7rem; top: -11rem; transform: rotate(45deg); width: 17rem; }
.receipt-hero::before { box-shadow: 0 0 0 1.2rem rgba(202, 241, 238, .035), 0 0 0 2.4rem rgba(202, 241, 238, .025); }
.receipt-hero::after { height: 11rem; right: 2rem; top: -8rem; width: 11rem; }
.receipt-hero-top, .receipt-hero-bottom { align-items: center; display: flex; gap: 1.25rem; justify-content: space-between; position: relative; z-index: 1; }
.receipt-school { align-items: center; display: flex; gap: .85rem; min-width: 0; }
.receipt-school-icon { align-items: center; background: rgba(39, 195, 176, .16); border: 1px solid rgba(100, 230, 211, .45); border-radius: .9rem; color: #78e1d3; display: inline-flex; flex: 0 0 3rem; font-size: 1.35rem; height: 3rem; justify-content: center; }
.receipt-kicker { color: #a9ddd8; display: block; font-size: .62rem; font-weight: 800; letter-spacing: .17em; }
.receipt-school h1 { color: #fff; font-size: 1.22rem; font-weight: 700; letter-spacing: -.025em; margin: .25rem 0 0; }
.receipt-status { background: rgba(255, 255, 255, .09); border: 1px solid rgba(255, 255, 255, .2); border-radius: .8rem; display: flex; flex-direction: column; gap: .15rem; min-width: 7rem; padding: .55rem .8rem; text-align: center; }
.receipt-status span { color: #ccdae4; font-size: .59rem; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
.receipt-status strong { color: #b6f4df; font-size: .82rem; letter-spacing: .09em; }
.receipt-status--partial strong { color: #ffdc9a; }
.receipt-status--unpaid strong { color: #ffc0c5; }
.receipt-hero-bottom { align-items: flex-end; border-top: 1px solid rgba(255, 255, 255, .17); margin-top: 1.45rem; padding-top: 1.15rem; }
.receipt-hero-bottom h2 { color: #fff; font-size: 1.25rem; font-weight: 800; letter-spacing: .045em; margin: .35rem 0 0; }
.receipt-number { display: flex; flex-direction: column; gap: .25rem; max-width: 46%; text-align: right; }
.receipt-number span { color: #a9ddd8; font-size: .6rem; font-weight: 800; letter-spacing: .15em; }
.receipt-number strong { color: #fff; font-size: .92rem; overflow-wrap: anywhere; }
.receipt-content { padding: 1.5rem 2rem 1.6rem; position: relative; z-index: 1; }
.receipt-panel { background: #f5f8fa; border: 1px solid #e5ebf0; border-radius: .9rem; padding: 1rem 1.1rem; }
.receipt-panel-heading, .receipt-block-heading { align-items: center; display: flex; gap: .7rem; }
.receipt-section-icon { align-items: center; background: #e6edf4; border-radius: .65rem; color: #183a57; display: inline-flex; flex: 0 0 2.2rem; height: 2.2rem; justify-content: center; }
.receipt-section-icon--teal { background: #e5f6f3; color: #087c78; }
.receipt-panel-heading h3, .receipt-block-heading h3 { color: #142c45; font-size: .88rem; font-weight: 750; margin: 0; }
.receipt-panel-heading p { color: #758398; font-size: .7rem; margin: .15rem 0 0; }
.receipt-student-grid { display: grid; gap: .85rem 1.2rem; grid-template-columns: repeat(3, minmax(0, 1fr)); margin-top: 1.1rem; }
.receipt-student-grid > div, .receipt-payment-grid > div { display: flex; flex-direction: column; gap: .23rem; min-width: 0; }
.receipt-label { color: #78879a; font-size: .59rem; font-weight: 800; letter-spacing: .09em; text-transform: uppercase; }
.receipt-student-grid strong, .receipt-payment-grid strong { color: #203851; font-size: .8rem; font-weight: 650; overflow-wrap: anywhere; }
.receipt-summary { display: grid; gap: .65rem; grid-template-columns: repeat(4, minmax(0, 1fr)); margin: 1rem 0 1.15rem; }
.receipt-summary-card { background: #fff; border: 1px solid #e4eaf0; border-radius: .75rem; display: flex; flex-direction: column; gap: .55rem; justify-content: center; min-height: 4.55rem; padding: .7rem .8rem; }
.receipt-summary-card > span { color: #77869a; font-size: .62rem; font-weight: 750; letter-spacing: .035em; }
.receipt-summary-card > strong { color: #193550; font-size: 1.03rem; font-weight: 750; }
.receipt-summary-card--current { background: linear-gradient(135deg, #087e7b, #0b625f); border-color: #087e7b; box-shadow: 0 .5rem 1rem rgba(8, 126, 123, .16); }
.receipt-summary-card--current > span, .receipt-summary-card--current > strong { color: #fff; }
.receipt-summary-card--current > strong { font-size: 1.35rem; }
.receipt-block { margin-top: 1.2rem; }
.receipt-block-heading { border-bottom: 1px solid #e8edf2; margin-bottom: .45rem; padding-bottom: .6rem; }
.receipt-block-heading .receipt-section-icon { flex-basis: 1.9rem; height: 1.9rem; }
.receipt-fee-table { border-collapse: collapse; table-layout: fixed; width: 100%; }
.receipt-fee-table th { color: #78879a; font-size: .59rem; font-weight: 800; letter-spacing: .085em; padding: .6rem .45rem; text-align: left; text-transform: uppercase; }
.receipt-fee-table td { border-top: 1px solid #edf1f4; color: #203851; font-size: .78rem; font-weight: 600; padding: .75rem .45rem; overflow-wrap: anywhere; }
.receipt-fee-table th:first-child, .receipt-fee-table td:first-child { padding-left: .1rem; width: 40%; }
.receipt-payment-grid { display: grid; gap: .7rem; grid-template-columns: repeat(4, minmax(0, 1fr)); padding: .3rem 0 .15rem; }
.receipt-notes { background: #f6f8fa; border-left: 3px solid #0d958a; border-radius: 0 .5rem .5rem 0; color: #44566b; font-size: .75rem; margin: 1rem 0 0; padding: .65rem .8rem; overflow-wrap: anywhere; }
.receipt-footer { border-top: 1px solid #e5ebf0; margin-top: 1.15rem; padding-top: 1rem; text-align: center; }
.receipt-signatures { display: flex; gap: 3rem; justify-content: space-between; margin: .5rem 1.1rem 0; }
.receipt-signature { display: flex; flex: 1; flex-direction: column; gap: .4rem; max-width: 15rem; }
.receipt-signature span { border-bottom: 1px solid #9ba8b5; height: 1.65rem; }
.receipt-signature strong { color: #52657a; font-size: .65rem; font-weight: 700; }
.receipt-thanks { color: #177d79; font-size: .78rem; font-weight: 700; margin: 1.05rem 0 .55rem; }
.receipt-footer-brand { color: #8592a1; font-size: .55rem; font-weight: 800; letter-spacing: .13em; }
.receipt-footer-brand span { color: #19a99c; padding: 0 .25rem; }

@media (max-width: 700px) {
    .receipt-preview { padding: .55rem; }
    .receipt-hero { padding: 1.25rem 1rem 1rem; }
    .receipt-content { padding: 1rem; }
    .receipt-school h1 { font-size: 1rem; }
    .receipt-hero-bottom h2 { font-size: 1.02rem; }
    .receipt-summary { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .receipt-student-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    .receipt-payment-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}

@media (max-width: 420px) {
    .receipt-hero-top { align-items: flex-start; }
    .receipt-status { min-width: 5.5rem; padding: .45rem; }
    .receipt-school-icon { flex-basis: 2.45rem; height: 2.45rem; }
    .receipt-school { gap: .55rem; }
    .receipt-hero-bottom { align-items: flex-start; flex-direction: column; }
    .receipt-number { max-width: 100%; text-align: left; }
    .receipt-student-grid { grid-template-columns: 1fr 1fr; }
    .receipt-fee-table th, .receipt-fee-table td { font-size: .68rem; padding-left: .25rem; padding-right: .25rem; }
    .receipt-fee-table th:first-child, .receipt-fee-table td:first-child { width: 34%; }
    .receipt-signatures { gap: 1.25rem; margin-left: 0; margin-right: 0; }
}

@page {
    size: A4 portrait;
    margin: 9mm;
}

@media print {
    :global(html), :global(body), :global(#app) {
        background: #fff !important;
        height: auto !important;
        margin: 0 !important;
        min-height: 0 !important;
        padding: 0 !important;
    }
    :global(body *) {
        visibility: hidden !important;
    }
    .receipt-preview, .receipt-preview * {
        visibility: visible !important;
    }
    .receipt-preview {
        background: #fff !important;
        border: 0 !important;
        display: block !important;
        inset: 0;
        margin: 0 !important;
        padding: 0 !important;
        position: fixed !important;
        width: 100% !important;
        z-index: 99999 !important;
    }
    .receipt-screen-actions { display: none !important; }
    .receipt-paper {
        border: 0 !important;
        border-radius: 0 !important;
        box-shadow: none !important;
        margin: 0;
        max-width: none !important;
        overflow: visible;
        width: 100%;
    }
    .receipt-hero {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
        padding: 7mm 8mm 6mm;
    }
    .receipt-hero-bottom { margin-top: 5mm; padding-top: 4mm; }
    .receipt-content { padding: 6mm 8mm 4mm; }
    .receipt-panel, .receipt-summary, .receipt-block, .receipt-footer, .receipt-signatures {
        break-inside: avoid;
        page-break-inside: avoid;
    }
    .receipt-panel, .receipt-summary-card, .receipt-section-icon, .receipt-status, .receipt-notes {
        -webkit-print-color-adjust: exact;
        print-color-adjust: exact;
    }
    .receipt-footer { margin-top: 5mm; }
    .receipt-signature span { height: 1.2rem; }
    .receipt-thanks { margin-top: 4mm; }
    .receipt-watermark { color: rgba(15, 41, 66, .025); }
}
</style>

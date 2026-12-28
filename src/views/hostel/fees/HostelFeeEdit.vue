<template>
    <section class="container-fluid py-4 fee-form-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Edit hostel fee</h1>
                <p class="text-secondary mb-0">Update the fee due date.</p>
            </div>
            <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelFeeShow', params: { id: route.params.id } }">
                <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to fee
            </RouterLink>
        </header>

        <div class="alert alert-info" role="note">The fee API only accepts <code>due_date</code> for updates. Amount, billing month, paid amount, and status are managed by the backend and payment records.</div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadFee">Try again</button>
        </div>

        <div v-if="loading" class="card fee-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading hostel fee...
            </div>
        </div>

        <form v-else-if="fee" ref="formElement" class="card fee-form-card needs-validation" :class="{ 'was-validated': validated }" novalidate @submit.prevent="save">
            <div class="card-body p-3 p-lg-4">
                <h2 class="h5 mb-3">Fee #{{ fee.id }}</h2>
                <div class="fee-summary row g-3 mb-4">
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Student</span>
                        <strong>{{ studentName }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Student ID</span>
                        <strong>{{ fee.allocation?.student?.id ?? fee.allocation?.student_id ?? '—' }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Billing month</span>
                        <strong>{{ billingMonth }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Fee amount</span>
                        <strong>{{ formatMoney(fee.amount) }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Paid / due</span>
                        <strong>{{ formatMoney(fee.paid_amount) }} / {{ formatMoney(fee.due_amount ?? fee.remaining_amount) }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Status</span>
                        <span class="status-badge" :class="statusClass(fee.status)">{{ statusLabel(fee.status) }}</span>
                    </div>
                </div>

                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="fee-due-date">Due date <span class="text-danger">*</span></label>
                        <input id="fee-due-date" v-model="dueDate" class="form-control" type="date" required>
                        <div class="invalid-feedback">Select a valid fee due date.</div>
                    </div>
                </div>
            </div>
            <div class="card-footer bg-white d-flex flex-wrap justify-content-end gap-2 p-3 p-lg-4">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelFeeShow', params: { id: fee.id } }">Cancel</RouterLink>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Saving...' : 'Save due date' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const router = useRouter()
const fee = ref(null)
const formElement = ref(null)
const dueDate = ref('')
const loading = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')

const studentName = computed(() => fee.value?.allocation?.student?.name || `Student #${fee.value?.allocation?.student_id ?? '—'}`)
const billingMonth = computed(() => formatBillingMonth(fee.value?.billing_month))

async function loadFee() {
    loading.value = true
    errorMessage.value = ''
    try {
        const response = await hostelApi.hostelFee(route.params.id)
        const record = response?.data?.data
        if (!record || record.id === undefined) throw new Error('The API returned an invalid hostel fee record.')
        fee.value = record
        dueDate.value = String(record.due_date || '').slice(0, 10)
    } catch (error) {
        fee.value = null
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function save() {
    validated.value = true
    if (!formElement.value?.reportValidity()) return

    saving.value = true
    errorMessage.value = ''
    try {
        await hostelApi.updateHostelFee(fee.value.id, { due_date: dueDate.value })
        await router.push({ name: 'HostelFeesIndex', query: { success: 'updated' } })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        saving.value = false
    }
}

function formatBillingMonth(value) {
    const match = String(value ?? '').match(/^(\d{4})-(\d{2})/)
    if (!match) return '—'
    const month = new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' })
        .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)))
    return `${month} ${match[1]}`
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

onMounted(loadFee)
</script>

<style scoped>
.fee-form-page { max-width: 1050px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.fee-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
.fee-summary { background: #f8fafc; border: 1px solid #edf1f6; border-radius: .75rem; margin-left: 0; margin-right: 0; padding: 1rem; }
.fee-summary > div { display: flex; flex-direction: column; gap: .3rem; }
.summary-label { color: #64748b; font-size: .75rem; font-weight: 700; text-transform: uppercase; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 650; padding: .3rem .65rem; text-transform: capitalize; width: fit-content; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--partial { background: #fff7ed; color: #c2410c; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
</style>

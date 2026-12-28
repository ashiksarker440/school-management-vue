<template>
    <section class="container-fluid py-4 fee-form-page">
        <header class="mb-4">
            <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
            <h1 class="h3 mb-1">Create hostel fee</h1>
            <p class="text-secondary mb-0">Create a monthly fee from an existing student allocation.</p>
        </header>

        <div class="alert alert-info" role="note">
            Fee amount is copied from the allocation's monthly fee. The API calculates paid amount and payment status;
            only the allocation, billing month, and due date are submitted. Duplicate fees for the same allocation and month
            are rejected by the backend.
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadAllocations">Try again</button>
        </div>

        <div v-if="loading" class="card fee-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading student allocations...
            </div>
        </div>

        <form v-else ref="formElement" class="card fee-form-card needs-validation" :class="{ 'was-validated': validated }" novalidate @submit.prevent="save">
            <div class="card-body p-3 p-lg-4">
                <h2 class="h5 mb-1">Fee information</h2>
                <p class="text-secondary small mb-4">The API will use the allocation’s current monthly fee amount.</p>

                <div class="row g-3">
                    <div class="col-12">
                        <label class="form-label" for="fee-allocation">Student allocation <span class="text-danger">*</span></label>
                        <select id="fee-allocation" v-model="form.hostel_allocation_id" class="form-select" :disabled="!allocations.length" required @change="handleAllocationChange">
                            <option disabled value="">{{ allocations.length ? 'Select an allocation' : 'No eligible allocations available' }}</option>
                            <option v-for="allocation in allocations" :key="allocation.id" :value="String(allocation.id)">
                                {{ allocationLabel(allocation) }}
                            </option>
                        </select>
                        <div class="invalid-feedback">Select an eligible student allocation.</div>
                        <small v-if="!allocations.length" class="form-text text-secondary">Only allocations not marked cancelled can receive a fee.</small>
                    </div>

                    <div v-if="selectedAllocation" class="col-12">
                        <div class="allocation-summary row g-3">
                            <div class="col-12 col-md-6">
                                <span class="summary-label">Student</span>
                                <strong>{{ studentName(selectedAllocation) }}</strong>
                            </div>
                            <div class="col-12 col-md-6">
                                <span class="summary-label">Hostel / room / bed</span>
                                <strong>{{ locationLabel(selectedAllocation) }}</strong>
                            </div>
                            <div class="col-12 col-md-6">
                                <span class="summary-label">Allocation status</span>
                                <strong class="text-capitalize">{{ statusLabel(selectedAllocation.status) }}</strong>
                            </div>
                            <div class="col-12 col-md-6">
                                <span class="summary-label">Monthly fee amount</span>
                                <strong>{{ formatMoney(selectedAllocation.monthly_fee) }}</strong>
                            </div>
                        </div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="fee-billing-month">Billing month <span class="text-danger">*</span></label>
                        <input id="fee-billing-month" v-model="form.billing_month" class="form-control" type="month" required>
                        <div class="invalid-feedback">Select the fee billing month.</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="fee-due-date">Due date <span class="text-danger">*</span></label>
                        <input id="fee-due-date" v-model="form.due_date" class="form-control" type="date" required>
                        <div class="invalid-feedback">Select the payment due date.</div>
                    </div>
                </div>
            </div>
            <div class="card-footer bg-white d-flex flex-wrap justify-content-end gap-2 p-3 p-lg-4">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelFeesIndex' }">Cancel</RouterLink>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving || !allocations.length">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Creating fee...' : 'Create fee' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { fetchAllPages, getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const router = useRouter()
const formElement = ref(null)
const allocations = ref([])
const loading = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')
const form = ref({
    hostel_allocation_id: '',
    billing_month: currentMonth(),
    due_date: ''
})

const selectedAllocation = computed(() => allocations.value.find((allocation) => (
    String(allocation.id) === form.value.hostel_allocation_id
)) || null)

async function loadAllocations() {
    loading.value = true
    errorMessage.value = ''
    try {
        const records = await fetchAllPages(hostelApi.allocations)
        allocations.value = records.filter((allocation) => allocation.status !== 'cancelled')
    } catch (error) {
        allocations.value = []
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

function handleAllocationChange() {
    errorMessage.value = ''
}

async function save() {
    validated.value = true
    if (!formElement.value?.reportValidity()) return
    if (!form.value.hostel_allocation_id || !form.value.billing_month || !form.value.due_date) {
        errorMessage.value = 'Select an allocation, billing month, and due date.'
        return
    }

    const [year, month] = form.value.billing_month.split('-')
    if (!year || !month) {
        errorMessage.value = 'Select a valid billing month.'
        return
    }

    saving.value = true
    errorMessage.value = ''
    try {
        await hostelApi.createHostelFee({
            hostel_allocation_id: Number(form.value.hostel_allocation_id),
            billing_month: `${year}-${month}-01`,
            due_date: form.value.due_date
        })
        await router.push({ name: 'HostelFeesIndex', query: { success: 'created' } })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        saving.value = false
    }
}

function allocationLabel(allocation) {
    return `${studentName(allocation)} · ${locationLabel(allocation)} · ${formatMoney(allocation.monthly_fee)} (${statusLabel(allocation.status)})`
}

function studentName(allocation) {
    return allocation.student?.name || `Student #${allocation.student_id ?? '—'}`
}

function locationLabel(allocation) {
    const bed = allocation.bed
    return `${bed?.room?.floor?.hostel?.name || 'Hostel —'} / Room ${bed?.room?.room_number || '—'} / Bed ${bed?.bed_number || '—'}`
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function formatMoney(value) {
    const amount = Number(value)
    return Number.isFinite(amount) ? amount.toFixed(2) : '—'
}

function currentMonth() {
    const now = new Date()
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

onMounted(loadAllocations)
</script>

<style scoped>
.fee-form-page { max-width: 1050px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.fee-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
.allocation-summary { background: #f8fafc; border: 1px solid #edf1f6; border-radius: .75rem; margin-left: 0; margin-right: 0; padding: 1rem; }
.allocation-summary > div { display: flex; flex-direction: column; gap: .3rem; }
.summary-label { color: #64748b; font-size: .75rem; font-weight: 700; text-transform: uppercase; }
</style>

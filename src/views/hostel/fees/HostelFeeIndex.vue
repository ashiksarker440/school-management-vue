<template>
    <section class="container-fluid py-4 hostel-fee-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Hostel Fees</h1>
                <p class="text-secondary mb-0">Manage monthly charges, balances, and fee generation.</p>
            </div>
            <RouterLink class="btn btn-primary d-inline-flex align-items-center gap-2" :to="{ name: 'HostelFeeCreate' }">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                Add fee
            </RouterLink>
        </header>

        <div v-if="successMessage" class="alert alert-success alert-dismissible" role="status">
            {{ successMessage }}
            <button type="button" class="btn-close" aria-label="Dismiss" @click="successMessage = ''"></button>
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="feesLoading" @click="loadFees">Try again</button>
        </div>

        <section class="card generation-card mb-4">
            <div class="card-body p-3 p-lg-4">
                <div class="row g-3 align-items-end">
                    <div class="col-12 col-lg">
                        <div class="d-flex align-items-start gap-3">
                            <span class="section-icon"><i class="bi bi-calendar2-plus" aria-hidden="true"></i></span>
                            <div>
                                <h2 class="h5 mb-1">Generate monthly fees</h2>
                                <p class="text-secondary small mb-0">Creates fees for eligible allocations. Existing allocation/month fees are skipped by the API.</p>
                            </div>
                        </div>
                    </div>
                    <div class="col-12 col-sm-6 col-lg-3">
                        <label class="form-label small" for="generation-month">Billing month</label>
                        <input id="generation-month" v-model="generation.billing_month" class="form-control" type="month" required>
                    </div>
                    <div class="col-12 col-sm-6 col-lg-3">
                        <label class="form-label small" for="generation-due-date">Due date</label>
                        <input id="generation-due-date" v-model="generation.due_date" class="form-control" type="date" required>
                    </div>
                    <div class="col-12 col-lg-auto">
                        <button class="btn btn-primary d-inline-flex align-items-center gap-2 w-100" type="button" :disabled="generating || !generation.billing_month || !generation.due_date" @click="generateFees">
                            <span v-if="generating" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                            {{ generating ? 'Generating...' : 'Generate fees' }}
                        </button>
                    </div>
                </div>
                <p v-if="generationResult" class="small text-success mt-3 mb-0" role="status">{{ generationResult }}</p>
            </div>
        </section>

        <section class="card fee-card">
            <div class="card-header bg-white border-0 p-3 p-lg-4">
                <div class="row g-3 align-items-end">
                    <div class="col-12 col-lg">
                        <h2 class="h5 mb-1">Fee records</h2>
                        <p class="text-secondary small mb-0">{{ filteredFees.length }} fee{{ filteredFees.length === 1 ? '' : 's' }} found</p>
                    </div>
                    <div class="col-12 col-md-8 col-lg-5">
                        <label class="visually-hidden" for="fee-search">Search fees</label>
                        <div class="input-group">
                            <span class="input-group-text bg-white"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input id="fee-search" v-model.trim="search" class="form-control" type="search" placeholder="Search student, hostel, room or bed">
                            <button v-if="search" class="btn btn-outline-secondary" type="button" @click="search = ''">Clear</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 fee-table">
                    <thead>
                        <tr>
                            <th scope="col">Student</th>
                            <th scope="col">Hostel / Room / Bed</th>
                            <th scope="col">Fee month</th>
                            <th scope="col">Fee year</th>
                            <th scope="col">Fee amount</th>
                            <th scope="col">Paid</th>
                            <th scope="col">Due</th>
                            <th scope="col">Payment status</th>
                            <th scope="col" class="text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody v-if="pageFees.length">
                        <tr v-for="fee in pageFees" :key="fee.id">
                            <td>
                                <strong class="d-block">{{ studentName(fee) }}</strong>
                                <small class="text-secondary">Student ID: {{ fee.allocation?.student?.id ?? fee.allocation?.student_id ?? '—' }}</small>
                            </td>
                            <td>
                                <span class="d-block">{{ fee.allocation?.bed?.room?.floor?.hostel?.name || '—' }}</span>
                                <small class="text-secondary">
                                    Room {{ fee.allocation?.bed?.room?.room_number || '—' }}
                                    · Bed {{ fee.allocation?.bed?.bed_number || '—' }}
                                </small>
                            </td>
                            <td>{{ feeMonthName(fee.billing_month) }}</td>
                            <td>{{ feeYear(fee.billing_month) }}</td>
                            <td>{{ formatMoney(fee.amount) }}</td>
                            <td>{{ formatMoney(fee.paid_amount) }}</td>
                            <td>{{ formatMoney(fee.due_amount ?? fee.remaining_amount) }}</td>
                            <td><span class="status-badge" :class="statusClass(fee.status)">{{ statusLabel(fee.status) }}</span></td>
                            <td>
                                <div class="d-flex justify-content-end gap-1">
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: 'HostelFeeShow', params: { id: fee.id } }" :aria-label="`View fee ${fee.id}`" title="View details">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </RouterLink>
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: 'HostelFeeEdit', params: { id: fee.id } }" :aria-label="`Edit fee ${fee.id}`" title="Edit due date">
                                        <i class="bi bi-pencil" aria-hidden="true"></i>
                                    </RouterLink>
                                    <button class="btn btn-sm btn-light action-button action-button--danger" type="button" :disabled="deletingId === fee.id" :aria-label="`Delete fee ${fee.id}`" title="Delete fee" @click="deleteFee(fee)">
                                        <span v-if="deletingId === fee.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                        <i v-else class="bi bi-trash3" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                    <tbody v-else>
                        <tr>
                            <td colspan="9" class="table-empty">
                                <span v-if="feesLoading"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Loading hostel fees...</span>
                                <span v-else-if="errorMessage">Fee records are unavailable until the API request succeeds.</span>
                                <span v-else-if="search">No fees match your search.</span>
                                <span v-else>No hostel fees have been recorded.</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <footer class="card-footer bg-white border-0 d-flex justify-content-between align-items-center gap-3 px-3 px-lg-4 py-3">
                <span class="small text-secondary">Page {{ page }} of {{ pageCount }}</span>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="feesLoading || page <= 1" @click="page -= 1">Previous</button>
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="feesLoading || page >= pageCount" @click="page += 1">Next</button>
                </div>
            </footer>
        </section>
    </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { fetchAllPages, getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const fees = ref([])
const feesLoading = ref(false)
const generating = ref(false)
const deletingId = ref(null)
const errorMessage = ref('')
const successMessage = ref('')
const generationResult = ref('')
const search = ref('')
const page = ref(1)
const pageSize = 10
const today = new Date()
const generation = ref({
    billing_month: `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`,
    due_date: ''
})

const filteredFees = computed(() => {
    const query = search.value.toLowerCase()
    if (!query) return fees.value

    return fees.value.filter((fee) => [
        studentName(fee),
        fee.allocation?.student?.id,
        fee.allocation?.student_id,
        fee.allocation?.bed?.room?.floor?.hostel?.name,
        fee.allocation?.bed?.room?.room_number,
        fee.allocation?.bed?.bed_number,
        fee.billing_month,
        fee.status
    ].some((value) => String(value ?? '').toLowerCase().includes(query)))
})

const pageCount = computed(() => Math.max(1, Math.ceil(filteredFees.value.length / pageSize)))
const pageFees = computed(() => filteredFees.value.slice((page.value - 1) * pageSize, page.value * pageSize))

async function loadFees() {
    feesLoading.value = true
    errorMessage.value = ''
    try {
        fees.value = await fetchAllPages(hostelApi.hostelFees)
        page.value = 1
    } catch (error) {
        fees.value = []
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        feesLoading.value = false
    }
}

async function generateFees() {
    if (!generation.value.billing_month || !generation.value.due_date) return
    const [year, month] = generation.value.billing_month.split('-')
    if (!year || !month) {
        errorMessage.value = 'Select a valid billing month.'
        return
    }
    if (!window.confirm(`Generate hostel fees for ${feeMonthName(`${generation.value.billing_month}-01`)} ${year}? Existing fees for the month will be skipped.`)) return

    generating.value = true
    errorMessage.value = ''
    successMessage.value = ''
    generationResult.value = ''
    try {
        const response = await hostelApi.generateMonthlyHostelFees({
            billing_month: `${year}-${month}-01`,
            due_date: generation.value.due_date
        })
        const result = response?.data?.data
        if (!result || typeof result.created_count !== 'number' || typeof result.already_existed_count !== 'number') {
            throw new Error('The fee generation API returned an invalid response.')
        }
        generationResult.value = `${result.created_count} fee${result.created_count === 1 ? '' : 's'} created; ${result.already_existed_count} existing fee${result.already_existed_count === 1 ? '' : 's'} skipped.`
        successMessage.value = response?.data?.message || 'Monthly hostel fees generated successfully.'
        await loadFees()
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        generating.value = false
    }
}

async function deleteFee(fee) {
    if (!window.confirm(`Delete fee record #${fee.id}? Fees with payment history cannot be deleted.`)) return

    deletingId.value = fee.id
    errorMessage.value = ''
    successMessage.value = ''
    try {
        await hostelApi.deleteHostelFee(fee.id)
        successMessage.value = 'Hostel fee deleted successfully.'
        await loadFees()
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        deletingId.value = null
    }
}

function studentName(fee) {
    return fee.allocation?.student?.name || `Student #${fee.allocation?.student_id ?? '—'}`
}

function feeMonthName(value) {
    const match = String(value ?? '').match(/^(\d{4})-(\d{2})/)
    if (!match) return '—'
    return new Intl.DateTimeFormat(undefined, { month: 'long', timeZone: 'UTC' })
        .format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, 1)))
}

function feeYear(value) {
    const match = String(value ?? '').match(/^(\d{4})/)
    return match?.[1] || '—'
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function statusClass(status) {
    if (status === 'paid') return 'status-badge--good'
    if (status === 'partial') return 'status-badge--partial'
    return 'status-badge--muted'
}

function formatMoney(value) {
    const amount = Number(value)
    return Number.isFinite(amount) ? amount.toFixed(2) : '—'
}

watch(search, () => {
    page.value = 1
})

onMounted(() => {
    if (route.query.success === 'created') successMessage.value = 'Hostel fee created successfully.'
    if (route.query.success === 'updated') successMessage.value = 'Hostel fee updated successfully.'
    loadFees()
})
</script>

<style scoped>
.hostel-fee-page { max-width: 1800px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.generation-card, .fee-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.fee-card { overflow: hidden; }
.section-icon { align-items: center; background: #eff6ff; border-radius: .75rem; color: #2563eb; display: inline-flex; flex: 0 0 2.5rem; height: 2.5rem; justify-content: center; }
.fee-table { min-width: 1080px; }
.fee-table thead th { background: #f8fafc; border-bottom-color: #e7edf5; color: #64748b; font-size: .7rem; letter-spacing: .04em; padding: .8rem .75rem; text-transform: uppercase; white-space: nowrap; }
.fee-table tbody td { border-bottom-color: #edf1f6; color: #34425a; padding: .85rem .75rem; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 650; padding: .3rem .65rem; text-transform: capitalize; white-space: nowrap; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--partial { background: #fff7ed; color: #c2410c; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
.action-button { align-items: center; display: inline-flex; height: 2rem; justify-content: center; width: 2rem; }
.action-button--danger { color: #dc2626; }
.action-button--danger:hover { background: #fef2f2; color: #b91c1c; }
.table-empty { color: #64748b !important; padding: 3rem 1rem !important; text-align: center; }
</style>

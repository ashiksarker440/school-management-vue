<template>
    <section class="container-fluid py-4 allocation-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Student Allocations</h1>
                <p class="text-secondary mb-0">Review student bed assignments and check-out status.</p>
            </div>
            <RouterLink class="btn btn-primary d-inline-flex align-items-center gap-2" :to="{ name: 'HostelAllocationCreate' }">
                <i class="bi bi-person-check" aria-hidden="true"></i>
                Check in student
            </RouterLink>
        </header>

        <div class="alert alert-info" role="note">
            Creating an allocation checks the student in and marks the bed occupied. The API retains allocation history,
            so deleting an allocation is not supported.
        </div>
        <div v-if="successMessage" class="alert alert-success alert-dismissible" role="status">
            {{ successMessage }}
            <button type="button" class="btn-close" aria-label="Dismiss" @click="successMessage = ''"></button>
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadAllocations">Try again</button>
        </div>

        <section class="card allocation-card">
            <div class="card-header bg-white border-0 p-3 p-lg-4">
                <div class="row g-3 align-items-end">
                    <div class="col-12 col-lg">
                        <h2 class="h5 mb-1">Allocation directory</h2>
                        <p class="text-secondary small mb-0">{{ filteredAllocations.length }} record{{ filteredAllocations.length === 1 ? '' : 's' }} found</p>
                    </div>
                    <div class="col-12 col-md-8 col-lg-5">
                        <label class="visually-hidden" for="allocation-search">Search allocations</label>
                        <div class="input-group">
                            <span class="input-group-text bg-white"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input id="allocation-search" v-model.trim="search" class="form-control" type="search" placeholder="Search student, hostel, room or bed">
                            <button v-if="search" class="btn btn-outline-secondary" type="button" @click="search = ''">Clear</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 allocation-table">
                    <thead>
                        <tr>
                            <th scope="col">Student</th>
                            <th scope="col">Hostel / Floor</th>
                            <th scope="col">Room / Bed</th>
                            <th scope="col">Allocation date</th>
                            <th scope="col">Monthly rent</th>
                            <th scope="col">Allocation status</th>
                            <th scope="col">Check-in status</th>
                            <th scope="col" class="text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody v-if="pageAllocations.length">
                        <tr v-for="allocation in pageAllocations" :key="allocation.id">
                            <td>
                                <strong class="d-block">{{ studentName(allocation) }}</strong>
                                <small class="text-secondary">Student ID: {{ allocation.student?.id ?? allocation.student_id ?? '—' }}</small>
                            </td>
                            <td>
                                <span class="d-block">{{ allocation.bed?.room?.floor?.hostel?.name || '—' }}</span>
                                <small class="text-secondary">{{ floorName(allocation) }}</small>
                            </td>
                            <td>
                                <span class="d-block">Room {{ allocation.bed?.room?.room_number || '—' }}</span>
                                <small class="text-secondary">Bed {{ allocation.bed?.bed_number || '—' }}</small>
                            </td>
                            <td>{{ formatDate(allocation.check_in_at) }}</td>
                            <td>{{ formatMoney(allocation.monthly_fee) }}</td>
                            <td><span class="status-badge" :class="statusClass(allocation.status)">{{ statusLabel(allocation.status) }}</span></td>
                            <td>
                                <span class="status-badge" :class="allocation.status === 'active' ? 'status-badge--good' : 'status-badge--muted'">
                                    {{ allocation.status === 'active' ? 'Checked in' : allocation.check_out_at ? 'Checked out' : 'Not checked in' }}
                                </span>
                            </td>
                            <td>
                                <div class="d-flex justify-content-end gap-1">
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: 'HostelAllocationShow', params: { id: allocation.id } }" :aria-label="`View allocation ${allocation.id}`" title="View details">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </RouterLink>
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: 'HostelAllocationEdit', params: { id: allocation.id } }" :aria-label="`Edit allocation ${allocation.id}`" title="Edit">
                                        <i class="bi bi-pencil" aria-hidden="true"></i>
                                    </RouterLink>
                                    <button
                                        v-if="allocation.status === 'active'"
                                        class="btn btn-sm btn-outline-primary action-checkout"
                                        type="button"
                                        :disabled="checkingOutId === allocation.id"
                                        @click="checkOut(allocation)"
                                    >
                                        <span v-if="checkingOutId === allocation.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                        <span v-else>Check out</span>
                                    </button>
                                    <button class="btn btn-sm btn-light action-button action-button--danger" type="button" :disabled="deletingId === allocation.id" :aria-label="`Delete allocation ${allocation.id}`" title="Delete (retained by API)" @click="deleteAllocation(allocation)">
                                        <span v-if="deletingId === allocation.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                        <i v-else class="bi bi-trash3" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                    <tbody v-else>
                        <tr>
                            <td colspan="8" class="table-empty">
                                <span v-if="loading"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Loading allocations...</span>
                                <span v-else-if="errorMessage">Allocations are unavailable until the API request succeeds.</span>
                                <span v-else-if="search">No allocations match your search.</span>
                                <span v-else>No student allocations have been recorded.</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <footer class="card-footer bg-white border-0 d-flex justify-content-between align-items-center gap-3 px-3 px-lg-4 py-3">
                <span class="small text-secondary">Page {{ page }} of {{ pageCount }}</span>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="loading || page <= 1" @click="page -= 1">Previous</button>
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="loading || page >= pageCount" @click="page += 1">Next</button>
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
const allocations = ref([])
const loading = ref(false)
const checkingOutId = ref(null)
const deletingId = ref(null)
const errorMessage = ref('')
const successMessage = ref('')
const search = ref('')
const page = ref(1)
const pageSize = 10

const filteredAllocations = computed(() => {
    const query = search.value.toLowerCase()
    if (!query) return allocations.value

    return allocations.value.filter((allocation) => [
        studentName(allocation),
        allocation.student?.id,
        allocation.student_id,
        allocation.bed?.room?.floor?.hostel?.name,
        floorName(allocation),
        allocation.bed?.room?.room_number,
        allocation.bed?.bed_number
    ].some((value) => String(value ?? '').toLowerCase().includes(query)))
})

const pageCount = computed(() => Math.max(1, Math.ceil(filteredAllocations.value.length / pageSize)))
const pageAllocations = computed(() => filteredAllocations.value.slice((page.value - 1) * pageSize, page.value * pageSize))

async function loadAllocations() {
    loading.value = true
    errorMessage.value = ''

    try {
        allocations.value = await fetchAllPages(hostelApi.allocations)
        page.value = 1
    } catch (error) {
        allocations.value = []
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function checkOut(allocation) {
    if (!window.confirm(`Check out ${studentName(allocation)}? The API will record the current date and time.`)) return

    checkingOutId.value = allocation.id
    errorMessage.value = ''
    successMessage.value = ''

    try {
        await hostelApi.checkOutAllocation(allocation.id)
        successMessage.value = `${studentName(allocation)} checked out successfully.`
        await loadAllocations()
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        checkingOutId.value = null
    }
}

async function deleteAllocation(allocation) {
    if (!window.confirm('Try to delete this allocation? The backend retains allocation history and may reject this request.')) return

    deletingId.value = allocation.id
    errorMessage.value = ''
    successMessage.value = ''

    try {
        await hostelApi.deleteAllocation(allocation.id)
        successMessage.value = 'Allocation deleted.'
        await loadAllocations()
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        deletingId.value = null
    }
}

function studentName(allocation) {
    return allocation.student?.name || `Student #${allocation.student_id ?? '—'}`
}

function floorName(allocation) {
    const floor = allocation.bed?.room?.floor
    return floor?.name || (floor?.floor_number !== undefined ? `Floor ${floor.floor_number}` : '—')
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function statusClass(status) {
    return status === 'active' ? 'status-badge--good' : status === 'checked_out' ? 'status-badge--occupied' : 'status-badge--muted'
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

watch(search, () => {
    page.value = 1
})

onMounted(() => {
    if (route.query.success === 'created') successMessage.value = 'Allocation created and student checked in successfully.'
    if (route.query.success === 'updated') successMessage.value = 'Allocation updated successfully.'
    loadAllocations()
})
</script>

<style scoped>
.allocation-page { max-width: 1800px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.allocation-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); overflow: hidden; }
.allocation-table { min-width: 1120px; }
.allocation-table thead th { background: #f8fafc; border-bottom-color: #e7edf5; color: #64748b; font-size: .7rem; letter-spacing: .04em; padding: .8rem .75rem; text-transform: uppercase; white-space: nowrap; }
.allocation-table tbody td { border-bottom-color: #edf1f6; color: #34425a; padding: .85rem .75rem; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .74rem; font-weight: 650; padding: .3rem .6rem; text-transform: capitalize; white-space: nowrap; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--occupied { background: #eff6ff; color: #1d4ed8; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
.action-button { align-items: center; display: inline-flex; height: 2rem; justify-content: center; width: 2rem; }
.action-button--danger { color: #dc2626; }
.action-button--danger:hover { background: #fef2f2; color: #b91c1c; }
.action-checkout { align-items: center; display: inline-flex; font-size: .75rem; justify-content: center; min-width: 5.2rem; }
.table-empty { color: #64748b !important; padding: 3rem 1rem !important; text-align: center; }
</style>

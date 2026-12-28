<template>
    <section class="container-fluid py-4 allocation-show-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Allocation details</h1>
                <p class="text-secondary mb-0">Student, assigned bed, and check-in history.</p>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelAllocationsIndex' }">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to allocations
                </RouterLink>
                <RouterLink v-if="allocation" class="btn btn-primary" :to="{ name: 'HostelAllocationEdit', params: { id: allocation.id } }">
                    <i class="bi bi-pencil me-1" aria-hidden="true"></i>Edit allocation
                </RouterLink>
                <button v-if="allocation?.status === 'active'" class="btn btn-outline-primary" type="button" :disabled="checkingOut" @click="checkOut">
                    <span v-if="checkingOut" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                    {{ checkingOut ? 'Checking out...' : 'Check out student' }}
                </button>
            </div>
        </header>

        <div class="alert alert-info" role="note">
            New allocations are checked in immediately. The backend has no separate check-in operation for an existing allocation;
            checkout records the current date and time.
        </div>
        <div v-if="successMessage" class="alert alert-success" role="status">{{ successMessage }}</div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadAllocation(route.params.id)">Try again</button>
        </div>

        <div v-if="loading" class="card allocation-detail-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading allocation details...
            </div>
        </div>

        <template v-else-if="allocation">
            <section class="card allocation-detail-card mb-4">
                <div class="card-body p-3 p-lg-4">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-3 mb-3">
                        <div>
                            <h2 class="h4 mb-1">{{ studentName }}</h2>
                            <span class="text-secondary">Allocation #{{ allocation.id }}</span>
                            <span class="text-secondary ms-2">· Student ID {{ allocation.student?.id ?? allocation.student_id ?? '—' }}</span>
                        </div>
                        <span class="status-badge" :class="statusClass(allocation.status)">{{ statusLabel(allocation.status) }}</span>
                    </div>

                    <h3 class="h6 text-uppercase text-secondary detail-section-title">Student information</h3>
                    <dl class="row detail-list mb-4">
                        <dt class="col-12 col-md-4">Student name</dt>
                        <dd class="col-12 col-md-8">{{ studentName }}</dd>
                        <dt class="col-12 col-md-4">Student ID</dt>
                        <dd class="col-12 col-md-8">{{ allocation.student_id ?? '—' }}</dd>
                    </dl>

                    <h3 class="h6 text-uppercase text-secondary detail-section-title">Hostel and bed information</h3>
                    <dl class="row detail-list mb-4">
                        <dt class="col-12 col-md-4">Hostel</dt>
                        <dd class="col-12 col-md-8">{{ allocation.bed?.room?.floor?.hostel?.name || '—' }}</dd>
                        <dt class="col-12 col-md-4">Floor</dt>
                        <dd class="col-12 col-md-8">{{ floorName }}</dd>
                        <dt class="col-12 col-md-4">Room number</dt>
                        <dd class="col-12 col-md-8">{{ allocation.bed?.room?.room_number || '—' }}</dd>
                        <dt class="col-12 col-md-4">Bed number</dt>
                        <dd class="col-12 col-md-8">{{ allocation.bed?.bed_number || '—' }}</dd>
                    </dl>

                    <h3 class="h6 text-uppercase text-secondary detail-section-title">Allocation and stay</h3>
                    <dl class="row detail-list mb-0">
                        <dt class="col-12 col-md-4">Allocation date</dt>
                        <dd class="col-12 col-md-8">{{ formatDateTime(allocation.check_in_at) }}</dd>
                        <dt class="col-12 col-md-4">Monthly rent</dt>
                        <dd class="col-12 col-md-8">{{ formatMoney(allocation.monthly_fee) }}</dd>
                        <dt class="col-12 col-md-4">Allocation status</dt>
                        <dd class="col-12 col-md-8"><span class="status-badge" :class="statusClass(allocation.status)">{{ statusLabel(allocation.status) }}</span></dd>
                        <dt class="col-12 col-md-4">Check-in date / status</dt>
                        <dd class="col-12 col-md-8">
                            {{ formatDateTime(allocation.check_in_at) }}
                            <span class="status-badge ms-2" :class="allocation.status === 'active' ? 'status-badge--good' : 'status-badge--muted'">{{ checkInLabel }}</span>
                        </dd>
                        <dt class="col-12 col-md-4">Check-out date / status</dt>
                        <dd class="col-12 col-md-8">
                            {{ formatDateTime(allocation.check_out_at) }}
                            <span class="status-badge ms-2" :class="allocation.check_out_at ? 'status-badge--occupied' : 'status-badge--muted'">{{ allocation.check_out_at ? 'Checked out' : 'Not checked out' }}</span>
                        </dd>
                        <dt class="col-12 col-md-4">Notes</dt>
                        <dd class="col-12 col-md-8">{{ allocation.notes || '—' }}</dd>
                    </dl>
                </div>
            </section>
        </template>
    </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const allocation = ref(null)
const loading = ref(false)
const checkingOut = ref(false)
const errorMessage = ref('')
const successMessage = ref('')

const studentName = computed(() => allocation.value?.student?.name || `Student #${allocation.value?.student_id ?? '—'}`)
const floorName = computed(() => {
    const floor = allocation.value?.bed?.room?.floor
    return floor?.name || (floor?.floor_number !== undefined ? `Floor ${floor.floor_number}` : '—')
})
const checkInLabel = computed(() => allocation.value?.status === 'active' ? 'Checked in' : allocation.value?.check_out_at ? 'Stay ended' : 'Not active')

async function loadAllocation(id) {
    if (!id) {
        errorMessage.value = 'An allocation ID is required.'
        return
    }

    loading.value = true
    errorMessage.value = ''
    try {
        const response = await hostelApi.allocation(id)
        const record = response?.data?.data
        if (!record || record.id === undefined) throw new Error('The API returned an invalid allocation record.')
        allocation.value = record
    } catch (error) {
        allocation.value = null
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function checkOut() {
    if (!allocation.value || !window.confirm(`Check out ${studentName.value}? The API will record the current date and time.`)) return

    checkingOut.value = true
    errorMessage.value = ''
    successMessage.value = ''
    try {
        await hostelApi.checkOutAllocation(allocation.value.id)
        successMessage.value = 'Student checked out successfully.'
        await loadAllocation(allocation.value.id)
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        checkingOut.value = false
    }
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function statusClass(status) {
    return status === 'active' ? 'status-badge--good' : status === 'checked_out' ? 'status-badge--occupied' : 'status-badge--muted'
}

function formatDateTime(value) {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}

function formatMoney(value) {
    const amount = Number(value)
    return Number.isFinite(amount) ? amount.toFixed(2) : '—'
}

watch(() => route.params.id, loadAllocation, { immediate: true })
</script>

<style scoped>
.allocation-show-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.allocation-detail-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.detail-section-title { letter-spacing: .06em; }
.detail-list dt { color: #64748b; font-size: .85rem; font-weight: 650; padding: .65rem 0; }
.detail-list dd { border-bottom: 1px solid #edf1f6; color: #26354d; margin-bottom: 0; padding: .65rem 0; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 700; padding: .3rem .65rem; text-transform: capitalize; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--occupied { background: #eff6ff; color: #1d4ed8; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
</style>

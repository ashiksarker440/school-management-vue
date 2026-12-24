<template>
    <section class="hostel-dashboard container-fluid py-4" :aria-busy="loading">
        <header class="dashboard-heading d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="dashboard-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Hostel Dashboard</h1>
                <p class="text-secondary mb-0">A live overview of accommodation, residents, and fee collection.</p>
            </div>
            <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="button" :disabled="loading" @click="loadDashboard">
                <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                <i v-else class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                {{ loading ? 'Refreshing...' : 'Refresh data' }}
            </button>
        </header>

        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <div>
                <strong>Dashboard data could not be loaded.</strong>
                <div>{{ errorMessage }}</div>
            </div>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadDashboard">
                Try again
            </button>
        </div>

        <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-3 row-cols-xxl-5 g-3 mb-4">
            <div v-for="card in statCards" :key="card.label" class="col">
                <article class="card stat-card h-100" :class="`stat-card--${card.tone}`">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3">
                            <span class="stat-card__label">{{ card.label }}</span>
                            <span class="stat-card__icon" aria-hidden="true">
                                <i :class="`bi ${card.icon}`"></i>
                            </span>
                        </div>
                        <div class="stat-card__value mt-3">
                            {{ card.value === null ? (loading ? '...' : '—') : formatValue(card.value, card.format) }}
                        </div>
                        <small class="text-secondary">{{ card.caption }}</small>
                    </div>
                </article>
            </div>
        </div>

        <div class="row g-4 mb-4">
            <div class="col-12 col-xl-4">
                <section class="card dashboard-panel h-100" aria-labelledby="occupancy-heading">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">CAPACITY</p>
                                <h2 id="occupancy-heading" class="h5 mb-0">Occupancy summary</h2>
                            </div>
                            <span class="badge rounded-pill text-bg-light">
                                {{ occupancy.length }} {{ occupancy.length === 1 ? 'hostel' : 'hostels' }}
                            </span>
                        </div>

                        <div v-if="occupancy.length" class="occupancy-list">
                            <article v-for="hostel in occupancy" :key="hostel.hostel_id" class="occupancy-item">
                                <div class="d-flex justify-content-between align-items-center gap-2 mb-2">
                                    <div class="min-w-0">
                                        <strong class="d-block text-truncate">{{ hostel.hostel_name }}</strong>
                                        <small class="text-secondary">{{ genderLabel(hostel.gender) }} Hostel</small>
                                    </div>
                                    <strong class="occupancy-rate">{{ formatPercent(hostel.occupancy_rate) }}%</strong>
                                </div>
                                <div
                                    class="progress"
                                    role="progressbar"
                                    :aria-label="`${hostel.hostel_name} occupancy`"
                                    :aria-valuenow="occupancyValue(hostel.occupancy_rate)"
                                    aria-valuemin="0"
                                    aria-valuemax="100"
                                >
                                    <div class="progress-bar" :style="{ width: `${occupancyValue(hostel.occupancy_rate)}%` }"></div>
                                </div>
                                <div class="d-flex justify-content-between gap-2 mt-2 occupancy-counts">
                                    <span>{{ hostel.occupied_beds }} occupied</span>
                                    <span>{{ hostel.available_beds }} available</span>
                                    <span>{{ hostel.total_beds }} beds</span>
                                </div>
                            </article>
                        </div>
                        <div v-else class="empty-state">
                            <i class="bi bi-building" aria-hidden="true"></i>
                            <p class="mb-0">{{ emptyMessage('occupancy') }}</p>
                        </div>
                    </div>
                </section>
            </div>

            <div class="col-12 col-xl-8">
                <section class="card dashboard-panel h-100" aria-labelledby="allocations-heading">
                    <div class="card-body p-0">
                        <div class="panel-heading d-flex justify-content-between align-items-center gap-3 px-3 px-md-4 py-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">RESIDENTS</p>
                                <h2 id="allocations-heading" class="h5 mb-0">Recent student allocations</h2>
                            </div>
                            <span class="panel-icon" aria-hidden="true"><i class="bi bi-person-check"></i></span>
                        </div>
                        <div class="table-responsive">
                            <table class="table table-hover align-middle mb-0 dashboard-table">
                                <thead>
                                    <tr>
                                        <th scope="col">Student</th>
                                        <th scope="col">Room / bed</th>
                                        <th scope="col">Hostel</th>
                                        <th scope="col">Check-in</th>
                                        <th scope="col">Status</th>
                                    </tr>
                                </thead>
                                <tbody v-if="allocations.length">
                                    <tr v-for="allocation in allocations" :key="allocation.id">
                                        <td>
                                            <strong>{{ allocation.student?.name || `Student #${allocation.student_id}` }}</strong>
                                            <small class="d-block text-secondary">ID {{ allocation.student_id }}</small>
                                        </td>
                                        <td>
                                            {{ allocation.bed?.room?.room_number || '—' }}
                                            <small class="d-block text-secondary">Bed {{ allocation.bed?.bed_number || '—' }}</small>
                                        </td>
                                        <td>{{ allocation.bed?.room?.floor?.hostel?.name || '—' }}</td>
                                        <td>{{ formatDate(allocation.check_in_at) }}</td>
                                        <td><span class="status-badge" :class="`status-badge--${allocation.status}`">{{ statusLabel(allocation.status) }}</span></td>
                                    </tr>
                                </tbody>
                                <tbody v-else>
                                    <tr><td colspan="5" class="table-empty">{{ emptyMessage('allocations') }}</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            </div>
        </div>

        <section class="card dashboard-panel" aria-labelledby="payments-heading">
            <div class="card-body p-0">
                <div class="panel-heading d-flex justify-content-between align-items-center gap-3 px-3 px-md-4 py-3">
                    <div>
                        <p class="dashboard-eyebrow mb-1">COLLECTIONS</p>
                        <h2 id="payments-heading" class="h5 mb-0">Recent hostel payments</h2>
                    </div>
                    <span class="panel-icon panel-icon--green" aria-hidden="true"><i class="bi bi-cash-stack"></i></span>
                </div>
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0 dashboard-table">
                        <thead>
                            <tr>
                                <th scope="col">Receipt</th>
                                <th scope="col">Student</th>
                                <th scope="col">Payment date</th>
                                <th scope="col">Method</th>
                                <th scope="col" class="text-end">Amount</th>
                            </tr>
                        </thead>
                        <tbody v-if="payments.length">
                            <tr v-for="payment in payments" :key="payment.id">
                                <td><strong>{{ payment.receipt_number }}</strong></td>
                                <td>{{ payment.fee?.allocation?.student?.name || '—' }}</td>
                                <td>{{ formatDate(payment.payment_date) }}</td>
                                <td><span class="payment-method">{{ payment.payment_method }}</span></td>
                                <td class="text-end fw-semibold">{{ formatValue(payment.amount, 'money') }}</td>
                            </tr>
                        </tbody>
                        <tbody v-else>
                            <tr><td colspan="5" class="table-empty">{{ emptyMessage('payments') }}</td></tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </section>

        <p v-if="stats?.collectionMonth" class="text-secondary small mt-3 mb-0">
            Monthly collection reflects payments received in {{ stats.collectionMonth }}.
        </p>
    </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { hostelApi } from '../../services/hostelApi'

const loading = ref(false)
const errorMessage = ref('')
const stats = ref(null)
const occupancy = ref([])
const allocations = ref([])
const payments = ref([])

const statCards = computed(() => {
    const data = stats.value

    return [
        { label: 'Total Hostels', value: data?.totalHostels ?? null, format: 'number', caption: 'Registered facilities', icon: 'bi-buildings', tone: 'blue' },
        { label: 'Boys Hostels', value: data?.boysHostels ?? null, format: 'number', caption: 'Boys facilities', icon: 'bi-building', tone: 'indigo' },
        { label: 'Girls Hostels', value: data?.girlsHostels ?? null, format: 'number', caption: 'Girls facilities', icon: 'bi-house-heart', tone: 'rose' },
        { label: 'Total Rooms', value: data?.totalRooms ?? null, format: 'number', caption: 'Across all hostels', icon: 'bi-door-open', tone: 'violet' },
        { label: 'Total Beds', value: data?.totalBeds ?? null, format: 'number', caption: 'Registered capacity', icon: 'bi-grid-3x3-gap', tone: 'cyan' },
        { label: 'Occupied Beds', value: data?.occupiedBeds ?? null, format: 'number', caption: 'Currently assigned', icon: 'bi-person-check', tone: 'amber' },
        { label: 'Available Beds', value: data?.availableBeds ?? null, format: 'number', caption: 'Ready for allocation', icon: 'bi-check2-square', tone: 'green' },
        { label: 'Total Hostel Students', value: data?.totalStudents ?? null, format: 'number', caption: 'Active allocations', icon: 'bi-people', tone: 'teal' },
        { label: 'Monthly Fee Collection', value: data?.monthlyCollection ?? null, format: 'money', caption: data?.collectionMonth ? `Received in ${data.collectionMonth}` : 'Payments received this month', icon: 'bi-cash-stack', tone: 'green' },
        { label: 'Total Due', value: data?.totalDue ?? null, format: 'money', caption: 'Outstanding fee balance', icon: 'bi-receipt', tone: 'red' }
    ]
})

function pageTotal(response, label) {
    const total = Number(response?.data?.meta?.total)
    if (!Number.isFinite(total)) {
        throw new Error(`The ${label} API response did not include a valid total.`)
    }

    return total
}

function responseData(response, label) {
    const data = response?.data?.data
    if (data === undefined || data === null) {
        throw new Error(`The ${label} API response was incomplete.`)
    }

    return data
}

async function loadDashboard() {
    loading.value = true
    errorMessage.value = ''
    stats.value = null
    occupancy.value = []
    allocations.value = []
    payments.value = []

    try {
        const [
            summaryResponse,
            hostelsResponse,
            boysHostelsResponse,
            girlsHostelsResponse,
            roomsResponse,
            occupancyResponse,
            allocationsResponse,
            paymentsResponse
        ] = await Promise.all([
            hostelApi.summary(),
            hostelApi.hostels({ per_page: 1 }),
            hostelApi.hostels({ gender: 'boys', per_page: 1 }),
            hostelApi.hostels({ gender: 'girls', per_page: 1 }),
            hostelApi.rooms({ per_page: 1 }),
            hostelApi.occupancy(),
            hostelApi.allocations({ per_page: 5 }),
            hostelApi.payments({ per_page: 5 })
        ])

        const summary = responseData(summaryResponse, 'summary')
        const occupancyData = responseData(occupancyResponse, 'occupancy')
        const allocationData = responseData(allocationsResponse, 'allocations')
        const paymentData = responseData(paymentsResponse, 'payments')

        if (![occupancyData, allocationData, paymentData].every(Array.isArray)) {
            throw new Error('The dashboard API returned an invalid list of records.')
        }

        stats.value = {
            totalHostels: pageTotal(hostelsResponse, 'hostels'),
            boysHostels: pageTotal(boysHostelsResponse, 'boys hostels'),
            girlsHostels: pageTotal(girlsHostelsResponse, 'girls hostels'),
            totalRooms: pageTotal(roomsResponse, 'rooms'),
            totalBeds: summary.bed_count,
            occupiedBeds: summary.occupied_bed_count,
            availableBeds: summary.available_bed_count,
            totalStudents: summary.active_allocation_count,
            monthlyCollection: summary.monthly_collection,
            totalDue: summary.due_amount,
            collectionMonth: summary.collection_month
        }
        occupancy.value = occupancyData
        allocations.value = allocationData
        payments.value = paymentData
    } catch (error) {
        errorMessage.value = apiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

function apiErrorMessage(error) {
    const status = error?.response?.status
    if (status === 401) {
        return 'Please sign in to the school system to view hostel information.'
    }
    if (status === 403) {
        return 'Your account does not have permission to view hostel information.'
    }

    const validationErrors = error?.response?.data?.errors
    if (validationErrors) {
        return Object.values(validationErrors).flat().join(' ')
    }

    return error?.response?.data?.message
        || error?.message
        || 'Unable to connect to the hostel API. Check the API URL and try again.'
}

function formatValue(value, format) {
    const amount = Number(value)
    if (!Number.isFinite(amount)) {
        return '—'
    }

    return new Intl.NumberFormat(undefined, {
        minimumFractionDigits: format === 'money' ? 2 : 0,
        maximumFractionDigits: format === 'money' ? 2 : 0
    }).format(amount)
}

function formatDate(value) {
    if (!value) {
        return '—'
    }

    const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
    const date = new Date(dateOnly ? `${value}T00:00:00` : value)
    if (Number.isNaN(date.getTime())) {
        return '—'
    }

    return new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
    }).format(date)
}

function formatPercent(value) {
    const number = Number(value)
    return Number.isFinite(number) ? number.toFixed(1) : '0.0'
}

function occupancyValue(value) {
    return Math.min(100, Math.max(0, Number(value) || 0))
}

function genderLabel(gender) {
    return gender === 'boys' ? 'Boys' : gender === 'girls' ? 'Girls' : 'Hostel'
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function emptyMessage(section) {
    if (loading.value) {
        return `Loading ${section}...`
    }
    if (errorMessage.value) {
        return 'Unavailable until the API responds successfully.'
    }

    return section === 'occupancy' ? 'No hostels are available yet.' : `No recent ${section} to show.`
}

onMounted(loadDashboard)
</script>

<style scoped>
.hostel-dashboard {
    --hostel-ink: #17233b;
    --hostel-muted: #6b7890;
    --hostel-border: #e7edf5;
    color: var(--hostel-ink);
    max-width: 1800px;
}

.dashboard-heading h1,
.dashboard-panel h2 {
    color: var(--hostel-ink);
    font-weight: 700;
    letter-spacing: -0.025em;
}

.dashboard-eyebrow {
    color: #64748b;
    font-size: 0.7rem;
    font-weight: 800;
    letter-spacing: 0.11em;
}

.stat-card,
.dashboard-panel {
    border: 1px solid var(--hostel-border);
    border-radius: 1rem;
    box-shadow: 0 0.5rem 1.5rem rgba(23, 35, 59, 0.045);
}

.stat-card {
    overflow: hidden;
    border-top: 3px solid var(--stat-accent, #2563eb);
}

.stat-card__label {
    color: #58667d;
    font-size: 0.84rem;
    font-weight: 600;
}

.stat-card__value {
    color: var(--hostel-ink);
    font-size: clamp(1.45rem, 2vw, 1.85rem);
    font-weight: 750;
    letter-spacing: -0.04em;
    line-height: 1.2;
    overflow-wrap: anywhere;
}

.stat-card__icon,
.panel-icon {
    display: inline-grid;
    width: 2.5rem;
    height: 2.5rem;
    flex: 0 0 auto;
    place-items: center;
    border-radius: 0.8rem;
    background: color-mix(in srgb, var(--stat-accent, #2563eb) 12%, white);
    color: var(--stat-accent, #2563eb);
    font-size: 1.15rem;
}

.stat-card--blue { --stat-accent: #2563eb; }
.stat-card--indigo { --stat-accent: #4f46e5; }
.stat-card--rose { --stat-accent: #db2777; }
.stat-card--violet { --stat-accent: #7c3aed; }
.stat-card--cyan { --stat-accent: #0891b2; }
.stat-card--amber { --stat-accent: #d97706; }
.stat-card--green { --stat-accent: #059669; }
.stat-card--teal { --stat-accent: #0f766e; }
.stat-card--red { --stat-accent: #dc2626; }

.dashboard-panel {
    overflow: hidden;
}

.panel-heading {
    border-bottom: 1px solid var(--hostel-border);
}

.panel-icon {
    background: #eff6ff;
    color: #2563eb;
}

.panel-icon--green {
    background: #ecfdf5;
    color: #059669;
}

.occupancy-item + .occupancy-item {
    border-top: 1px solid var(--hostel-border);
    margin-top: 1rem;
    padding-top: 1rem;
}

.occupancy-rate {
    color: #2563eb;
    font-variant-numeric: tabular-nums;
}

.occupancy-list .progress {
    height: 0.5rem;
    background: #edf2f8;
}

.occupancy-list .progress-bar {
    border-radius: 1rem;
    background: linear-gradient(90deg, #2563eb, #14b8a6);
}

.occupancy-counts {
    color: var(--hostel-muted);
    font-size: 0.72rem;
    white-space: nowrap;
}

.dashboard-table {
    min-width: 680px;
    --bs-table-bg: transparent;
}

.dashboard-table thead th {
    background: #f8fafc;
    border-bottom-color: var(--hostel-border);
    color: #64748b;
    font-size: 0.72rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    padding: 0.8rem 1rem;
    text-transform: uppercase;
    white-space: nowrap;
}

.dashboard-table tbody td {
    border-bottom-color: #edf1f6;
    color: #34425a;
    padding: 0.9rem 1rem;
}

.dashboard-table tbody tr:last-child td {
    border-bottom: 0;
}

.status-badge,
.payment-method {
    display: inline-flex;
    align-items: center;
    border-radius: 999px;
    background: #f1f5f9;
    color: #475569;
    font-size: 0.75rem;
    font-weight: 650;
    padding: 0.3rem 0.65rem;
    text-transform: capitalize;
}

.status-badge--active {
    background: #ecfdf5;
    color: #047857;
}

.status-badge--checked_out {
    background: #f1f5f9;
    color: #475569;
}

.table-empty,
.empty-state {
    color: var(--hostel-muted) !important;
    padding: 2rem 1rem !important;
    text-align: center;
}

.empty-state i {
    color: #94a3b8;
    display: block;
    font-size: 1.5rem;
    margin-bottom: 0.5rem;
}

@media (max-width: 575.98px) {
    .occupancy-counts {
        font-size: 0.66rem;
    }
}
</style>

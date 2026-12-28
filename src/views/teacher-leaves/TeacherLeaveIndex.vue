<template>
    <section v-if="!adminUnlocked" class="container-fluid py-4 admin-pin-page">
        <header class="mb-4">
            <p class="page-eyebrow mb-1">TEACHER SERVICES</p>
            <h1 class="h3 mb-1">Teacher Leave Admin</h1>
            <p class="text-secondary mb-0">Unlock the Admin Panel using your server-verified PIN.</p>
        </header>

        <div v-if="checkingSession" class="text-secondary mb-3" role="status">
            <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
            Checking Admin session...
        </div>
        <div v-if="sessionExpired" class="alert alert-warning" role="status">
            Your Admin session expired or was locked. Enter the PIN to unlock the panel again.
        </div>
        <div v-if="pinErrorMessage" class="alert alert-danger" role="alert">{{ pinErrorMessage }}</div>

        <section class="card pin-card">
            <div class="card-body p-3 p-lg-4">
                <div v-if="loadingCsrf" class="text-secondary mb-3" role="status">
                    <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                    Preparing secure session...
                </div>

                <form ref="formElement" @submit.prevent="unlock">
                    <label class="form-label" for="teacher-leave-admin-pin">Admin PIN</label>
                    <div class="input-group input-group-lg">
                        <input
                            id="teacher-leave-admin-pin"
                            ref="pinInput"
                            class="form-control"
                            type="password"
                            minlength="12"
                            maxlength="72"
                            autocomplete="off"
                            required
                            :disabled="loadingCsrf || checkingSession || unlocking"
                        >
                        <button
                            class="btn btn-primary"
                            type="submit"
                            :disabled="loadingCsrf || checkingSession || unlocking"
                        >
                            <span v-if="unlocking" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                            {{ unlocking ? 'Verifying...' : 'Unlock' }}
                        </button>
                    </div>
                    <div class="form-text">The PIN is sent directly to Laravel for verification and is not saved in this browser.</div>
                    <button
                        v-if="csrfError"
                        class="btn btn-sm btn-outline-secondary mt-3"
                        type="button"
                        :disabled="loadingCsrf"
                        @click="prepareSecureSession"
                    >
                        Retry secure session
                    </button>
                </form>
            </div>
        </section>
    </section>

    <section v-else class="container-fluid py-4 teacher-leave-page">
        <header class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">TEACHER SERVICES / ADMIN</p>
                <h1 class="h3 mb-1">Teacher Leave Dashboard</h1>
                <p class="text-secondary mb-0">Review and decide pending leave applications.</p>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'TeacherLeaveCreate' }">
                    <i class="bi bi-calendar2-plus me-1" aria-hidden="true"></i>Apply for Leave
                </RouterLink>
                <button class="btn btn-outline-danger" type="button" :disabled="locking" @click="lockAdminPanel">
                    <span v-if="locking" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                    <i v-else class="bi bi-lock me-1" aria-hidden="true"></i>Lock Admin Panel
                </button>
            </div>
        </header>

        <div v-if="sessionExpired" class="alert alert-warning" role="status">
            Your Admin session expired. Unlock the panel to continue.
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadTeacherLeaves">
                Try again
            </button>
        </div>

        <section class="card teacher-leave-card">
            <div class="card-header bg-white border-0 p-3 p-lg-4">
                <div class="row g-3 align-items-end">
                    <div class="col-12 col-xl">
                        <h2 class="h5 mb-1">Applications</h2>
                        <p class="text-secondary small mb-0">
                            {{ meta.total }} {{ meta.total === 1 ? 'application' : 'applications' }}
                        </p>
                    </div>
                    <div class="col-12 col-sm-6 col-xl-3">
                        <label class="form-label small mb-1" for="leave-search">Search teacher</label>
                        <input id="leave-search" v-model="search" class="form-control" type="search" placeholder="Teacher name">
                    </div>
                    <div class="col-12 col-sm-6 col-md-4 col-xl-2">
                        <label class="form-label small mb-1" for="leave-status">Status</label>
                        <select id="leave-status" v-model="status" class="form-select">
                            <option value="">All statuses</option>
                            <option value="pending">Pending</option>
                            <option value="approved">Approved</option>
                            <option value="rejected">Rejected</option>
                        </select>
                    </div>
                    <div class="col-12 col-sm-6 col-md-4 col-xl-2">
                        <label class="form-label small mb-1" for="leave-type">Leave type</label>
                        <input id="leave-type" v-model="leaveType" class="form-control" type="search" maxlength="50">
                    </div>
                    <div class="col-6 col-md-4 col-xl-2">
                        <label class="form-label small mb-1" for="leave-from">From date</label>
                        <input id="leave-from" v-model="fromDate" class="form-control" type="date">
                    </div>
                    <div class="col-6 col-md-4 col-xl-2">
                        <label class="form-label small mb-1" for="leave-to">To date</label>
                        <input id="leave-to" v-model="toDate" class="form-control" type="date">
                    </div>
                    <div class="col-12 col-xl-auto">
                        <button class="btn btn-outline-secondary w-100" type="button" @click="clearFilters">
                            Clear filters
                        </button>
                    </div>
                </div>
                <p v-if="dateRangeError" class="text-danger small mb-0 mt-2" role="alert">
                    The To date must be on or after the From date.
                </p>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 teacher-leave-table">
                    <thead>
                        <tr>
                            <th scope="col">Teacher</th>
                            <th scope="col">Leave type</th>
                            <th scope="col">Dates</th>
                            <th scope="col">Days</th>
                            <th scope="col">Applied</th>
                            <th scope="col">Reason</th>
                            <th scope="col">Status</th>
                            <th scope="col" class="text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody v-if="applications.length">
                        <tr v-for="application in applications" :key="application.id">
                            <td><strong>{{ application.teacher?.name || '—' }}</strong></td>
                            <td>{{ application.leave_type || '—' }}</td>
                            <td class="text-nowrap">
                                {{ formatDate(application.start_date) }}<br>
                                <span class="text-secondary small">to {{ formatDate(application.end_date) }}</span>
                            </td>
                            <td>{{ application.total_days ?? '—' }}</td>
                            <td>{{ formatDate(application.application_date) }}</td>
                            <td class="reason-cell" :title="application.reason || ''">{{ application.reason || '—' }}</td>
                            <td>
                                <span class="status-badge" :class="statusClass(application.status)">
                                    {{ statusLabel(application.status) }}
                                </span>
                            </td>
                            <td>
                                <div class="d-flex justify-content-end gap-1">
                                    <RouterLink
                                        class="btn btn-sm btn-light action-button"
                                        :to="{ name: 'TeacherLeaveShow', params: { id: application.id } }"
                                        :aria-label="`View application ${application.id}`"
                                        title="View details"
                                    >
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </RouterLink>
                                    <button
                                        v-if="application.status === 'pending'"
                                        class="btn btn-sm btn-success"
                                        type="button"
                                        :disabled="deciding"
                                        @click="openDecision(application, 'approve')"
                                    >
                                        Approve
                                    </button>
                                    <button
                                        v-if="application.status === 'pending'"
                                        class="btn btn-sm btn-outline-danger"
                                        type="button"
                                        :disabled="deciding"
                                        @click="openDecision(application, 'reject')"
                                    >
                                        Reject
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                    <tbody v-else>
                        <tr>
                            <td colspan="8" class="table-empty">
                                <span v-if="loading">
                                    <span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                                    Loading applications...
                                </span>
                                <span v-else-if="errorMessage">Applications could not be loaded.</span>
                                <span v-else>No applications match these filters.</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <footer class="card-footer bg-white border-0 d-flex flex-wrap justify-content-between align-items-center gap-3 px-3 px-lg-4 py-3">
                <span class="small text-secondary">Page {{ meta.current_page }} of {{ meta.last_page }}</span>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="loading || meta.current_page <= 1" @click="changePage(meta.current_page - 1)">
                        Previous
                    </button>
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="loading || meta.current_page >= meta.last_page" @click="changePage(meta.current_page + 1)">
                        Next
                    </button>
                </div>
            </footer>
        </section>

        <TeacherLeaveDecisionModal
            v-if="decisionTarget"
            :decision="decisionTarget.decision"
            :application-label="`application #${decisionTarget.application.id}`"
            :loading="deciding"
            :error-message="decisionError"
            @cancel="closeDecisionModal"
            @confirm="submitDecision"
        />
    </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { authApi } from '../../services/authApi'
import TeacherLeaveDecisionModal from '../../components/teacher-leaves/TeacherLeaveDecisionModal.vue'
import { getTeacherLeaveApiErrorMessage, teacherLeaveApi } from '../../services/teacherLeaveApi'

const pinInput = ref(null)
const formElement = ref(null)
const loadingCsrf = ref(true)
const unlocking = ref(false)
const csrfError = ref(false)
const pinErrorMessage = ref('')
const checkingSession = ref(true)
const adminUnlocked = ref(false)
const sessionExpired = ref(false)
const applications = ref([])
const loading = ref(false)
const locking = ref(false)
const deciding = ref(false)
const decisionTarget = ref(null)
const decisionError = ref('')
const errorMessage = ref('')
const search = ref('')
const status = ref('')
const leaveType = ref('')
const fromDate = ref('')
const toDate = ref('')
const meta = ref({ current_page: 1, last_page: 1, per_page: 10, total: 0 })
const pageSize = 10
let searchTimer
let requestVersion = 0

const dateRangeError = computed(() => Boolean(fromDate.value && toDate.value && toDate.value < fromDate.value))

async function prepareSecureSession() {
    loadingCsrf.value = true
    csrfError.value = false
    pinErrorMessage.value = ''

    try {
        await authApi.csrfCookie()
    }
    catch (error) {
        csrfError.value = true
        pinErrorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        loadingCsrf.value = false
    }
}

async function unlock() {
    pinErrorMessage.value = ''
    if (!formElement.value?.reportValidity() || loadingCsrf.value || unlocking.value) return

    let pin = pinInput.value?.value || ''
    if (pin.length < 12) {
        pinErrorMessage.value = 'The PIN must contain at least 12 characters.'
        pin = ''
        if (pinInput.value) pinInput.value.value = ''
        return
    }

    if (pinInput.value) pinInput.value.value = ''
    unlocking.value = true

    try {
        const request = teacherLeaveApi.unlockAdmin(pin)
        pin = ''
        const response = await request
        if (response?.data?.success !== true) {
            throw new Error('Laravel did not confirm the Admin session.')
        }

        adminUnlocked.value = true
        sessionExpired.value = false
        await loadTeacherLeaves()
    }
    catch (error) {
        pinErrorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        pin = ''
        if (pinInput.value) pinInput.value.value = ''
        unlocking.value = false
    }
}

function handleExpiredSession(error) {
    if (error?.response?.status !== 401) return false

    adminUnlocked.value = false
    sessionExpired.value = true
    applications.value = []
    decisionTarget.value = null
    decisionError.value = ''
    meta.value.total = 0
    return true
}

async function loadTeacherLeaves() {
    if (dateRangeError.value) return

    const requestId = ++requestVersion
    loading.value = true
    errorMessage.value = ''

    try {
        const response = await teacherLeaveApi.getAdminTeacherLeaves({
            search: search.value.trim() || undefined,
            status: status.value || undefined,
            leave_type: leaveType.value.trim() || undefined,
            from_date: fromDate.value || undefined,
            to_date: toDate.value || undefined,
            page: meta.value.current_page,
            per_page: pageSize
        })
        if (requestId !== requestVersion) return

        const records = response?.data?.data
        const responseMeta = response?.data?.meta
        const currentPage = Number(responseMeta?.current_page)
        const lastPage = Number(responseMeta?.last_page)
        const perPage = Number(responseMeta?.per_page)
        const total = Number(responseMeta?.total)

        if (
            !Array.isArray(records) ||
            !Number.isInteger(currentPage) || currentPage < 1 ||
            !Number.isInteger(lastPage) || lastPage < 1 ||
            !Number.isInteger(perPage) || perPage < 1 ||
            !Number.isFinite(total) || total < 0
        ) {
            throw new Error('The leave API returned an invalid paginated response.')
        }

        adminUnlocked.value = true
        sessionExpired.value = false

        if (meta.value.current_page > lastPage) {
            meta.value.current_page = lastPage
            await loadTeacherLeaves()
            return
        }

        applications.value = records
        meta.value = { current_page: currentPage, last_page: lastPage, per_page: perPage, total }
    }
    catch (error) {
        if (requestId !== requestVersion) return
        applications.value = []
        meta.value.total = 0
        if (!handleExpiredSession(error)) errorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        if (requestId === requestVersion) loading.value = false
    }
}

function changePage(nextPage) {
    meta.value.current_page = nextPage
    loadTeacherLeaves()
}

function clearFilters() {
    search.value = ''
    status.value = ''
    leaveType.value = ''
    fromDate.value = ''
    toDate.value = ''
}

function openDecision(application, decision) {
    if (application.status !== 'pending') return
    decisionError.value = ''
    decisionTarget.value = { application, decision }
}

function closeDecisionModal() {
    if (deciding.value) return
    decisionTarget.value = null
    decisionError.value = ''
}

async function submitDecision(remarks) {
    const target = decisionTarget.value
    if (!target || target.application.status !== 'pending') return

    deciding.value = true
    decisionError.value = ''
    const data = {}
    const trimmedRemarks = String(remarks ?? '').trim()
    if (trimmedRemarks) data.approval_remarks = trimmedRemarks

    try {
        if (target.decision === 'approve') {
            await teacherLeaveApi.approveTeacherLeave(target.application.id, data)
        }
        else {
            await teacherLeaveApi.rejectTeacherLeave(target.application.id, data)
        }

        decisionTarget.value = null
        await loadTeacherLeaves()
    }
    catch (error) {
        if (handleExpiredSession(error)) return
        decisionError.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        deciding.value = false
    }
}

async function lockAdminPanel() {
    if (locking.value) return
    locking.value = true
    errorMessage.value = ''

    try {
        await teacherLeaveApi.lockAdmin()
        adminUnlocked.value = false
        sessionExpired.value = false
        applications.value = []
        decisionTarget.value = null
        decisionError.value = ''
        meta.value = { current_page: 1, last_page: 1, per_page: pageSize, total: 0 }
        pinErrorMessage.value = ''
    }
    catch (error) {
        if (!handleExpiredSession(error)) errorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        locking.value = false
    }
}

function statusLabel(value) {
    if (value === 'approved') return 'Approved'
    if (value === 'rejected') return 'Rejected'
    if (value === 'pending') return 'Pending'
    return 'Unknown'
}

function statusClass(value) {
    if (value === 'approved') return 'status-badge--approved'
    if (value === 'rejected') return 'status-badge--rejected'
    if (value === 'pending') return 'status-badge--pending'
    return 'status-badge--unknown'
}

function formatDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(value ?? ''))
    if (!match) return '—'

    return new Intl.DateTimeFormat(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC'
    }).format(new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]))))
}

watch([search, status, leaveType, fromDate, toDate], () => {
    window.clearTimeout(searchTimer)
    requestVersion += 1
    loading.value = false
    errorMessage.value = ''
    meta.value.current_page = 1

    if (dateRangeError.value) {
        applications.value = []
        meta.value.total = 0
        return
    }

    searchTimer = window.setTimeout(loadTeacherLeaves, 300)
})

onMounted(async () => {
    await prepareSecureSession()
    await loadTeacherLeaves()
    checkingSession.value = false
})
onBeforeUnmount(() => {
    window.clearTimeout(searchTimer)
    requestVersion += 1
})
</script>

<style scoped>
.teacher-leave-page { max-width: 1800px; }
.admin-pin-page { max-width: 760px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.pin-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.teacher-leave-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); overflow: hidden; }
.teacher-leave-table { min-width: 1050px; }
.teacher-leave-table thead th { background: #f8fafc; border-bottom-color: #e7edf5; color: #64748b; font-size: .7rem; letter-spacing: .04em; padding: .8rem .75rem; text-transform: uppercase; white-space: nowrap; }
.teacher-leave-table tbody td { border-bottom-color: #edf1f6; color: #34425a; padding: .85rem .75rem; }
.reason-cell { max-width: 240px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .74rem; font-weight: 650; padding: .3rem .6rem; white-space: nowrap; }
.status-badge--pending { background: #fff7ed; color: #c2410c; }
.status-badge--approved { background: #ecfdf5; color: #047857; }
.status-badge--rejected { background: #fef2f2; color: #b91c1c; }
.status-badge--unknown { background: #f1f5f9; color: #475569; }
.action-button { align-items: center; display: inline-flex; justify-content: center; }
</style>

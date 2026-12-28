<template>
    <section class="container-fluid py-4 teacher-leave-detail-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">TEACHER SERVICES / ADMIN</p>
                <h1 class="h3 mb-1">Leave application details</h1>
                <p class="text-secondary mb-0">Review this application and its decision information.</p>
            </div>
            <RouterLink class="btn btn-outline-secondary" :to="{ name: 'TeacherLeaveAdminDashboard' }">
                <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to dashboard
            </RouterLink>
        </header>

        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadApplication">
                Try again
            </button>
        </div>

        <section v-if="loading" class="card detail-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading application details...
            </div>
        </section>

        <section v-else-if="application" class="card detail-card">
            <div class="card-body p-3 p-lg-4">
                <div class="d-flex flex-wrap align-items-start justify-content-between gap-3 border-bottom pb-3 mb-4">
                    <div>
                        <p class="page-eyebrow mb-1">APPLICATION #{{ application.id }}</p>
                        <h2 class="h4 mb-2">{{ application.teacher?.name || 'Teacher leave application' }}</h2>
                        <span class="status-badge" :class="statusClass(application.status)">
                            {{ statusLabel(application.status) }}
                        </span>
                    </div>
                    <div v-if="application.status === 'pending'" class="d-flex flex-wrap gap-2">
                        <button class="btn btn-success" type="button" :disabled="deciding" @click="openDecision('approve')">
                            <i class="bi bi-check-lg me-1" aria-hidden="true"></i>Approve
                        </button>
                        <button class="btn btn-outline-danger" type="button" :disabled="deciding" @click="openDecision('reject')">
                            <i class="bi bi-x-lg me-1" aria-hidden="true"></i>Reject
                        </button>
                    </div>
                </div>

                <h3 class="h6 text-uppercase text-secondary detail-section-title">Teacher</h3>
                <dl class="row detail-list mb-4">
                    <dt class="col-12 col-md-4">Name</dt>
                    <dd class="col-12 col-md-8">{{ application.teacher?.name || '—' }}</dd>
                    <dt class="col-12 col-md-4">Teacher ID</dt>
                    <dd class="col-12 col-md-8">{{ application.teacher_id ?? '—' }}</dd>
                    <dt class="col-12 col-md-4">Phone</dt>
                    <dd class="col-12 col-md-8">{{ application.teacher?.phone || '—' }}</dd>
                    <dt class="col-12 col-md-4">Email</dt>
                    <dd class="col-12 col-md-8">{{ application.teacher?.email || '—' }}</dd>
                    <dt class="col-12 col-md-4">Main subject</dt>
                    <dd class="col-12 col-md-8">{{ application.teacher?.main_subject || '—' }}</dd>
                </dl>

                <h3 class="h6 text-uppercase text-secondary detail-section-title">Application</h3>
                <dl class="row detail-list mb-4">
                    <dt class="col-12 col-md-4">Leave type</dt>
                    <dd class="col-12 col-md-8">{{ application.leave_type || '—' }}</dd>
                    <dt class="col-12 col-md-4">Start date</dt>
                    <dd class="col-12 col-md-8">{{ formatDate(application.start_date) }}</dd>
                    <dt class="col-12 col-md-4">End date</dt>
                    <dd class="col-12 col-md-8">{{ formatDate(application.end_date) }}</dd>
                    <dt class="col-12 col-md-4">Total days</dt>
                    <dd class="col-12 col-md-8">{{ application.total_days ?? '—' }}</dd>
                    <dt class="col-12 col-md-4">Application date</dt>
                    <dd class="col-12 col-md-8">{{ formatDate(application.application_date) }}</dd>
                    <dt class="col-12 col-md-4">Reason</dt>
                    <dd class="col-12 col-md-8 reason-text">{{ application.reason || '—' }}</dd>
                </dl>

                <h3 class="h6 text-uppercase text-secondary detail-section-title">Decision</h3>
                <dl class="row detail-list mb-0">
                    <dt class="col-12 col-md-4">Approver</dt>
                    <dd class="col-12 col-md-8">
                        {{ application.approver?.name || (application.approved_by ? `User #${application.approved_by}` : '—') }}
                    </dd>
                    <dt class="col-12 col-md-4">Approval remarks</dt>
                    <dd class="col-12 col-md-8 reason-text">{{ application.approval_remarks || '—' }}</dd>
                    <dt class="col-12 col-md-4">Approved at</dt>
                    <dd class="col-12 col-md-8">{{ formatDateTime(application.approved_at) }}</dd>
                    <dt class="col-12 col-md-4">Rejected at</dt>
                    <dd class="col-12 col-md-8">{{ formatDateTime(application.rejected_at) }}</dd>
                </dl>
            </div>
        </section>

        <TeacherLeaveDecisionModal
            v-if="decision"
            :decision="decision"
            :application-label="`application #${application?.id}`"
            :loading="deciding"
            :error-message="decisionError"
            @cancel="closeDecisionModal"
            @confirm="submitDecision"
        />
    </section>
</template>

<script setup>
import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import TeacherLeaveDecisionModal from '../../components/teacher-leaves/TeacherLeaveDecisionModal.vue'
import { getTeacherLeaveApiErrorMessage, teacherLeaveApi } from '../../services/teacherLeaveApi'

const route = useRoute()
const router = useRouter()
const application = ref(null)
const loading = ref(false)
const deciding = ref(false)
const decision = ref('')
const decisionError = ref('')
const errorMessage = ref('')
let requestVersion = 0

const canDecide = computed(() => application.value?.status === 'pending')

async function loadApplication() {
    const requestId = ++requestVersion
    loading.value = true
    errorMessage.value = ''

    try {
        if (!route.params.id) throw new Error('An application ID is required.')

        const response = await teacherLeaveApi.getAdminTeacherLeave(route.params.id)
        if (requestId !== requestVersion) return

        const record = response?.data?.data
        if (!record || record.id === undefined) {
            throw new Error('The leave API returned an invalid application.')
        }
        application.value = record
    }
    catch (error) {
        if (requestId !== requestVersion) return
        application.value = null
        if (error?.response?.status === 401) {
            await router.replace({ name: 'TeacherLeaveAdminDashboard' })
        }
        else {
            errorMessage.value = getTeacherLeaveApiErrorMessage(error)
        }
    }
    finally {
        if (requestId === requestVersion) loading.value = false
    }
}

function openDecision(nextDecision) {
    if (!canDecide.value) return
    decisionError.value = ''
    decision.value = nextDecision
}

function closeDecisionModal() {
    if (deciding.value) return
    decision.value = ''
    decisionError.value = ''
}

async function submitDecision(remarks) {
    if (!canDecide.value || !application.value || !decision.value) return

    deciding.value = true
    decisionError.value = ''
    const data = {}
    const trimmedRemarks = String(remarks ?? '').trim()
    if (trimmedRemarks) data.approval_remarks = trimmedRemarks

    try {
        const response = decision.value === 'approve'
            ? await teacherLeaveApi.approveTeacherLeave(application.value.id, data)
            : await teacherLeaveApi.rejectTeacherLeave(application.value.id, data)
        application.value = response?.data?.data || application.value
        decision.value = ''
    }
    catch (error) {
        if (error?.response?.status === 401) {
            await router.replace({ name: 'TeacherLeaveAdminDashboard' })
            return
        }
        decisionError.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        deciding.value = false
    }
}

function statusLabel(status) {
    if (status === 'approved') return 'Approved'
    if (status === 'rejected') return 'Rejected'
    if (status === 'pending') return 'Pending'
    return 'Unknown'
}

function statusClass(status) {
    if (status === 'approved') return 'status-badge--approved'
    if (status === 'rejected') return 'status-badge--rejected'
    if (status === 'pending') return 'status-badge--pending'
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

function formatDateTime(value) {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? '—' : new Intl.DateTimeFormat(undefined, {
        dateStyle: 'medium',
        timeStyle: 'short'
    }).format(date)
}

watch(() => route.params.id, loadApplication, { immediate: true })
</script>

<style scoped>
.teacher-leave-detail-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.detail-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.detail-section-title { letter-spacing: .06em; }
.detail-list dt { color: #64748b; font-size: .85rem; font-weight: 650; padding: .65rem 0; }
.detail-list dd { border-bottom: 1px solid #edf1f6; color: #26354d; margin-bottom: 0; padding: .65rem 0; }
.reason-text { overflow-wrap: anywhere; white-space: pre-wrap; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 700; padding: .3rem .65rem; }
.status-badge--pending { background: #fff7ed; color: #c2410c; }
.status-badge--approved { background: #ecfdf5; color: #047857; }
.status-badge--rejected { background: #fef2f2; color: #b91c1c; }
.status-badge--unknown { background: #f1f5f9; color: #475569; }
</style>

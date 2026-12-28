<template>
    <section class="container-fluid py-4 teacher-leave-status-page">
        <header class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">TEACHER SERVICES</p>
                <h1 class="h3 mb-1">Check Leave Status</h1>
                <p class="text-secondary mb-0">Use the Tracking Code from your successful submission.</p>
            </div>
            <RouterLink class="btn btn-outline-secondary" :to="{ name: 'TeacherLeaveCreate' }">
                <i class="bi bi-plus-lg me-1" aria-hidden="true"></i>Apply for Leave
            </RouterLink>
        </header>

        <section class="card status-card">
            <div class="card-body p-3 p-lg-4">
                <form class="row g-3 align-items-end" @submit.prevent="checkStatus">
                    <div class="col-12 col-lg">
                        <label class="form-label" for="tracking-code">Tracking Code</label>
                        <input
                            id="tracking-code"
                            v-model.trim="trackingCode"
                            class="form-control"
                            type="text"
                            maxlength="100"
                            autocomplete="off"
                            placeholder="Enter your Tracking Code"
                            required
                            :disabled="loading"
                        >
                    </div>
                    <div class="col-12 col-lg-auto">
                        <button class="btn btn-primary" type="submit" :disabled="loading || !trackingCode">
                            <span v-if="loading" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                            {{ loading ? 'Checking...' : 'Check status' }}
                        </button>
                    </div>
                </form>
            </div>
        </section>

        <div v-if="errorMessage" class="alert alert-danger mt-4" role="alert">{{ errorMessage }}</div>

        <section v-if="application" class="card status-card mt-4" aria-live="polite">
            <div class="card-body p-3 p-lg-4">
                <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 border-bottom pb-3 mb-4">
                    <div>
                        <p class="page-eyebrow mb-1">APPLICATION STATUS</p>
                        <h2 class="h5 mb-0">{{ application.leave_type }} leave</h2>
                    </div>
                    <span class="status-badge" :class="statusClass(application.status)">
                        {{ statusLabel(application.status) }}
                    </span>
                </div>

                <dl class="row detail-list mb-0">
                    <dt class="col-5 col-md-3">Start date</dt>
                    <dd class="col-7 col-md-9">{{ formatDate(application.start_date) }}</dd>
                    <dt class="col-5 col-md-3">End date</dt>
                    <dd class="col-7 col-md-9">{{ formatDate(application.end_date) }}</dd>
                    <dt class="col-5 col-md-3">Total days</dt>
                    <dd class="col-7 col-md-9">{{ application.total_days }}</dd>
                    <dt class="col-5 col-md-3">Application date</dt>
                    <dd class="col-7 col-md-9">{{ formatDate(application.application_date) }}</dd>
                    <template v-if="application.approval_remarks">
                        <dt class="col-5 col-md-3">Admin remarks</dt>
                        <dd class="col-7 col-md-9 remarks">{{ application.approval_remarks }}</dd>
                    </template>
                </dl>
            </div>
        </section>
    </section>
</template>

<script setup>
import { ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getTeacherLeaveApiErrorMessage, teacherLeaveApi } from '../../services/teacherLeaveApi'

const trackingCode = ref('')
const application = ref(null)
const loading = ref(false)
const errorMessage = ref('')

async function checkStatus() {
    if (!trackingCode.value) return

    loading.value = true
    application.value = null
    errorMessage.value = ''

    try {
        const response = await teacherLeaveApi.getTeacherLeaveStatus({
            tracking_code: trackingCode.value
        })
        const record = response?.data?.data
        if (!record || typeof record.status !== 'string') {
            throw new Error('The status API returned an invalid response.')
        }

        application.value = record
    }
    catch (error) {
        errorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        loading.value = false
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
</script>

<style scoped>
.teacher-leave-status-page { max-width: 1000px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.status-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.detail-list dt { color: #64748b; font-size: .9rem; padding: .65rem 0; }
.detail-list dd { border-bottom: 1px solid #edf1f6; color: #26354d; margin-bottom: 0; padding: .65rem 0; }
.remarks { overflow-wrap: anywhere; white-space: pre-wrap; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 700; padding: .35rem .7rem; }
.status-badge--pending { background: #fff7ed; color: #c2410c; }
.status-badge--approved { background: #ecfdf5; color: #047857; }
.status-badge--rejected { background: #fef2f2; color: #b91c1c; }
.status-badge--unknown { background: #f1f5f9; color: #475569; }
</style>

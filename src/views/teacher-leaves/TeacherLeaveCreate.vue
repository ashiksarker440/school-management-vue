<template>
    <section class="container-fluid py-4 teacher-leave-form-page">
        <header class="d-flex flex-wrap justify-content-between align-items-end gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">TEACHER SERVICES</p>
                <h1 class="h3 mb-1">Apply for Leave</h1>
                <p class="text-secondary mb-0">Submit an application without signing in.</p>
            </div>
            <RouterLink class="btn btn-outline-secondary" :to="{ name: 'TeacherLeaveStatus' }">
                <i class="bi bi-search me-1" aria-hidden="true"></i>Check application status
            </RouterLink>
        </header>

        <div v-if="errorMessage" class="alert alert-danger" role="alert">
            {{ errorMessage }}
            <button
                v-if="teachersError"
                class="btn btn-sm btn-outline-danger ms-3"
                type="button"
                :disabled="loadingTeachers"
                @click="loadTeachers"
            >
                Try again
            </button>
        </div>

        <section v-if="trackingCode" class="card teacher-leave-form-card">
            <div class="card-body p-3 p-lg-4">
                <div class="d-flex align-items-start gap-3 mb-4">
                    <span class="success-icon"><i class="bi bi-check-lg" aria-hidden="true"></i></span>
                    <div>
                        <h2 class="h4 mb-1">Application submitted</h2>
                        <p class="text-secondary mb-0">Save this Tracking Code now. It is shown only in this successful submission response.</p>
                    </div>
                </div>

                <div class="alert alert-warning" role="alert">
                    <strong>Keep this code safe.</strong> You need it to check the application's status. It cannot be recovered if you leave or refresh this page.
                </div>

                <div class="tracking-code-wrap mb-4">
                    <code class="tracking-code" aria-label="Tracking Code">{{ trackingCode }}</code>
                    <button class="btn btn-outline-primary" type="button" @click="copyTrackingCode">
                        <i class="bi bi-copy me-1" aria-hidden="true"></i>{{ copied ? 'Copied' : 'Copy code' }}
                    </button>
                </div>
                <p v-if="copyError" class="small text-secondary" role="status">{{ copyError }}</p>

                <dl v-if="submittedApplication" class="row detail-list">
                    <dt class="col-5 col-md-3">Leave type</dt>
                    <dd class="col-7 col-md-9">{{ submittedApplication.leave_type }}</dd>
                    <dt class="col-5 col-md-3">Dates</dt>
                    <dd class="col-7 col-md-9">
                        {{ formatDate(submittedApplication.start_date) }} – {{ formatDate(submittedApplication.end_date) }}
                    </dd>
                    <dt class="col-5 col-md-3">Total days</dt>
                    <dd class="col-7 col-md-9">{{ submittedApplication.total_days }}</dd>
                    <dt class="col-5 col-md-3">Status</dt>
                    <dd class="col-7 col-md-9"><span class="status-badge">Pending</span></dd>
                </dl>

                <div class="d-flex flex-wrap gap-2 mt-4">
                    <RouterLink class="btn btn-primary" :to="{ name: 'TeacherLeaveStatus' }">
                        Check status
                    </RouterLink>
                    <button class="btn btn-outline-secondary" type="button" @click="startAnotherApplication">
                        Start another application
                    </button>
                </div>
            </div>
        </section>

        <div v-else-if="loadingTeachers" class="card teacher-leave-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading active teachers...
            </div>
        </div>

        <form
            v-else
            ref="formElement"
            class="card teacher-leave-form-card needs-validation"
            :class="{ 'was-validated': validated }"
            novalidate
            @submit.prevent="submitApplication"
        >
            <div class="card-body p-3 p-lg-4">
                <div class="d-flex align-items-start gap-3 border-bottom pb-3 mb-4">
                    <span class="section-icon"><i class="bi bi-calendar2-plus" aria-hidden="true"></i></span>
                    <div>
                        <h2 class="h5 mb-1">Application details</h2>
                        <p class="text-secondary small mb-0">All fields marked with an asterisk are required.</p>
                    </div>
                </div>

                <div class="alert alert-info" role="note">
                    The application date and total leave days are calculated by Laravel when you submit.
                </div>

                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="leave-teacher">Teacher <span class="text-danger">*</span></label>
                        <select
                            id="leave-teacher"
                            v-model="form.teacher_id"
                            class="form-select"
                            :disabled="saving || !teachers.length"
                            required
                        >
                            <option disabled value="">Select your name</option>
                            <option v-for="teacher in teachers" :key="teacher.id" :value="String(teacher.id)">
                                {{ teacher.name }}
                            </option>
                        </select>
                        <div class="invalid-feedback">Select your name from the active teachers.</div>
                        <small v-if="!teachers.length && !loadingTeachers" class="form-text text-danger">
                            No active teachers are available.
                        </small>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="leave-type">Leave type <span class="text-danger">*</span></label>
                        <select id="leave-type" v-model="form.leave_type" class="form-select" :disabled="saving" required>
                            <option disabled value="">Select a leave type</option>
                            <option v-for="leaveType in leaveTypes" :key="leaveType" :value="leaveType">
                                {{ leaveType }}
                            </option>
                        </select>
                        <div class="invalid-feedback">Select a leave type.</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="leave-start-date">Start date <span class="text-danger">*</span></label>
                        <input
                            id="leave-start-date"
                            v-model="form.start_date"
                            class="form-control"
                            type="date"
                            :disabled="saving"
                            required
                        >
                        <div class="invalid-feedback">Choose a start date.</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="leave-end-date">End date <span class="text-danger">*</span></label>
                        <input
                            id="leave-end-date"
                            v-model="form.end_date"
                            class="form-control"
                            :class="{ 'is-invalid': validated && dateRangeError }"
                            type="date"
                            :min="form.start_date || undefined"
                            :disabled="saving"
                            required
                        >
                        <div class="invalid-feedback">Choose an end date on or after the start date.</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="leave-total-days">Estimated days</label>
                        <input id="leave-total-days" class="form-control" type="number" :value="totalDays" readonly>
                        <small class="form-text text-secondary">Preview only; Laravel calculates the saved total.</small>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="leave-application-date">Application date</label>
                        <input id="leave-application-date" class="form-control" type="date" :value="applicationDate" readonly>
                    </div>

                    <div class="col-12">
                        <label class="form-label" for="leave-reason">Reason <span class="text-danger">*</span></label>
                        <textarea
                            id="leave-reason"
                            v-model.trim="form.reason"
                            class="form-control"
                            rows="4"
                            maxlength="5000"
                            placeholder="Describe the reason for your leave"
                            :disabled="saving"
                            required
                        ></textarea>
                        <div class="invalid-feedback">Provide a reason for the leave application.</div>
                    </div>
                </div>
            </div>

            <div class="card-footer bg-white d-flex justify-content-end gap-2 p-3 p-lg-4">
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving || !teachers.length">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Submitting...' : 'Submit application' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink } from 'vue-router'
import { getTeacherLeaveApiErrorMessage, teacherLeaveApi } from '../../services/teacherLeaveApi'

const leaveTypes = ['Casual', 'Sick', 'Annual', 'Emergency', 'Maternity', 'Other']
const formElement = ref(null)
const teachers = ref([])
const loadingTeachers = ref(true)
const teachersError = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')
const trackingCode = ref('')
const submittedApplication = ref(null)
const copied = ref(false)
const copyError = ref('')
const form = ref({
    teacher_id: '',
    leave_type: '',
    start_date: '',
    end_date: '',
    reason: ''
})

function localDateValue() {
    const now = new Date()
    now.setMinutes(now.getMinutes() - now.getTimezoneOffset())
    return now.toISOString().slice(0, 10)
}

const applicationDate = localDateValue()
const dateRangeError = computed(() => Boolean(
    form.value.start_date &&
    form.value.end_date &&
    form.value.end_date < form.value.start_date
))
const totalDays = computed(() => {
    if (!form.value.start_date || !form.value.end_date || dateRangeError.value) return ''

    const start = Date.parse(`${form.value.start_date}T00:00:00Z`)
    const end = Date.parse(`${form.value.end_date}T00:00:00Z`)
    if (!Number.isFinite(start) || !Number.isFinite(end)) return ''

    return Math.floor((end - start) / 86400000) + 1
})

async function loadTeachers() {
    loadingTeachers.value = true
    teachersError.value = false
    errorMessage.value = ''

    try {
        const response = await teacherLeaveApi.getTeachers()
        const records = response?.data?.data

        if (
            !Array.isArray(records) ||
            records.some((teacher) => !teacher || !Number.isInteger(Number(teacher.id)) || typeof teacher.name !== 'string')
        ) {
            throw new Error('The Teachers API returned an invalid list response.')
        }

        teachers.value = records
    }
    catch (error) {
        teachers.value = []
        teachersError.value = true
        errorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        loadingTeachers.value = false
    }
}

async function submitApplication() {
    validated.value = true
    errorMessage.value = ''

    if (!formElement.value?.reportValidity()) return
    if (dateRangeError.value) {
        errorMessage.value = 'End date cannot be earlier than start date.'
        return
    }

    const teacherId = Number(form.value.teacher_id)
    if (!teachers.value.some((teacher) => Number(teacher.id) === teacherId)) {
        errorMessage.value = 'Select an active teacher from the list.'
        return
    }

    saving.value = true
    try {
        const response = await teacherLeaveApi.createTeacherLeave({
            teacher_id: teacherId,
            leave_type: form.value.leave_type,
            start_date: form.value.start_date,
            end_date: form.value.end_date,
            reason: form.value.reason.trim()
        })
        const result = response?.data?.data
        if (!result || typeof result.tracking_code !== 'string' || !result.application) {
            throw new Error('The application response did not include its Tracking Code.')
        }

        submittedApplication.value = result.application
        trackingCode.value = result.tracking_code
    }
    catch (error) {
        errorMessage.value = getTeacherLeaveApiErrorMessage(error)
    }
    finally {
        saving.value = false
    }
}

async function copyTrackingCode() {
    copyError.value = ''
    copied.value = false

    try {
        await navigator.clipboard.writeText(trackingCode.value)
        copied.value = true
    }
    catch {
        copyError.value = 'Copy was unavailable. Select and copy the Tracking Code above.'
    }
}

function startAnotherApplication() {
    trackingCode.value = ''
    submittedApplication.value = null
    copied.value = false
    copyError.value = ''
    errorMessage.value = ''
    validated.value = false
    form.value = {
        teacher_id: '',
        leave_type: '',
        start_date: '',
        end_date: '',
        reason: ''
    }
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

onMounted(loadTeachers)
</script>

<style scoped>
.teacher-leave-form-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.teacher-leave-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
.section-icon, .success-icon { align-items: center; background: #eff6ff; border-radius: .75rem; color: #2563eb; display: inline-flex; flex: 0 0 2.5rem; height: 2.5rem; justify-content: center; }
.success-icon { background: #ecfdf5; color: #047857; }
.tracking-code-wrap { align-items: center; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: .75rem; display: flex; flex-wrap: wrap; gap: .75rem; justify-content: space-between; padding: 1rem; }
.tracking-code { color: #1d4ed8; font-size: clamp(1rem, 4vw, 1.4rem); font-weight: 800; letter-spacing: .06em; overflow-wrap: anywhere; }
.detail-list dt { color: #64748b; font-size: .9rem; padding: .5rem 0; }
.detail-list dd { color: #26354d; margin-bottom: 0; padding: .5rem 0; }
.status-badge { background: #fff7ed; border-radius: 999px; color: #c2410c; font-size: .75rem; font-weight: 700; padding: .3rem .65rem; }
</style>

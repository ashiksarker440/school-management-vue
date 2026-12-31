<template>
    <section class="school-dashboard container-fluid py-4" :aria-busy="loading">
        <header class="dashboard-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="dashboard-eyebrow mb-1">SCHOOL OVERVIEW</p>
                <h1 class="h3 mb-1">Dashboard</h1>
                <p class="text-secondary mb-0">Live statistics and activity across your school.</p>
            </div>
            <div class="d-flex flex-wrap align-items-end gap-2">
                <div>
                    <label class="form-label small fw-semibold mb-1" for="dashboard-month">Reporting month</label>
                    <input id="dashboard-month" v-model="selectedMonth" class="form-control" type="month">
                </div>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="button" :disabled="loading" @click="loadDashboard">
                    <span v-if="loading" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    <i v-else class="bi bi-arrow-clockwise" aria-hidden="true"></i>
                    {{ loading ? 'Refreshing...' : 'Refresh' }}
                </button>
            </div>
        </header>

        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <div>
                <strong>Dashboard data could not be loaded.</strong>
                <div>{{ errorMessage }}</div>
            </div>
            <div class="d-flex gap-2">
                <RouterLink v-if="authRequired" class="btn btn-sm btn-outline-danger" :to="{ name: 'Login' }">Sign in</RouterLink>
                <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadDashboard">
                    Try again
                </button>
            </div>
        </div>

        <div class="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mb-4">
            <div v-for="card in summaryCards" :key="card.label" class="col">
                <article class="card summary-card h-100" :class="`summary-card--${card.tone}`">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3">
                            <span class="summary-card__label">{{ card.label }}</span>
                            <span class="summary-card__icon" aria-hidden="true"><i :class="`bi ${card.icon}`"></i></span>
                        </div>
                        <div class="summary-card__value mt-3">{{ displayNumber(card.value) }}</div>
                        <small class="text-secondary">{{ card.caption }}</small>
                    </div>
                </article>
            </div>
        </div>

        <section class="mb-4" aria-labelledby="module-counts-heading">
            <div class="section-heading d-flex flex-wrap justify-content-between align-items-end gap-2 mb-3">
                <div>
                    <p class="dashboard-eyebrow mb-1">RECORDS</p>
                    <h2 id="module-counts-heading" class="h5 mb-0">Module totals</h2>
                </div>
                <span class="small text-secondary">Counts are queried from the school database.</span>
            </div>
            <div class="row row-cols-2 row-cols-md-3 row-cols-xl-4 row-cols-xxl-6 g-3">
                <div v-for="module in moduleCards" :key="module.key" class="col">
                    <article class="card module-card h-100">
                        <div class="card-body">
                            <div class="d-flex justify-content-between align-items-start gap-2">
                                <span class="module-card__icon" aria-hidden="true"><i :class="`bi ${module.icon}`"></i></span>
                                <span class="module-card__value">{{ displayNumber(data?.record_counts?.[module.key]) }}</span>
                            </div>
                            <h3 class="module-card__label mt-3 mb-0">{{ module.label }}</h3>
                            <small v-if="module.key === 'hostel_management' && data" class="text-secondary">
                                {{ data.hostel?.records?.hostels || 0 }} hostels · {{ data.hostel?.records?.beds || 0 }} beds
                            </small>
                        </div>
                    </article>
                </div>
            </div>
        </section>

        <div class="row g-3 mb-4">
            <div class="col-12 col-xl-6">
                <section class="card dashboard-panel h-100" aria-labelledby="students-heading">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">STUDENT BODY</p>
                                <h2 id="students-heading" class="h5 mb-0">Student status</h2>
                            </div>
                            <span class="panel-icon panel-icon--blue" aria-hidden="true"><i class="bi bi-people"></i></span>
                        </div>
                        <div class="row g-3">
                            <div class="col-6">
                                <div class="status-tile status-tile--green">
                                    <small>Enrolled</small>
                                    <strong>{{ displayNumber(data?.student_status?.active) }}</strong>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="status-tile status-tile--muted">
                                    <small>Not enrolled</small>
                                    <strong>{{ displayNumber(data?.student_status?.inactive) }}</strong>
                                </div>
                            </div>
                        </div>
                        <p class="small text-secondary mt-3 mb-0">
                            {{ data?.student_status?.definition || 'Activity is based on student enrollment records.' }}
                        </p>
                    </div>
                </section>
            </div>
            <div class="col-12 col-xl-6">
                <section class="card dashboard-panel h-100" aria-labelledby="teachers-heading">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">TEACHING STAFF</p>
                                <h2 id="teachers-heading" class="h5 mb-0">Teacher status</h2>
                            </div>
                            <span class="panel-icon panel-icon--violet" aria-hidden="true"><i class="bi bi-person-workspace"></i></span>
                        </div>
                        <div class="row g-3">
                            <div class="col-6">
                                <div class="status-tile status-tile--green">
                                    <small>Active</small>
                                    <strong>{{ displayNumber(data?.teacher_status?.active) }}</strong>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="status-tile status-tile--muted">
                                    <small>Inactive</small>
                                    <strong>{{ displayNumber(data?.teacher_status?.inactive) }}</strong>
                                </div>
                            </div>
                        </div>
                        <p class="small text-secondary mt-3 mb-0">Based on the teacher status stored in the database.</p>
                    </div>
                </section>
            </div>
        </div>

        <div class="row g-3 mb-4">
            <div v-for="chart in chartPanels" :key="chart.title" class="col-12 col-xl-6">
                <section class="card dashboard-panel h-100" :aria-labelledby="chart.id">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">{{ chart.eyebrow }}</p>
                                <h2 :id="chart.id" class="h5 mb-0">{{ chart.title }}</h2>
                            </div>
                            <span class="panel-icon panel-icon--green" aria-hidden="true"><i :class="`bi ${chart.icon}`"></i></span>
                        </div>
                        <div v-if="chart.series.length" class="monthly-chart" role="img" :aria-label="`${chart.title} bar chart`">
                            <div
                                v-for="item in chart.series"
                                :key="item.month"
                                class="monthly-chart__column"
                                :title="`${item.label}: ${chart.format === 'money' ? formatMoney(item.value) : displayNumber(item.value)}`"
                            >
                                <div class="monthly-chart__value">{{ chart.format === 'money' ? shortMoney(item.value) : displayNumber(item.value) }}</div>
                                <div class="monthly-chart__track">
                                    <span class="monthly-chart__bar" :style="{ height: `${chartBarHeight(item.value, chart.series)}%` }"></span>
                                </div>
                                <small>{{ item.label }}</small>
                            </div>
                        </div>
                        <p v-else class="empty-state mb-0">{{ loading ? 'Loading chart...' : 'No records for this period.' }}</p>
                    </div>
                </section>
            </div>
        </div>

        <div class="row g-3 mb-4">
            <div class="col-12">
                <section class="card dashboard-panel" aria-labelledby="attendance-chart-heading">
                    <div class="card-body">
                        <div class="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">ATTENDANCE · {{ selectedMonthLabel }}</p>
                                <h2 id="attendance-chart-heading" class="h5 mb-0">Daily attendance</h2>
                                <p class="small text-secondary mb-0">Student and teacher attendance combined.</p>
                            </div>
                            <div class="chart-legend">
                                <span><i class="legend-dot legend-dot--present"></i>Present</span>
                                <span><i class="legend-dot legend-dot--absent"></i>Absent</span>
                                <span><i class="legend-dot legend-dot--late"></i>Late</span>
                            </div>
                        </div>
                        <div v-if="attendanceBars.length" class="attendance-chart" :style="{ gridTemplateColumns: `repeat(${attendanceBars.length}, minmax(0, 1fr))` }" role="img" :aria-label="`Daily attendance for ${selectedMonthLabel}`">
                            <div v-for="bar in attendanceBars" :key="bar.date" class="attendance-chart__column">
                                <div
                                    class="attendance-chart__bar"
                                    :style="{ height: `${bar.height}%` }"
                                    :title="`${bar.date}: ${bar.present} present, ${bar.absent} absent, ${bar.late} late`"
                                >
                                    <span v-if="bar.total" class="attendance-chart__segment attendance-chart__segment--late" :style="{ height: `${bar.latePercent}%` }"></span>
                                    <span v-if="bar.total" class="attendance-chart__segment attendance-chart__segment--absent" :style="{ height: `${bar.absentPercent}%` }"></span>
                                    <span v-if="bar.total" class="attendance-chart__segment attendance-chart__segment--present" :style="{ height: `${bar.presentPercent}%` }"></span>
                                </div>
                                <small>{{ bar.label }}</small>
                            </div>
                        </div>
                        <p v-else-if="loading" class="text-secondary mb-0">Loading attendance...</p>
                        <p v-else class="empty-state mb-0">No attendance days are available for this month.</p>
                    </div>
                </section>
            </div>
        </div>

        <div class="row g-3 mb-4">
            <div class="col-12 col-lg-6 col-xxl-3">
                <section class="card dashboard-panel h-100" aria-labelledby="today-student-heading">
                    <div class="card-body">
                        <p class="dashboard-eyebrow mb-1">TODAY · {{ formatDate(data?.filters?.today) }}</p>
                        <h2 id="today-student-heading" class="h5 mb-3">Student attendance</h2>
                        <div class="attendance-summary">
                            <div class="attendance-summary__total"><span>Marked</span><strong>{{ displayNumber(data?.attendance?.today?.students?.total) }}</strong></div>
                            <div v-for="status in attendanceStatuses" :key="status.key" class="attendance-summary__row">
                                <span><i class="legend-dot" :class="`legend-dot--${status.key}`"></i>{{ status.label }}</span>
                                <strong>{{ displayNumber(data?.attendance?.today?.students?.[status.key]) }}</strong>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
            <div class="col-12 col-lg-6 col-xxl-3">
                <section class="card dashboard-panel h-100" aria-labelledby="today-teacher-heading">
                    <div class="card-body">
                        <p class="dashboard-eyebrow mb-1">TODAY · {{ formatDate(data?.filters?.today) }}</p>
                        <h2 id="today-teacher-heading" class="h5 mb-3">Teacher attendance</h2>
                        <div class="attendance-summary">
                            <div class="attendance-summary__total"><span>Marked</span><strong>{{ displayNumber(data?.attendance?.today?.teachers?.total) }}</strong></div>
                            <div v-for="status in attendanceStatuses" :key="status.key" class="attendance-summary__row">
                                <span><i class="legend-dot" :class="`legend-dot--${status.key}`"></i>{{ status.label }}</span>
                                <strong>{{ displayNumber(data?.attendance?.today?.teachers?.[status.key]) }}</strong>
                            </div>
                        </div>
                        <hr class="my-3">
                        <form class="teacher-attendance-form" @submit.prevent="saveTeacherAttendance">
                            <label class="form-label small fw-semibold mb-1" for="attendance-teacher">Record teacher attendance</label>
                            <select
                                id="attendance-teacher"
                                v-model.number="attendanceForm.teacher_id"
                                class="form-select form-select-sm mb-2"
                                required
                                :disabled="savingAttendance || !data?.active_teachers?.length"
                            >
                                <option value="" disabled>Select an active teacher</option>
                                <option v-for="teacher in data?.active_teachers || []" :key="teacher.id" :value="teacher.id">
                                    {{ teacher.name }}
                                </option>
                            </select>
                            <div class="row g-2">
                                <div class="col-6">
                                    <input
                                        id="teacher-attendance-date"
                                        v-model="attendanceForm.attendance_date"
                                        class="form-control form-control-sm"
                                        type="date"
                                        aria-label="Attendance date"
                                        required
                                        :disabled="savingAttendance"
                                    >
                                </div>
                                <div class="col-6">
                                    <select v-model.number="attendanceForm.status" class="form-select form-select-sm" aria-label="Attendance status" :disabled="savingAttendance">
                                        <option :value="1">Present</option>
                                        <option :value="0">Absent</option>
                                        <option :value="2">Late</option>
                                    </select>
                                </div>
                            </div>
                            <button class="btn btn-sm btn-outline-primary w-100 mt-2" type="submit" :disabled="savingAttendance || !data?.active_teachers?.length">
                                <span v-if="savingAttendance" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                                {{ savingAttendance ? 'Saving...' : 'Save attendance' }}
                            </button>
                            <div v-if="attendanceMessage" class="small text-success mt-2" role="status">{{ attendanceMessage }}</div>
                            <div v-if="attendanceError" class="small text-danger mt-2" role="alert">
                                {{ attendanceError }}
                                <RouterLink v-if="authRequired" :to="{ name: 'Login' }">Sign in again</RouterLink>
                            </div>
                            <p v-if="!data?.active_teachers?.length" class="small text-secondary mt-2 mb-0">No active teachers are available to mark.</p>
                        </form>
                    </div>
                </section>
            </div>
            <div class="col-12 col-lg-6 col-xxl-3">
                <section class="card dashboard-panel h-100" aria-labelledby="exams-heading">
                    <div class="card-body">
                        <p class="dashboard-eyebrow mb-1">ASSESSMENT</p>
                        <h2 id="exams-heading" class="h5 mb-3">Exams & results</h2>
                        <div class="metric-list">
                            <div><span>Exams</span><strong>{{ displayNumber(data?.exams?.total) }}</strong></div>
                            <div><span>Upcoming / ongoing</span><strong>{{ displayNumber((data?.exams?.upcoming || 0) + (data?.exams?.ongoing || 0)) }}</strong></div>
                            <div><span>Completed</span><strong>{{ displayNumber(data?.exams?.completed) }}</strong></div>
                            <div><span>Results recorded</span><strong>{{ displayNumber(data?.results?.total) }}</strong></div>
                            <div><span>Pass / fail / absent</span><strong>{{ displayNumber(data?.results?.pass) }} / {{ displayNumber(data?.results?.fail) }} / {{ displayNumber(data?.results?.absent) }}</strong></div>
                        </div>
                    </div>
                </section>
            </div>
            <div class="col-12 col-lg-6 col-xxl-3">
                <section class="card dashboard-panel h-100" aria-labelledby="fees-heading">
                    <div class="card-body">
                        <p class="dashboard-eyebrow mb-1">FINANCE</p>
                        <h2 id="fees-heading" class="h5 mb-3">Fee overview</h2>
                        <div class="finance-highlight">
                            <small>Collection · {{ selectedMonthLabel }}</small>
                            <strong>{{ formatMoney(data?.fees?.monthly_collection) }}</strong>
                        </div>
                        <div class="metric-list mt-2">
                            <div><span>Outstanding dues</span><strong>{{ formatMoney(data?.fees?.outstanding_dues) }}</strong></div>
                            <div><span>Fee records</span><strong>{{ displayNumber(data?.record_counts?.fees) }}</strong></div>
                        </div>
                    </div>
                </section>
            </div>
        </div>

        <div class="row g-3 mb-4">
            <div class="col-12 col-lg-6">
                <section class="card dashboard-panel h-100" aria-labelledby="hostel-heading">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                                <h2 id="hostel-heading" class="h5 mb-0">Bed occupancy</h2>
                            </div>
                            <strong class="occupancy-rate">{{ formatPercent(data?.hostel?.occupancy_rate) }}%</strong>
                        </div>
                        <div class="progress mb-3" role="progressbar" aria-label="Hostel occupancy" :aria-valuenow="occupancyValue" aria-valuemin="0" aria-valuemax="100">
                            <div class="progress-bar" :style="{ width: `${occupancyValue}%` }"></div>
                        </div>
                        <div class="metric-list">
                            <div><span>Occupied beds</span><strong>{{ displayNumber(data?.hostel?.occupied_beds) }}</strong></div>
                            <div><span>Available beds</span><strong>{{ displayNumber(data?.hostel?.available_beds) }}</strong></div>
                            <div><span>Total capacity</span><strong>{{ displayNumber(data?.hostel?.total_beds) }}</strong></div>
                        </div>
                    </div>
                </section>
            </div>
            <div class="col-12 col-lg-6">
                <section class="card dashboard-panel h-100" aria-labelledby="leaves-heading">
                    <div class="card-body">
                        <div class="d-flex justify-content-between align-items-start gap-3 mb-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">STAFF</p>
                                <h2 id="leaves-heading" class="h5 mb-0">Teacher leave applications</h2>
                            </div>
                            <span class="panel-icon panel-icon--amber" aria-hidden="true"><i class="bi bi-calendar2-week"></i></span>
                        </div>
                        <div class="row g-3">
                            <div class="col-4">
                                <div class="status-tile status-tile--amber"><small>Pending</small><strong>{{ displayNumber(data?.teacher_leaves?.pending) }}</strong></div>
                            </div>
                            <div class="col-4">
                                <div class="status-tile status-tile--green"><small>Approved</small><strong>{{ displayNumber(data?.teacher_leaves?.approved) }}</strong></div>
                            </div>
                            <div class="col-4">
                                <div class="status-tile status-tile--red"><small>Rejected</small><strong>{{ displayNumber(data?.teacher_leaves?.rejected) }}</strong></div>
                            </div>
                        </div>
                    </div>
                </section>
            </div>
        </div>

        <div class="row g-3">
            <div class="col-12 col-xl-7">
                <section class="card dashboard-panel h-100" aria-labelledby="latest-heading">
                    <div class="card-body p-0">
                        <div class="panel-heading d-flex justify-content-between align-items-center gap-3 px-3 px-md-4 py-3">
                            <div>
                                <p class="dashboard-eyebrow mb-1">LATEST RECORDS</p>
                                <h2 id="latest-heading" class="h5 mb-0">Recently updated modules</h2>
                            </div>
                            <span class="panel-icon panel-icon--blue" aria-hidden="true"><i class="bi bi-clock-history"></i></span>
                        </div>
                        <div class="table-responsive">
                            <table class="table table-hover align-middle mb-0 dashboard-table">
                                <thead>
                                    <tr><th scope="col">Module</th><th scope="col">Record</th><th scope="col">Details</th><th scope="col">Created</th></tr>
                                </thead>
                                <tbody v-if="data?.latest_records?.length">
                                    <tr v-for="record in data.latest_records" :key="`${record.type}-${record.id}`">
                                        <td><span class="module-pill">{{ record.module }}</span></td>
                                        <td><strong>{{ record.record }}</strong></td>
                                        <td class="text-capitalize">{{ record.detail || '—' }}</td>
                                        <td class="text-nowrap">{{ formatDateTime(record.created_at) }}</td>
                                    </tr>
                                </tbody>
                                <tbody v-else>
                                    <tr><td colspan="4" class="table-empty">{{ loading ? 'Loading latest records...' : 'No recent records to show.' }}</td></tr>
                                </tbody>
                            </table>
                        </div>
                    </div>
                </section>
            </div>
            <div class="col-12 col-xl-5">
                <section class="card dashboard-panel h-100" aria-labelledby="activities-heading">
                    <div class="card-body">
                        <p class="dashboard-eyebrow mb-1">RECENT ACTIVITY</p>
                        <h2 id="activities-heading" class="h5 mb-3">School activity feed</h2>
                        <ol v-if="data?.recent_activities?.length" class="activity-list mb-0">
                            <li v-for="(activity, index) in data.recent_activities" :key="`${activity.id}-${index}`">
                                <span class="activity-marker" aria-hidden="true"><i class="bi bi-dot"></i></span>
                                <div class="min-w-0">
                                    <strong>{{ activity.title }}</strong>
                                    <span class="d-block text-secondary text-truncate">{{ activity.detail }}</span>
                                    <small class="text-secondary">{{ formatDateTime(activity.created_at) }}</small>
                                </div>
                            </li>
                        </ol>
                        <p v-else class="empty-state mb-0">{{ loading ? 'Loading recent activity...' : 'No activity to show yet.' }}</p>
                    </div>
                </section>
            </div>
        </div>

        <p v-if="data?.generated_at" class="dashboard-updated text-secondary small text-end mt-3 mb-0">
            Updated {{ formatDateTime(data.generated_at) }} · refreshes automatically while this page is open
        </p>
    </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { RouterLink } from 'vue-router'
import { dashboardApi } from '../services/dashboardApi'

const loading = ref(false)
const errorMessage = ref('')
const authRequired = ref(false)
const data = ref(null)
const now = new Date()
const selectedMonth = ref(`${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`)
const attendanceForm = reactive({
    teacher_id: '',
    attendance_date: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`,
    status: 1
})
const savingAttendance = ref(false)
const attendanceMessage = ref('')
const attendanceError = ref('')
const selectedMonthLabel = computed(() => {
    const [year, month] = selectedMonth.value.split('-').map(Number)
    return new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 1))
})
const summaryCards = computed(() => [
    { label: 'Students', value: data.value?.record_counts?.students, caption: `${displayNumber(data.value?.student_status?.active)} enrolled`, icon: 'bi-people', tone: 'blue' },
    { label: 'Teachers', value: data.value?.record_counts?.teachers, caption: `${displayNumber(data.value?.teacher_status?.active)} active`, icon: 'bi-person-workspace', tone: 'violet' },
    { label: 'Classes', value: data.value?.record_counts?.classes, caption: 'Registered classes', icon: 'bi-easel', tone: 'teal' },
    { label: 'Beds available', value: data.value?.hostel?.available_beds, caption: `${displayNumber(data.value?.hostel?.occupied_beds)} currently occupied`, icon: 'bi-building-check', tone: 'amber' }
])
const attendanceStatuses = [
    { key: 'present', label: 'Present' },
    { key: 'absent', label: 'Absent' },
    { key: 'late', label: 'Late' }
]
const chartPanels = computed(() => [
    {
        title: 'Monthly admissions',
        id: 'admissions-chart-heading',
        eyebrow: 'ENROLLMENT',
        icon: 'bi-person-plus',
        series: data.value?.admissions_chart || [],
        format: 'number'
    },
    {
        title: 'Monthly fee collection',
        id: 'fee-collection-chart-heading',
        eyebrow: 'FINANCE',
        icon: 'bi-cash-stack',
        series: data.value?.fees?.collection_chart || [],
        format: 'money'
    }
])
const moduleCards = [
    { key: 'students', label: 'Students', icon: 'bi-people' },
    { key: 'teachers', label: 'Teachers', icon: 'bi-person-workspace' },
    { key: 'classes', label: 'Classes', icon: 'bi-easel' },
    { key: 'subjects', label: 'Subjects', icon: 'bi-book' },
    { key: 'attendance', label: 'Attendance', icon: 'bi-calendar-check' },
    { key: 'exams', label: 'Exams', icon: 'bi-journal-text' },
    { key: 'results', label: 'Results', icon: 'bi-award' },
    { key: 'fees', label: 'Fees', icon: 'bi-cash-stack' },
    { key: 'departments', label: 'Departments', icon: 'bi-building' },
    { key: 'designations', label: 'Designations', icon: 'bi-person-badge' },
    { key: 'shifts', label: 'Shifts', icon: 'bi-clock-history' },
    { key: 'groups', label: 'Groups', icon: 'bi-collection' },
    { key: 'sections', label: 'Sections', icon: 'bi-list-columns' },
    { key: 'student_sessions', label: 'Student sessions', icon: 'bi-calendar3' },
    { key: 'hostel_management', label: 'Hostel management', icon: 'bi-house-door' },
    { key: 'teacher_leaves', label: 'Teacher leaves', icon: 'bi-calendar2-week' }
]
const attendanceBars = computed(() => {
    const days = data.value?.attendance?.daily || []
    const totals = days.map((day) => ({
        date: day.date,
        present: Number(day.present || 0) + Number(day.teacher_present || 0),
        absent: Number(day.absent || 0) + Number(day.teacher_absent || 0),
        late: Number(day.late || 0) + Number(day.teacher_late || 0)
    }))
    const max = Math.max(...totals.map((day) => day.present + day.absent + day.late), 0)

    return totals.map((day, index) => {
        const total = day.present + day.absent + day.late
        const dateNumber = Number(day.date.slice(-2))
        return {
            ...day,
            total,
            label: dateNumber === 1 || dateNumber % 5 === 0 || index === totals.length - 1 ? String(dateNumber) : '',
            height: max > 0 ? Math.max(total > 0 ? 4 : 0, (total / max) * 100) : 0,
            presentPercent: total > 0 ? (day.present / total) * 100 : 0,
            absentPercent: total > 0 ? (day.absent / total) * 100 : 0,
            latePercent: total > 0 ? (day.late / total) * 100 : 0
        }
    })
})
const occupancyValue = computed(() => Math.min(100, Math.max(0, Number(data.value?.hostel?.occupancy_rate) || 0)))
let refreshTimer
let latestRequest = 0

function displayNumber(value) {
    if (value === undefined || value === null || !Number.isFinite(Number(value))) {
        return loading.value ? '…' : '—'
    }

    return new Intl.NumberFormat().format(Number(value))
}

function formatMoney(value) {
    if (value === undefined || value === null || !Number.isFinite(Number(value))) {
        return loading.value ? '…' : '—'
    }

    return `৳${new Intl.NumberFormat('en-BD', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(Number(value))}`
}

function shortMoney(value) {
    const amount = Number(value)
    if (!Number.isFinite(amount)) {
        return '—'
    }

    return amount >= 1000000 ? `৳${(amount / 1000000).toFixed(1)}m`
        : amount >= 1000 ? `৳${(amount / 1000).toFixed(1)}k`
            : `৳${Math.round(amount)}`
}

function chartBarHeight(value, series) {
    const amount = Number(value) || 0
    const max = Math.max(...series.map((item) => Number(item.value) || 0), 0)

    return max > 0 ? Math.max(amount > 0 ? 4 : 0, (amount / max) * 100) : 0
}

function formatDate(value) {
    if (!value) {
        return '—'
    }

    const date = new Date(`${value}T00:00:00`)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

function formatDateTime(value) {
    if (!value) {
        return '—'
    }

    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }).format(date)
}

function formatPercent(value) {
    const number = Number(value)
    return Number.isFinite(number) ? number.toFixed(1) : '0.0'
}

function apiErrorMessage(error) {
    if (error?.response?.status === 401) {
        return 'Please sign in to view dashboard data.'
    }
    if (error?.response?.status === 403) {
        return 'Your account does not have permission to view dashboard data.'
    }

    const validationErrors = error?.response?.data?.errors
    if (validationErrors) {
        return Object.values(validationErrors).flat().join(' ')
    }

    return error?.response?.data?.message
        || error?.message
        || 'Unable to connect to the school API. Check the API URL and try again.'
}

async function loadDashboard() {
    const requestId = ++latestRequest
    loading.value = true
    errorMessage.value = ''
    authRequired.value = false

    try {
        const [year, month] = selectedMonth.value.split('-').map(Number)
        const response = await dashboardApi.summary({ year, month })
        const result = response?.data?.data

        if (!result || typeof result.record_counts !== 'object' || !Array.isArray(result.admissions_chart)
            || !Array.isArray(result.fees?.collection_chart) || !Array.isArray(result.attendance?.daily)
            || !Array.isArray(result.active_teachers) || !Array.isArray(result.latest_records)
            || !Array.isArray(result.recent_activities)) {
            throw new Error('The dashboard API returned an incomplete response.')
        }

        if (requestId === latestRequest) {
            data.value = result
            if (!result.active_teachers.some((teacher) => Number(teacher.id) === Number(attendanceForm.teacher_id))) {
                attendanceForm.teacher_id = result.active_teachers[0]?.id ?? ''
            }
        }
    } catch (error) {
        if (requestId === latestRequest) {
            errorMessage.value = apiErrorMessage(error)
            authRequired.value = error?.response?.status === 401
        }
    } finally {
        if (requestId === latestRequest) {
            loading.value = false
        }
    }
}

async function saveTeacherAttendance() {
    if (savingAttendance.value) {
        return
    }

    savingAttendance.value = true
    attendanceMessage.value = ''
    attendanceError.value = ''

    try {
        const response = await dashboardApi.recordTeacherAttendance({ ...attendanceForm })
        if (!response?.data?.data?.id) {
            throw new Error('The teacher attendance API returned an incomplete response.')
        }
        attendanceMessage.value = 'Teacher attendance saved.'
        await loadDashboard()
    } catch (error) {
        attendanceError.value = apiErrorMessage(error)
        authRequired.value = error?.response?.status === 401
    } finally {
        savingAttendance.value = false
    }
}

function refreshWhenVisible() {
    if (document.visibilityState === 'visible') {
        loadDashboard()
    }
}

watch(selectedMonth, () => {
    if (data.value) {
        loadDashboard()
    }
})

onMounted(() => {
    loadDashboard()
    refreshTimer = window.setInterval(refreshWhenVisible, 60000)
    window.addEventListener('focus', refreshWhenVisible)
    document.addEventListener('visibilitychange', refreshWhenVisible)
})

onBeforeUnmount(() => {
    window.clearInterval(refreshTimer)
    window.removeEventListener('focus', refreshWhenVisible)
    document.removeEventListener('visibilitychange', refreshWhenVisible)
})
</script>

<style scoped>
.school-dashboard {
    --dashboard-ink: #17233b;
    --dashboard-muted: #6b7890;
    --dashboard-border: #e7edf5;
    color: var(--dashboard-ink);
    max-width: 1800px;
}

.dashboard-header h1,
.dashboard-panel h2,
.section-heading h2 {
    color: var(--dashboard-ink);
    font-weight: 700;
    letter-spacing: -.025em;
}

.dashboard-eyebrow {
    color: #64748b;
    font-size: .68rem;
    font-weight: 800;
    letter-spacing: .11em;
}

.summary-card,
.module-card,
.dashboard-panel {
    border: 1px solid var(--dashboard-border);
    border-radius: 1rem;
    box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045);
}

.summary-card {
    border-top: 3px solid var(--card-accent, #2563eb);
    overflow: hidden;
}

.summary-card--blue { --card-accent: #2563eb; --card-soft: #eff6ff; }
.summary-card--violet { --card-accent: #7c3aed; --card-soft: #f5f3ff; }
.summary-card--teal { --card-accent: #0f766e; --card-soft: #f0fdfa; }
.summary-card--amber { --card-accent: #d97706; --card-soft: #fffbeb; }

.summary-card__label {
    color: #58667d;
    font-size: .84rem;
    font-weight: 600;
}

.summary-card__value {
    color: var(--dashboard-ink);
    font-size: clamp(1.5rem, 2vw, 1.9rem);
    font-weight: 750;
    letter-spacing: -.04em;
    line-height: 1.2;
}

.summary-card__icon,
.module-card__icon,
.panel-icon {
    align-items: center;
    background: var(--card-soft, #eff6ff);
    border-radius: .8rem;
    color: var(--card-accent, #2563eb);
    display: inline-flex;
    flex: 0 0 2.5rem;
    height: 2.5rem;
    justify-content: center;
}

.summary-card__icon { font-size: 1.1rem; }
.module-card__icon { flex-basis: 2rem; height: 2rem; font-size: .95rem; }

.module-card .card-body { padding: .9rem; }
.module-card__value { color: var(--dashboard-ink); font-size: 1.2rem; font-weight: 750; }
.module-card__label { color: #526077; font-size: .82rem; font-weight: 650; }
.module-card small { display: block; font-size: .69rem; margin-top: .35rem; }

.dashboard-panel .card-body { padding: 1.25rem; }
.panel-icon--blue { --card-accent: #2563eb; --card-soft: #eff6ff; }
.panel-icon--violet { --card-accent: #7c3aed; --card-soft: #f5f3ff; }
.panel-icon--green { --card-accent: #0f766e; --card-soft: #f0fdfa; }
.panel-icon--amber { --card-accent: #b45309; --card-soft: #fffbeb; }

.status-tile {
    align-items: center;
    background: #f8fafc;
    border: 1px solid #edf1f6;
    border-radius: .8rem;
    display: flex;
    flex-direction: column;
    gap: .2rem;
    padding: .8rem .5rem;
}

.status-tile small { color: #64748b; font-size: .72rem; }
.status-tile strong { font-size: 1.35rem; line-height: 1.15; }
.status-tile--green strong { color: #047857; }
.status-tile--muted strong { color: #475569; }
.status-tile--amber strong { color: #b45309; }
.status-tile--red strong { color: #b91c1c; }

.monthly-chart {
    align-items: stretch;
    display: grid;
    gap: clamp(.2rem, .8vw, .65rem);
    grid-template-columns: repeat(12, minmax(0, 1fr));
    height: 11.5rem;
    padding-top: .5rem;
}

.monthly-chart__column {
    align-items: center;
    display: flex;
    flex-direction: column;
    min-width: 0;
}

.monthly-chart__value {
    color: #64748b;
    font-size: clamp(.48rem, .65vw, .65rem);
    height: 1.2rem;
    overflow: hidden;
    text-align: center;
    white-space: nowrap;
    width: 100%;
}

.monthly-chart__track {
    align-items: flex-end;
    background: #f1f5f9;
    border-radius: .35rem .35rem 0 0;
    display: flex;
    flex: 1;
    justify-content: center;
    overflow: hidden;
    width: min(100%, 2rem);
}

.monthly-chart__bar {
    background: linear-gradient(180deg, #14b8a6, #0f766e);
    border-radius: .35rem .35rem 0 0;
    display: block;
    min-height: 0;
    transition: height .25s ease;
    width: 100%;
}

.monthly-chart__column small {
    color: #64748b;
    font-size: .65rem;
    margin-top: .4rem;
}

.chart-legend {
    color: #64748b;
    display: flex;
    flex-wrap: wrap;
    font-size: .75rem;
    gap: .5rem 1rem;
}

.chart-legend span,
.attendance-summary__row > span {
    align-items: center;
    display: inline-flex;
    gap: .4rem;
}

.legend-dot {
    border-radius: 50%;
    display: inline-block;
    flex: 0 0 .55rem;
    height: .55rem;
    width: .55rem;
}

.legend-dot--present { background: #10b981; }
.legend-dot--absent { background: #ef4444; }
.legend-dot--late { background: #f59e0b; }

.attendance-chart {
    align-items: flex-end;
    border-bottom: 1px solid #e2e8f0;
    display: grid;
    gap: 2px;
    grid-template-columns: repeat(var(--attendance-days, 31), minmax(0, 1fr));
    height: 10rem;
    padding: 0 .1rem;
}

.attendance-chart__column {
    align-items: center;
    display: flex;
    flex-direction: column;
    height: 100%;
    justify-content: flex-end;
    min-width: 0;
}

.attendance-chart__bar {
    background: #f1f5f9;
    border-radius: 3px 3px 0 0;
    display: flex;
    flex-direction: column;
    justify-content: flex-end;
    max-width: 1.15rem;
    min-height: 0;
    overflow: hidden;
    width: 100%;
}

.attendance-chart__segment { display: block; min-height: 0; width: 100%; }
.attendance-chart__segment--present { background: #10b981; }
.attendance-chart__segment--absent { background: #ef4444; }
.attendance-chart__segment--late { background: #f59e0b; }
.attendance-chart__column small { color: #64748b; font-size: .58rem; height: 1rem; }

.attendance-summary__total,
.attendance-summary__row,
.metric-list > div {
    align-items: center;
    display: flex;
    justify-content: space-between;
    gap: .75rem;
}

.attendance-summary__total {
    border-bottom: 1px solid #edf1f6;
    color: #334155;
    font-size: .84rem;
    margin-bottom: .65rem;
    padding-bottom: .65rem;
}

.attendance-summary__total strong { color: var(--dashboard-ink); font-size: 1.2rem; }
.attendance-summary__row { color: #64748b; font-size: .82rem; padding: .27rem 0; }
.attendance-summary__row strong,
.metric-list strong { color: var(--dashboard-ink); font-weight: 700; }

.metric-list { display: grid; gap: .75rem; }
.metric-list > div { border-bottom: 1px solid #f0f3f7; color: #64748b; font-size: .82rem; padding-bottom: .55rem; }
.metric-list > div:last-child { border-bottom: 0; padding-bottom: 0; }

.finance-highlight {
    background: #f0fdfa;
    border-radius: .75rem;
    display: flex;
    flex-direction: column;
    gap: .25rem;
    padding: .85rem;
}

.finance-highlight small { color: #0f766e; font-size: .72rem; }
.finance-highlight strong { color: #115e59; font-size: 1.3rem; }
.occupancy-rate { color: #0f766e; font-size: 1.1rem; }

.progress { background: #e9f4f2; border-radius: 99px; height: .55rem; }
.progress-bar { background: linear-gradient(90deg, #14b8a6, #0f766e); border-radius: inherit; }

.panel-heading { border-bottom: 1px solid #edf1f6; }
.dashboard-table { font-size: .83rem; }
.dashboard-table thead th { background: #f8fafc; border-bottom-color: #edf1f6; color: #64748b; font-size: .7rem; font-weight: 700; letter-spacing: .04em; padding: .75rem 1rem; text-transform: uppercase; white-space: nowrap; }
.dashboard-table tbody td { border-bottom-color: #f0f3f7; padding: .75rem 1rem; }
.dashboard-table tbody tr:last-child td { border-bottom: 0; }
.table-empty { color: #64748b; padding: 2rem !important; text-align: center; }

.module-pill {
    background: #f1f5f9;
    border-radius: 99px;
    color: #475569;
    display: inline-block;
    font-size: .7rem;
    font-weight: 650;
    padding: .28rem .55rem;
    white-space: nowrap;
}

.activity-list { list-style: none; padding: 0; }
.activity-list li { align-items: flex-start; display: flex; gap: .7rem; padding: .65rem 0; }
.activity-list li + li { border-top: 1px solid #f0f3f7; }
.activity-list li > div { font-size: .82rem; }
.activity-list li small { display: block; font-size: .7rem; margin-top: .15rem; }
.activity-marker { align-items: center; background: #e6f4f2; border-radius: 50%; color: #0f766e; display: inline-flex; flex: 0 0 1.8rem; height: 1.8rem; justify-content: center; }
.activity-marker i { font-size: 1.4rem; line-height: 1; }
.empty-state { color: #64748b; padding: 1.5rem .5rem; text-align: center; }
.dashboard-updated { font-size: .72rem; }

@media (max-width: 575.98px) {
    .dashboard-header .form-control { min-width: 9.5rem; }
    .monthly-chart { height: 9rem; }
    .monthly-chart__value { font-size: .48rem; }
    .attendance-chart { gap: 1px; height: 8rem; }
}
</style>

<template>
    <section class="container-fluid py-4 allocation-form-page">
        <header class="mb-4">
            <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
            <h1 class="h3 mb-1">Check in a student</h1>
            <p class="text-secondary mb-0">Assign an eligible student to an available bed.</p>
        </header>

        <div class="alert alert-info" role="note">
            Saving creates an active allocation and checks the student in immediately. The backend sets allocation status to
            <strong>active</strong>; it does not accept a separate status field. A working Student API at
            <code>GET /api/students</code> is required to populate the student selector.
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="initialize">Try again</button>
        </div>

        <div v-if="loading" class="card allocation-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading students and hostels...
            </div>
        </div>

        <form v-else ref="formElement" class="card allocation-form-card needs-validation" :class="{ 'was-validated': validated }" novalidate @submit.prevent="save">
            <div class="card-body p-3 p-lg-4">
                <div class="d-flex align-items-start gap-3 border-bottom pb-3 mb-4">
                    <span class="section-icon"><i class="bi bi-person-vcard" aria-hidden="true"></i></span>
                    <div>
                        <h2 class="h5 mb-1">Student and room assignment</h2>
                        <p class="text-secondary small mb-0">Required fields are marked with an asterisk.</p>
                    </div>
                </div>
                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-student">Student <span class="text-danger">*</span></label>
                        <select id="allocation-student" v-model="form.student_id" class="form-select" :disabled="studentLoading || !students.length" required>
                            <option disabled value="">{{ studentLoading ? 'Loading students...' : students.length ? 'Select a student' : 'Student choices unavailable' }}</option>
                            <option v-for="student in students" :key="student.id" :value="String(student.id)">{{ student.name || `Student #${student.id}` }}</option>
                        </select>
                        <div class="invalid-feedback">Select a student.</div>
                        <small v-if="studentError" class="text-danger d-block mt-1">{{ studentError }}</small>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-hostel">Hostel <span class="text-danger">*</span></label>
                        <select id="allocation-hostel" v-model="form.hostel_id" class="form-select" :disabled="hostelsLoading || !hostels.length" required @change="handleHostelChange">
                            <option disabled value="">Select a hostel</option>
                            <option v-for="hostel in hostels" :key="hostel.id" :value="String(hostel.id)">{{ hostel.name }}{{ hostel.gender ? ` (${hostel.gender})` : '' }}</option>
                        </select>
                        <div class="invalid-feedback">Select a hostel.</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-floor">Floor <span class="text-danger">*</span></label>
                        <select id="allocation-floor" v-model="form.hostel_floor_id" class="form-select" :disabled="!form.hostel_id || dropdownLoading.floors || !floors.length" required @change="handleFloorChange">
                            <option disabled value="">Select a floor</option>
                            <option v-for="floor in floors" :key="floor.id" :value="String(floor.id)">{{ floor.name || `Floor ${floor.floor_number}` }}</option>
                        </select>
                        <div class="invalid-feedback">Select a floor.</div>
                        <small v-if="dropdownLoading.floors" class="form-text text-secondary">Loading floors...</small>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-room">Room <span class="text-danger">*</span></label>
                        <select id="allocation-room" v-model="form.hostel_room_id" class="form-select" :disabled="!form.hostel_floor_id || dropdownLoading.rooms || !rooms.length" required @change="handleRoomChange">
                            <option disabled value="">Select a room</option>
                            <option v-for="room in rooms" :key="room.id" :value="String(room.id)">Room {{ room.room_number }}</option>
                        </select>
                        <div class="invalid-feedback">Select a room.</div>
                        <small v-if="dropdownLoading.rooms" class="form-text text-secondary">Loading rooms...</small>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-bed">Available bed <span class="text-danger">*</span></label>
                        <select id="allocation-bed" v-model="form.hostel_bed_id" class="form-select" :disabled="!form.hostel_room_id || dropdownLoading.beds || !beds.length" required>
                            <option disabled value="">Select an available bed</option>
                            <option v-for="bed in beds" :key="bed.id" :value="String(bed.id)">Bed {{ bed.bed_number }}</option>
                        </select>
                        <div class="invalid-feedback">Select an available bed.</div>
                        <small v-if="dropdownLoading.beds" class="form-text text-secondary">Loading available beds...</small>
                        <small v-else-if="form.hostel_room_id && !beds.length" class="form-text text-secondary">No available beds in this room.</small>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-date">Allocation / check-in date <span class="text-danger">*</span></label>
                        <input id="allocation-date" v-model="form.check_in_at" class="form-control" type="date" required>
                        <div class="invalid-feedback">Choose an allocation date.</div>
                    </div>

                    <div class="col-12 col-md-6">
                        <label class="form-label" for="allocation-rent">Monthly rent <span class="text-danger">*</span></label>
                        <div class="input-group">
                            <span class="input-group-text"><i class="bi bi-cash" aria-hidden="true"></i></span>
                            <input id="allocation-rent" v-model.trim="form.monthly_fee" class="form-control" type="number" min="0" max="99999999.99" step="0.01" inputmode="decimal" required>
                        </div>
                        <div class="invalid-feedback">Enter a non-negative amount with up to two decimal places.</div>
                    </div>

                    <div class="col-12">
                        <label class="form-label" for="allocation-notes">Notes</label>
                        <textarea id="allocation-notes" v-model.trim="form.notes" class="form-control" rows="3" placeholder="Optional allocation notes"></textarea>
                    </div>
                </div>
            </div>
            <div class="card-footer bg-white d-flex flex-wrap justify-content-end gap-2 p-3 p-lg-4">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelAllocationsIndex' }">Cancel</RouterLink>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving || dropdownLoading.floors || dropdownLoading.rooms || dropdownLoading.beds">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Checking in...' : 'Check in & allocate bed' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
import { onMounted, ref } from 'vue'
import { RouterLink, useRouter } from 'vue-router'
import { fetchAllPages, getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const router = useRouter()
const formElement = ref(null)
const students = ref([])
const hostels = ref([])
const floors = ref([])
const rooms = ref([])
const beds = ref([])
const loading = ref(true)
const studentLoading = ref(false)
const hostelsLoading = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')
const studentError = ref('')
const dropdownLoading = ref({ floors: false, rooms: false, beds: false })
const today = new Date()
today.setMinutes(today.getMinutes() - today.getTimezoneOffset())
const form = ref({
    student_id: '',
    hostel_id: '',
    hostel_floor_id: '',
    hostel_room_id: '',
    hostel_bed_id: '',
    check_in_at: today.toISOString().slice(0, 10),
    monthly_fee: '',
    notes: ''
})

async function initialize() {
    loading.value = true
    errorMessage.value = ''
    studentError.value = ''
    studentLoading.value = true
    hostelsLoading.value = true

    const [studentResult, hostelResult] = await Promise.allSettled([
        hostelApi.students(),
        fetchAllPages(hostelApi.hostels)
    ])

    if (studentResult.status === 'fulfilled') {
        const studentData = studentResult.value?.data?.data
        if (Array.isArray(studentData)) {
            students.value = studentData
        } else {
            students.value = []
            studentError.value = 'The Student API returned an invalid list response.'
        }
    } else {
        students.value = []
        studentError.value = getHostelApiErrorMessage(studentResult.reason)
    }

    if (hostelResult.status === 'fulfilled') {
        hostels.value = hostelResult.value.filter((hostel) => hostel.status === 'active')
    } else {
        hostels.value = []
        errorMessage.value = getHostelApiErrorMessage(hostelResult.reason)
    }

    studentLoading.value = false
    hostelsLoading.value = false
    loading.value = false
}

async function handleHostelChange() {
    form.value.hostel_floor_id = ''
    form.value.hostel_room_id = ''
    form.value.hostel_bed_id = ''
    floors.value = []
    rooms.value = []
    beds.value = []
    if (!form.value.hostel_id) return

    dropdownLoading.value.floors = true
    errorMessage.value = ''
    try {
        floors.value = await fetchAllPages(hostelApi.floors, { hostel_id: Number(form.value.hostel_id) })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        dropdownLoading.value.floors = false
    }
}

async function handleFloorChange() {
    form.value.hostel_room_id = ''
    form.value.hostel_bed_id = ''
    rooms.value = []
    beds.value = []
    if (!form.value.hostel_floor_id) return

    dropdownLoading.value.rooms = true
    errorMessage.value = ''
    try {
        rooms.value = await fetchAllPages(hostelApi.rooms, {
            hostel_floor_id: Number(form.value.hostel_floor_id),
            status: 'active'
        })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        dropdownLoading.value.rooms = false
    }
}

async function handleRoomChange() {
    form.value.hostel_bed_id = ''
    beds.value = []
    if (!form.value.hostel_room_id) return

    dropdownLoading.value.beds = true
    errorMessage.value = ''
    try {
        beds.value = await fetchAllPages(hostelApi.availableBeds, {
            hostel_room_id: Number(form.value.hostel_room_id)
        })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        dropdownLoading.value.beds = false
    }
}

async function save() {
    validated.value = true
    if (!formElement.value?.reportValidity()) return
    if (!form.value.student_id || !form.value.hostel_id || !form.value.hostel_floor_id || !form.value.hostel_room_id || !form.value.hostel_bed_id) {
        errorMessage.value = 'Select a student, hostel, floor, room, and available bed before saving.'
        return
    }

    saving.value = true
    errorMessage.value = ''
    try {
        await hostelApi.createAllocation({
            student_id: Number(form.value.student_id),
            hostel_bed_id: Number(form.value.hostel_bed_id),
            check_in_at: form.value.check_in_at,
            monthly_fee: form.value.monthly_fee,
            notes: form.value.notes || null
        })
        await router.push({ name: 'HostelAllocationsIndex', query: { success: 'created' } })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        saving.value = false
    }
}

onMounted(initialize)
</script>

<style scoped>
.allocation-form-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.allocation-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
.section-icon { align-items: center; background: #eff6ff; border-radius: .75rem; color: #2563eb; display: inline-flex; flex: 0 0 2.5rem; height: 2.5rem; justify-content: center; }
</style>

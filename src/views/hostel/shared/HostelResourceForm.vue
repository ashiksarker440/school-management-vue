<template>
    <section class="container-fluid py-4 resource-form-page">
        <header class="mb-4">
            <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
            <h1 class="h3 mb-1">{{ mode === 'create' ? `Add ${module.singular}` : `Edit ${module.singular}` }}</h1>
            <p class="text-secondary mb-0">{{ mode === 'create' ? `Create a ${module.singular.toLowerCase()} using the existing Hostel API fields.` : `Update this ${module.singular.toLowerCase()} record.` }}</p>
        </header>

        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span><strong>{{ errorTitle }}</strong> {{ errorMessage }}</span>
            <button v-if="loadingError" class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="initialize">Try again</button>
        </div>
        <div class="alert alert-info" role="note">{{ module.notice }}</div>

        <div v-if="loading" class="card resource-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                {{ mode === 'edit' ? `Loading ${module.singular.toLowerCase()}...` : 'Loading hostel choices...' }}
            </div>
        </div>

        <form v-else ref="formElement" class="card resource-form-card needs-validation" :class="{ 'was-validated': validated }" novalidate @submit.prevent="save">
            <div class="card-body p-3 p-lg-4">
                <h2 class="h5 mb-4">{{ module.singular }} information</h2>
                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="resource-hostel">Hostel <span class="text-danger">*</span></label>
                        <select id="resource-hostel" v-model="form.hostel_id" class="form-select" required @change="handleHostelChange">
                            <option disabled value="">Select a hostel</option>
                            <option v-for="hostel in hostels" :key="hostel.id" :value="String(hostel.id)">{{ hostel.name }} ({{ hostel.gender }})</option>
                        </select>
                        <div class="invalid-feedback">Select a hostel.</div>
                        <small v-if="!hostels.length && !loading" class="form-text text-secondary">No hostels were returned by the API.</small>
                    </div>

                    <template v-if="entity === 'floor'">
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="floor-number">Floor Number <span class="text-danger">*</span></label>
                            <input id="floor-number" v-model="form.floor_number" class="form-control" type="number" min="0" max="65535" step="1" required>
                            <div class="invalid-feedback">Enter a whole number from 0 to 65535.</div>
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="floor-name">Floor Name</label>
                            <input id="floor-name" v-model.trim="form.name" class="form-control" type="text" maxlength="80">
                        </div>
                        <div class="col-12">
                            <label class="form-label" for="floor-description">Description</label>
                            <textarea id="floor-description" v-model.trim="form.notes" class="form-control" rows="3"></textarea>
                            <small class="form-text text-secondary">Saved in the Laravel <code>notes</code> column; a separate description column does not exist.</small>
                        </div>
                    </template>

                    <template v-else-if="entity === 'room'">
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="room-floor">Floor <span class="text-danger">*</span></label>
                            <select id="room-floor" v-model="form.hostel_floor_id" class="form-select" :disabled="!form.hostel_id || dropdownLoading.floors" required>
                                <option disabled value="">Select a floor</option>
                                <option v-for="floor in floors" :key="floor.id" :value="String(floor.id)">{{ floor.name || `Floor ${floor.floor_number}` }}</option>
                            </select>
                            <div class="invalid-feedback">Select a floor.</div>
                            <small v-if="dropdownLoading.floors" class="form-text text-secondary">Loading floors...</small>
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="room-number">Room Number <span class="text-danger">*</span></label>
                            <input id="room-number" v-model.trim="form.room_number" class="form-control" type="text" maxlength="40" required>
                            <div class="invalid-feedback">Enter a room number (maximum 40 characters).</div>
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="room-type">Room Type</label>
                            <input id="room-type" v-model.trim="form.room_type" class="form-control" type="text" maxlength="80">
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="room-status">Status</label>
                            <select id="room-status" v-model="form.status" class="form-select" required>
                                <option value="active">Active</option>
                                <option value="inactive">Inactive</option>
                            </select>
                        </div>
                        <div class="col-12">
                            <label class="form-label" for="room-description">Description</label>
                            <textarea id="room-description" v-model.trim="form.notes" class="form-control" rows="3"></textarea>
                            <small class="form-text text-secondary">Saved in the Laravel <code>notes</code> column. Room capacity is not supported by this API.</small>
                        </div>
                    </template>

                    <template v-else>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="bed-floor">Floor <span class="text-danger">*</span></label>
                            <select id="bed-floor" v-model="form.hostel_floor_id" class="form-select" :disabled="!form.hostel_id || dropdownLoading.floors" required @change="handleFloorChange">
                                <option disabled value="">Select a floor</option>
                                <option v-for="floor in floors" :key="floor.id" :value="String(floor.id)">{{ floor.name || `Floor ${floor.floor_number}` }}</option>
                            </select>
                            <div class="invalid-feedback">Select a floor.</div>
                            <small v-if="dropdownLoading.floors" class="form-text text-secondary">Loading floors...</small>
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="bed-room">Room <span class="text-danger">*</span></label>
                            <select id="bed-room" v-model="form.hostel_room_id" class="form-select" :disabled="!form.hostel_floor_id || dropdownLoading.rooms" required>
                                <option disabled value="">Select a room</option>
                                <option v-for="room in rooms" :key="room.id" :value="String(room.id)">Room {{ room.room_number }}</option>
                            </select>
                            <div class="invalid-feedback">Select a room.</div>
                            <small v-if="dropdownLoading.rooms" class="form-text text-secondary">Loading rooms...</small>
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="bed-number">Bed Number <span class="text-danger">*</span></label>
                            <input id="bed-number" v-model.trim="form.bed_number" class="form-control" type="text" maxlength="40" required>
                            <div class="invalid-feedback">Enter a bed number (maximum 40 characters).</div>
                        </div>
                        <div class="col-12 col-md-6">
                            <label class="form-label" for="bed-status">Bed Status</label>
                            <select id="bed-status" v-model="form.status" class="form-select" required>
                                <option value="available">Available</option>
                                <option v-if="form.status === 'occupied'" value="occupied" disabled>Occupied (allocation-managed)</option>
                                <option value="maintenance">Maintenance</option>
                                <option value="inactive">Inactive</option>
                            </select>
                            <small class="form-text text-secondary">Occupied beds are managed by student allocations. Monthly rent is not supported by the API.</small>
                        </div>
                        <div class="col-12">
                            <label class="form-label" for="bed-notes">Notes</label>
                            <textarea id="bed-notes" v-model.trim="form.notes" class="form-control" rows="3"></textarea>
                        </div>
                    </template>
                </div>
            </div>

            <div class="card-footer bg-white d-flex flex-wrap justify-content-end gap-2 p-3 p-lg-4">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: module.indexRoute }">Cancel</RouterLink>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving || dropdownLoading.floors || dropdownLoading.rooms">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Saving...' : mode === 'create' ? `Save ${module.singular}` : 'Save Changes' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
/* global defineProps */

import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { fetchAllPages, getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const props = defineProps({
    entity: {
        type: String,
        required: true,
        validator: (value) => ['floor', 'room', 'bed'].includes(value)
    },
    mode: {
        type: String,
        required: true,
        validator: (value) => ['create', 'edit'].includes(value)
    }
})

const modules = {
    floor: {
        singular: 'Floor',
        indexRoute: 'HostelFloorsIndex',
        notice: 'The floor API stores name, floor number, hostel, and notes. It has no status column; Description is mapped to notes.'
    },
    room: {
        singular: 'Room',
        indexRoute: 'HostelRoomsIndex',
        notice: 'The room API supports room number, type, status, floor, and notes. Capacity has no database column; Description is mapped to notes.'
    },
    bed: {
        singular: 'Bed',
        indexRoute: 'HostelBedsIndex',
        notice: 'The bed API supports bed number, room, status, and notes. Monthly rent has no database column; occupied status is managed by allocations.'
    }
}

const module = modules[props.entity]
const route = useRoute()
const router = useRouter()
const formElement = ref(null)
const hostels = ref([])
const floors = ref([])
const rooms = ref([])
const loading = ref(true)
const loadingError = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')
const errorOperation = ref('load')
const originalBedStatus = ref('')
const dropdownLoading = ref({ floors: false, rooms: false })
const form = ref({
    hostel_id: '',
    floor_number: '',
    name: '',
    notes: '',
    hostel_floor_id: '',
    room_number: '',
    room_type: '',
    hostel_room_id: '',
    bed_number: '',
    status: props.entity === 'bed' ? 'available' : 'active'
})

const isEditing = computed(() => props.mode === 'edit')
const errorTitle = computed(() => errorOperation.value === 'load'
    ? `Could not load ${module.singular.toLowerCase()}.`
    : `Could not save ${module.singular.toLowerCase()}.`)

async function initialize() {
    loading.value = true
    loadingError.value = false
    errorOperation.value = 'load'
    errorMessage.value = ''

    try {
        hostels.value = await fetchAllPages(hostelApi.hostels)
        if (isEditing.value) {
            await loadExistingRecord()
        }
    } catch (error) {
        loadingError.value = true
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function loadExistingRecord() {
    const id = route.params.id
    let response
    if (props.entity === 'floor') response = await hostelApi.floor(id)
    if (props.entity === 'room') response = await hostelApi.room(id)
    if (props.entity === 'bed') response = await hostelApi.bed(id)

    const record = response?.data?.data
    if (!record || record.id === undefined) {
        throw new Error('The API returned an invalid record.')
    }

    if (props.entity === 'floor') {
        form.value.hostel_id = String(record.hostel_id)
        form.value.floor_number = String(record.floor_number)
        form.value.name = record.name || ''
        form.value.notes = record.notes || ''
    } else if (props.entity === 'room') {
        const hostelId = record.floor?.hostel_id
        if (!hostelId) throw new Error('The room response did not include its parent hostel.')
        form.value.hostel_id = String(hostelId)
        await loadFloors(hostelId)
        form.value.hostel_floor_id = String(record.hostel_floor_id)
        form.value.room_number = record.room_number || ''
        form.value.room_type = record.room_type || ''
        form.value.status = record.status || 'active'
        form.value.notes = record.notes || ''
    } else {
        const hostelId = record.room?.floor?.hostel_id
        const floorId = record.room?.hostel_floor_id
        if (!hostelId || !floorId) throw new Error('The bed response did not include its hostel and floor relationships.')
        form.value.hostel_id = String(hostelId)
        await loadFloors(hostelId)
        form.value.hostel_floor_id = String(floorId)
        await loadRooms(floorId)
        form.value.hostel_room_id = String(record.hostel_room_id)
        form.value.bed_number = record.bed_number || ''
        form.value.status = record.status || 'available'
        form.value.notes = record.notes || ''
        originalBedStatus.value = record.status || ''
    }
}

async function loadFloors(hostelId) {
    dropdownLoading.value.floors = true
    try {
        floors.value = await fetchAllPages(hostelApi.floors, { hostel_id: Number(hostelId) })
    } finally {
        dropdownLoading.value.floors = false
    }
}

async function loadRooms(floorId) {
    dropdownLoading.value.rooms = true
    try {
        rooms.value = await fetchAllPages(hostelApi.rooms, { hostel_floor_id: Number(floorId) })
    } finally {
        dropdownLoading.value.rooms = false
    }
}

async function handleHostelChange() {
    form.value.hostel_floor_id = ''
    form.value.hostel_room_id = ''
    floors.value = []
    rooms.value = []
    if (props.entity === 'floor' || !form.value.hostel_id) return

    try {
        await loadFloors(form.value.hostel_id)
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    }
}

async function handleFloorChange() {
    form.value.hostel_room_id = ''
    rooms.value = []
    if (props.entity !== 'bed' || !form.value.hostel_floor_id) return

    try {
        await loadRooms(form.value.hostel_floor_id)
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    }
}

async function save() {
    validated.value = true
    if (!formElement.value?.reportValidity()) return

    saving.value = true
    loadingError.value = false
    errorOperation.value = 'save'
    errorMessage.value = ''

    try {
        const payload = buildPayload()
        const id = route.params.id
        if (isEditing.value) {
            if (props.entity === 'floor') await hostelApi.updateFloor(id, payload)
            if (props.entity === 'room') await hostelApi.updateRoom(id, payload)
            if (props.entity === 'bed') await hostelApi.updateBed(id, payload)
        } else {
            if (props.entity === 'floor') await hostelApi.createFloor(payload)
            if (props.entity === 'room') await hostelApi.createRoom(payload)
            if (props.entity === 'bed') await hostelApi.createBed(payload)
        }

        await router.push({
            name: module.indexRoute,
            query: { success: isEditing.value ? 'updated' : 'created' }
        })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        saving.value = false
    }
}

function buildPayload() {
    if (props.entity === 'floor') {
        return {
            hostel_id: Number(form.value.hostel_id),
            floor_number: Number(form.value.floor_number),
            name: form.value.name.trim() || null,
            notes: form.value.notes.trim() || null
        }
    }
    if (props.entity === 'room') {
        return {
            hostel_floor_id: Number(form.value.hostel_floor_id),
            room_number: form.value.room_number.trim(),
            room_type: form.value.room_type.trim() || null,
            status: form.value.status,
            notes: form.value.notes.trim() || null
        }
    }

    const payload = {
        hostel_room_id: Number(form.value.hostel_room_id),
        bed_number: form.value.bed_number.trim(),
        notes: form.value.notes.trim() || null
    }
    if (!(isEditing.value && originalBedStatus.value === 'occupied' && form.value.status === 'occupied')) {
        payload.status = form.value.status
    }

    return payload
}

onMounted(initialize)
</script>

<style scoped>
.resource-form-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.resource-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
</style>

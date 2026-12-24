<template>
    <section class="container-fluid py-4 resource-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">{{ module.title }}</h1>
                <p class="text-secondary mb-0">Manage {{ module.title.toLowerCase() }} and their hostel locations.</p>
            </div>
            <RouterLink class="btn btn-primary d-inline-flex align-items-center gap-2" :to="{ name: module.createRoute }">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                Add {{ module.singular }}
            </RouterLink>
        </header>

        <div class="alert alert-info" role="note">
            {{ module.notice }}
            Search is performed locally over the paginated API results because this endpoint has no search parameter.
        </div>
        <div v-if="successMessage" class="alert alert-success alert-dismissible" role="status">
            {{ successMessage }}
            <button type="button" class="btn-close" aria-label="Dismiss" @click="successMessage = ''"></button>
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadData">Try again</button>
        </div>

        <section class="card resource-card">
            <div class="card-header bg-white border-0 p-3 p-lg-4">
                <div class="row g-3 align-items-end">
                    <div class="col-12 col-lg">
                        <h2 class="h5 mb-1">{{ module.title }} directory</h2>
                        <p class="text-secondary small mb-0">{{ filteredItems.length }} {{ filteredItems.length === 1 ? module.singular.toLowerCase() : module.plural.toLowerCase() }} found</p>
                    </div>
                    <div class="col-12 col-sm-6 col-lg-3">
                        <label class="form-label small" for="filter-hostel">Hostel</label>
                        <select id="filter-hostel" v-model="selectedHostel" class="form-select" @change="handleHostelChange">
                            <option value="">All hostels</option>
                            <option v-for="hostel in hostels" :key="hostel.id" :value="String(hostel.id)">{{ hostel.name }}</option>
                        </select>
                    </div>
                    <div v-if="entity !== 'floor'" class="col-12 col-sm-6 col-lg-3">
                        <label class="form-label small" for="filter-floor">Floor</label>
                        <select id="filter-floor" v-model="selectedFloor" class="form-select" :disabled="!selectedHostel" @change="handleFloorChange">
                            <option value="">All floors</option>
                            <option v-for="floor in visibleFloors" :key="floor.id" :value="String(floor.id)">
                                {{ floor.name || `Floor ${floor.floor_number}` }}
                            </option>
                        </select>
                    </div>
                    <div v-if="entity === 'bed'" class="col-12 col-sm-6 col-lg-3">
                        <label class="form-label small" for="filter-room">Room</label>
                        <select id="filter-room" v-model="selectedRoom" class="form-select" :disabled="!selectedFloor">
                            <option value="">All rooms</option>
                            <option v-for="room in visibleRooms" :key="room.id" :value="String(room.id)">{{ room.room_number }}</option>
                        </select>
                    </div>
                    <div class="col-12 col-lg-3">
                        <label class="visually-hidden" for="resource-search">Search {{ module.title.toLowerCase() }}</label>
                        <div class="input-group">
                            <span class="input-group-text bg-white"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input id="resource-search" v-model.trim="search" class="form-control" type="search" :placeholder="`Search ${module.title.toLowerCase()}...`">
                            <button v-if="search" class="btn btn-outline-secondary" type="button" @click="search = ''">Clear</button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 resource-table">
                    <thead>
                        <tr>
                            <th v-for="column in module.columns" :key="column.key" scope="col">{{ column.label }}</th>
                            <th scope="col" class="text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody v-if="pageItems.length">
                        <tr v-for="item in pageItems" :key="item.id">
                            <td v-for="column in module.columns" :key="column.key">
                                <span v-if="column.key === 'status'" class="status-badge" :class="statusClass(item.status)">
                                    {{ cellValue(item, column.key) }}
                                </span>
                                <span v-else>{{ cellValue(item, column.key) }}</span>
                            </td>
                            <td>
                                <div class="d-flex justify-content-end gap-1">
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: module.showRoute, params: { id: item.id } }" :aria-label="`View ${module.singular.toLowerCase()} ${item.id}`" title="View">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </RouterLink>
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: module.editRoute, params: { id: item.id } }" :aria-label="`Edit ${module.singular.toLowerCase()} ${item.id}`" title="Edit">
                                        <i class="bi bi-pencil" aria-hidden="true"></i>
                                    </RouterLink>
                                    <button class="btn btn-sm btn-light action-button action-button--danger" type="button" :disabled="deletingId === item.id" :aria-label="`Delete ${module.singular.toLowerCase()} ${item.id}`" title="Delete" @click="deleteItem(item)">
                                        <span v-if="deletingId === item.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                        <i v-else class="bi bi-trash3" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                    <tbody v-else>
                        <tr>
                            <td :colspan="module.columns.length + 1" class="table-empty">
                                <span v-if="loading"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Loading {{ module.title.toLowerCase() }}...</span>
                                <span v-else-if="errorMessage">{{ module.title }} are unavailable until the API request succeeds.</span>
                                <span v-else>No {{ module.plural.toLowerCase() }} match your filters.</span>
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
/* global defineProps */

import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { fetchAllPages, getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const props = defineProps({
    entity: {
        type: String,
        required: true,
        validator: (value) => ['floor', 'room', 'bed'].includes(value)
    }
})

const modules = {
    floor: {
        singular: 'Floor',
        plural: 'Floors',
        title: 'Floors',
        notice: 'Floor descriptions use the backend notes field. The floor API does not provide a status field.',
        createRoute: 'HostelFloorCreate',
        editRoute: 'HostelFloorEdit',
        showRoute: 'HostelFloorShow',
        columns: [
            { key: 'name', label: 'Floor name' },
            { key: 'floor_number', label: 'Floor number' },
            { key: 'hostel', label: 'Hostel' },
            { key: 'rooms_count', label: 'Rooms' },
            { key: 'notes', label: 'Description / notes' },
            { key: 'status', label: 'Status' }
        ]
    },
    room: {
        singular: 'Room',
        plural: 'Rooms',
        title: 'Rooms',
        notice: 'Room descriptions use the backend notes field. Capacity is not supported by the room migration or API.',
        createRoute: 'HostelRoomCreate',
        editRoute: 'HostelRoomEdit',
        showRoute: 'HostelRoomShow',
        columns: [
            { key: 'room_number', label: 'Room number' },
            { key: 'room_type', label: 'Room type' },
            { key: 'floor', label: 'Floor' },
            { key: 'hostel', label: 'Hostel' },
            { key: 'beds_count', label: 'Beds' },
            { key: 'capacity', label: 'Capacity' },
            { key: 'status', label: 'Status' }
        ]
    },
    bed: {
        singular: 'Bed',
        plural: 'Beds',
        title: 'Beds',
        notice: 'Monthly rent is not supported by the bed migration or API. Occupied status is managed by student allocations and cannot be set manually.',
        createRoute: 'HostelBedCreate',
        editRoute: 'HostelBedEdit',
        showRoute: 'HostelBedShow',
        columns: [
            { key: 'bed_number', label: 'Bed number' },
            { key: 'room', label: 'Room' },
            { key: 'floor', label: 'Floor' },
            { key: 'hostel', label: 'Hostel' },
            { key: 'monthly_rent', label: 'Monthly rent' },
            { key: 'status', label: 'Bed status' }
        ]
    }
}

const module = modules[props.entity]
const route = useRoute()
const hostels = ref([])
const floorRecords = ref([])
const roomRecords = ref([])
const items = ref([])
const loading = ref(false)
const deletingId = ref(null)
const errorMessage = ref('')
const successMessage = ref('')
const search = ref('')
const selectedHostel = ref('')
const selectedFloor = ref('')
const selectedRoom = ref('')
const page = ref(1)
const pageSize = 10

const visibleFloors = computed(() => floorRecords.value.filter((floor) => (
    !selectedHostel.value || String(floor.hostel_id) === selectedHostel.value
)))
const visibleRooms = computed(() => roomRecords.value.filter((room) => (
    !selectedFloor.value || String(room.hostel_floor_id) === selectedFloor.value
)))
const filteredItems = computed(() => {
    const query = search.value.toLowerCase()

    return items.value.filter((item) => {
        const itemHostelId = props.entity === 'floor'
            ? item.hostel_id
            : props.entity === 'room'
                ? item.floor?.hostel_id
                : item.room?.floor?.hostel_id
        const itemFloorId = props.entity === 'room'
            ? item.hostel_floor_id
            : props.entity === 'bed'
                ? item.room?.hostel_floor_id
                : null
        const itemRoomId = props.entity === 'bed' ? item.hostel_room_id : null

        if (selectedHostel.value && String(itemHostelId) !== selectedHostel.value) return false
        if (selectedFloor.value && String(itemFloorId) !== selectedFloor.value) return false
        if (selectedRoom.value && String(itemRoomId) !== selectedRoom.value) return false
        if (!query) return true

        return searchableValues(item).some((value) => String(value ?? '').toLowerCase().includes(query))
    })
})
const pageCount = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / pageSize)))
const pageItems = computed(() => filteredItems.value.slice((page.value - 1) * pageSize, page.value * pageSize))

async function loadData() {
    loading.value = true
    errorMessage.value = ''

    try {
        const listRequest = props.entity === 'floor'
            ? hostelApi.floors
            : props.entity === 'room'
                ? hostelApi.rooms
                : hostelApi.beds
        const tasks = [
            fetchAllPages(hostelApi.hostels),
            props.entity === 'floor' ? Promise.resolve([]) : fetchAllPages(hostelApi.floors),
            props.entity === 'bed' ? fetchAllPages(hostelApi.rooms) : Promise.resolve([]),
            fetchAllPages(listRequest)
        ]
        const [hostelData, floorsData, roomsData, itemData] = await Promise.all(tasks)

        hostels.value = hostelData
        floorRecords.value = props.entity === 'floor' ? itemData : floorsData
        roomRecords.value = roomsData
        items.value = itemData
        page.value = 1
    } catch (error) {
        items.value = []
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

function handleHostelChange() {
    selectedFloor.value = ''
    selectedRoom.value = ''
}

function handleFloorChange() {
    selectedRoom.value = ''
}

function searchableValues(item) {
    if (props.entity === 'floor') {
        return [item.name, item.floor_number, item.hostel?.name, item.notes]
    }
    if (props.entity === 'room') {
        return [item.room_number, item.room_type, item.floor?.name, item.floor?.floor_number, item.floor?.hostel?.name, item.notes, item.status]
    }
    return [
        item.bed_number,
        item.room?.room_number,
        item.room?.floor?.name,
        item.room?.floor?.floor_number,
        item.room?.floor?.hostel?.name,
        item.status
    ]
}

function cellValue(item, key) {
    if (key === 'hostel') {
        if (props.entity === 'floor') return item.hostel?.name || '—'
        if (props.entity === 'room') return item.floor?.hostel?.name || '—'
        return item.room?.floor?.hostel?.name || '—'
    }
    if (key === 'floor') {
        if (props.entity === 'room') return item.floor?.name || `Floor ${item.floor?.floor_number ?? '—'}`
        return item.room?.floor?.name || `Floor ${item.room?.floor?.floor_number ?? '—'}`
    }
    if (key === 'room') return item.room?.room_number || '—'
    if (key === 'name') return item.name || `Floor ${item.floor_number}`
    if (key === 'status') return props.entity === 'floor' ? 'Not tracked by API' : statusLabel(item.status)
    if (key === 'capacity' || key === 'monthly_rent') return 'Not supported by API'
    if (key === 'notes') return item.notes || '—'
    if (key === 'rooms_count' || key === 'beds_count') return item[key] ?? 0
    return item[key] ?? '—'
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function statusClass(status) {
    if (status === 'active' || status === 'available') return 'status-badge--good'
    if (status === 'occupied') return 'status-badge--occupied'
    if (status === 'maintenance' || status === 'inactive') return 'status-badge--muted'
    return 'status-badge--muted'
}

async function deleteItem(item) {
    const label = props.entity === 'floor'
        ? item.name || `Floor ${item.floor_number}`
        : props.entity === 'room'
            ? `Room ${item.room_number}`
            : `Bed ${item.bed_number}`

    if (!window.confirm(`Delete "${label}"? This action cannot be undone.`)) return

    deletingId.value = item.id
    errorMessage.value = ''

    try {
        const deleteRequest = props.entity === 'floor'
            ? hostelApi.deleteFloor
            : props.entity === 'room'
                ? hostelApi.deleteRoom
                : hostelApi.deleteBed
        await deleteRequest(item.id)
        successMessage.value = `${label} deleted successfully.`
        await loadData()
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        deletingId.value = null
    }
}

watch([search, selectedHostel, selectedFloor, selectedRoom], () => {
    page.value = 1
})

onMounted(() => {
    if (route.query.success === 'created') successMessage.value = `${module.singular} created successfully.`
    if (route.query.success === 'updated') successMessage.value = `${module.singular} updated successfully.`
    loadData()
})
</script>

<style scoped>
.resource-page { max-width: 1800px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.resource-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); overflow: hidden; }
.resource-table { min-width: 760px; }
.resource-table thead th { background: #f8fafc; border-bottom-color: #e7edf5; color: #64748b; font-size: .72rem; letter-spacing: .04em; padding: .8rem 1rem; text-transform: uppercase; white-space: nowrap; }
.resource-table tbody td { border-bottom-color: #edf1f6; color: #34425a; padding: .9rem 1rem; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 650; padding: .3rem .65rem; text-transform: capitalize; white-space: nowrap; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--occupied { background: #eff6ff; color: #1d4ed8; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
.action-button { align-items: center; display: inline-flex; height: 2rem; justify-content: center; width: 2rem; }
.action-button--danger { color: #dc2626; }
.action-button--danger:hover { background: #fef2f2; color: #b91c1c; }
.table-empty { color: #64748b !important; padding: 3rem 1rem !important; text-align: center; }
</style>

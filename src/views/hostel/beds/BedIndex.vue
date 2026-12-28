<template>
    <section class="container-fluid py-4 bed-management">
        <header class="bed-page-header d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Visual Bed Management</h1>
                <p class="text-secondary mb-0">View bed availability by hostel, floor, and room.</p>
            </div>
            <RouterLink class="btn btn-primary d-inline-flex align-items-center gap-2" :to="{ name: 'HostelBedCreate' }">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                Add Bed
            </RouterLink>
        </header>

        <div v-if="successMessage" class="alert alert-success alert-dismissible" role="status">
            {{ successMessage }}
            <button type="button" class="btn-close" aria-label="Dismiss" @click="successMessage = ''"></button>
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadData">Try again</button>
        </div>

        <div class="alert alert-info bed-api-note d-flex align-items-start gap-2" role="note">
            <i class="bi bi-info-circle mt-1" aria-hidden="true"></i>
            <span>Occupied status is managed by student allocations. Monthly rent is not supported by the bed API.</span>
        </div>

        <section class="bed-summary-grid mb-4" aria-label="Bed summary">
            <article
                v-for="card in summaryCards"
                :key="card.key"
                class="bed-summary-card"
                :class="`bed-summary-card--${card.key}`"
            >
                <span class="bed-summary-icon" aria-hidden="true"><i :class="`bi ${card.icon}`"></i></span>
                <div>
                    <p class="bed-summary-label mb-1">{{ card.label }}</p>
                    <p class="bed-summary-value mb-0">{{ card.value }}</p>
                </div>
            </article>
        </section>

        <section class="card bed-layout-card">
            <div class="card-header bed-layout-header">
                <div class="bed-filter-grid">
                    <div>
                        <label class="form-label small" for="bed-hostel-filter">Hostel / Block</label>
                        <select id="bed-hostel-filter" v-model="selectedHostel" class="form-select" :disabled="loading" @change="handleHostelChange">
                            <option value="">All hostels</option>
                            <option v-for="hostel in hostels" :key="hostel.id" :value="String(hostel.id)">{{ hostel.name }}</option>
                        </select>
                    </div>
                    <div>
                        <label class="form-label small" for="bed-floor-filter">Floor</label>
                        <select id="bed-floor-filter" v-model="selectedFloor" class="form-select" :disabled="loading || !selectedHostel" @change="handleFloorChange">
                            <option value="">All floors</option>
                            <option v-for="floor in visibleFloors" :key="floor.id" :value="String(floor.id)">{{ floorLabel(floor) }}</option>
                        </select>
                    </div>
                    <div>
                        <label class="form-label small" for="bed-room-filter">Room</label>
                        <select id="bed-room-filter" v-model="selectedRoom" class="form-select" :disabled="loading || !selectedFloor">
                            <option value="">All rooms</option>
                            <option v-for="room in visibleRooms" :key="room.id" :value="String(room.id)">Room {{ room.room_number }}</option>
                        </select>
                    </div>
                    <div>
                        <label class="form-label small" for="bed-search">Search beds</label>
                        <div class="input-group">
                            <span class="input-group-text"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input id="bed-search" v-model.trim="search" class="form-control" type="search" placeholder="Bed, room, floor, hostel...">
                            <button v-if="search" class="btn btn-outline-secondary" type="button" aria-label="Clear search" @click="search = ''">
                                <i class="bi bi-x-lg" aria-hidden="true"></i>
                            </button>
                        </div>
                    </div>
                </div>

                <div class="bed-layout-toolbar">
                    <p class="small text-secondary mb-0">
                        {{ filteredBeds.length }} {{ filteredBeds.length === 1 ? 'bed' : 'beds' }} match the current filters
                    </p>
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="!hasActiveFilters" @click="clearFilters">
                        <i class="bi bi-arrow-counterclockwise me-1" aria-hidden="true"></i>
                        Clear filters
                    </button>
                    <div class="bed-legend" role="list" aria-label="Bed status legend">
                        <span v-for="status in bedStatuses" :key="status.key" class="bed-legend-item" role="listitem">
                            <span class="bed-legend-dot" :class="`bed-legend-dot--${status.key}`" aria-hidden="true"></span>
                            {{ status.label }}
                        </span>
                    </div>
                </div>
            </div>

            <div v-if="loading" class="bed-empty-state" role="status">
                <span class="spinner-border text-primary" aria-hidden="true"></span>
                <p class="mb-0">Loading bed layout...</p>
            </div>
            <div v-else-if="pageGroups.length" class="bed-layout-groups">
                <section
                    v-for="(hostelGroup, hostelIndex) in pageGroups"
                    :key="hostelGroup.key"
                    class="hostel-layout-group"
                    :aria-labelledby="`bed-hostel-heading-${hostelIndex}`"
                >
                    <header class="hostel-group-heading">
                        <span class="hostel-group-icon" aria-hidden="true"><i class="bi bi-buildings"></i></span>
                        <div>
                            <h2 :id="`bed-hostel-heading-${hostelIndex}`" class="h5 mb-1">{{ hostelGroup.name }}</h2>
                            <p class="small text-secondary mb-0">{{ hostelGroup.bedCount }} {{ hostelGroup.bedCount === 1 ? 'bed' : 'beds' }} on this page</p>
                        </div>
                    </header>

                    <section
                        v-for="(floorGroup, floorIndex) in hostelGroup.floors"
                        :key="floorGroup.key"
                        class="floor-layout-group"
                        :aria-labelledby="`bed-floor-heading-${hostelIndex}-${floorIndex}`"
                    >
                        <div class="floor-group-heading">
                            <span class="floor-group-icon" aria-hidden="true"><i class="bi bi-layers"></i></span>
                            <h3 :id="`bed-floor-heading-${hostelIndex}-${floorIndex}`" class="h6 mb-0">{{ floorGroup.name }}</h3>
                            <span class="small text-secondary">{{ floorGroup.rooms.length }} {{ floorGroup.rooms.length === 1 ? 'room' : 'rooms' }}</span>
                        </div>

                        <div class="bed-room-grid">
                            <section v-for="roomGroup in floorGroup.rooms" :key="roomGroup.key" class="bed-room-group">
                                <header class="bed-room-heading">
                                    <div>
                                        <h4 class="h6 mb-1">{{ roomGroup.name }}</h4>
                                        <p v-if="roomGroup.roomType" class="small text-secondary mb-0">{{ roomGroup.roomType }}</p>
                                    </div>
                                    <span class="room-bed-count">{{ roomGroup.beds.length }} {{ roomGroup.beds.length === 1 ? 'bed' : 'beds' }}</span>
                                </header>

                                <div class="bed-card-grid">
                                    <article
                                        v-for="bed in roomGroup.beds"
                                        :key="bed.id"
                                        class="bed-card"
                                        :class="`bed-card--${statusTone(bed.status)}`"
                                    >
                                        <div class="bed-card-heading">
                                            <span class="bed-status-icon" aria-hidden="true">
                                                <svg class="bed-illustration" viewBox="0 0 64 64" fill="none" focusable="false">
                                                    <path d="M12 17v34M52 31v20M12 40h40M7 51h50" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" />
                                                    <path d="M12 29h9a8 8 0 0 1 8 8v3H12V29Z" fill="currentColor" fill-opacity="0.2" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
                                                    <path d="M29 32h14a9 9 0 0 1 9 9H29v-9Z" fill="currentColor" fill-opacity="0.12" stroke="currentColor" stroke-width="3" stroke-linejoin="round" />
                                                </svg>
                                            </span>
                                            <span class="bed-status-chip">{{ statusLabel(bed.status) }}</span>
                                        </div>
                                        <h5 class="bed-card-name mb-1">Bed {{ bed.bed_number || '—' }}</h5>
                                        <p class="small text-secondary mb-3">ID {{ bed.id }}</p>
                                        <div class="bed-card-actions">
                                            <RouterLink
                                                class="btn btn-sm btn-outline-secondary bed-action"
                                                :to="{ name: 'HostelBedShow', params: { id: bed.id } }"
                                                :aria-label="`View bed ${bed.bed_number}`"
                                                title="View"
                                            >
                                                <i class="bi bi-eye" aria-hidden="true"></i>
                                            </RouterLink>
                                            <RouterLink
                                                class="btn btn-sm btn-outline-secondary bed-action"
                                                :to="{ name: 'HostelBedEdit', params: { id: bed.id } }"
                                                :aria-label="`Edit bed ${bed.bed_number}`"
                                                title="Edit"
                                            >
                                                <i class="bi bi-pencil" aria-hidden="true"></i>
                                            </RouterLink>
                                            <button
                                                class="btn btn-sm btn-outline-secondary bed-action bed-action--delete"
                                                type="button"
                                                :disabled="deletingId === bed.id"
                                                :aria-label="`Delete bed ${bed.bed_number}`"
                                                title="Delete"
                                                @click="deleteBed(bed)"
                                            >
                                                <span v-if="deletingId === bed.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                                <i v-else class="bi bi-trash3" aria-hidden="true"></i>
                                            </button>
                                        </div>
                                    </article>
                                </div>
                            </section>
                        </div>
                    </section>
                </section>
            </div>
            <div v-else class="bed-empty-state">
                <i class="bi bi-grid-3x3-gap" aria-hidden="true"></i>
                <h2 class="h5 mb-1">{{ errorMessage ? 'Bed layout unavailable' : hasActiveFilters ? 'No matching beds' : 'No beds yet' }}</h2>
                <p class="text-secondary mb-3">
                    {{ errorMessage ? 'Retry the request to load the bed layout.' : hasActiveFilters ? 'Try a different search or clear the selected filters.' : 'Add a bed to start building the visual layout.' }}
                </p>
                <button v-if="hasActiveFilters && !errorMessage" class="btn btn-outline-secondary" type="button" @click="clearFilters">Clear filters</button>
                <RouterLink v-else-if="!errorMessage" class="btn btn-primary" :to="{ name: 'HostelBedCreate' }">Add the first bed</RouterLink>
            </div>

            <footer v-if="!loading" class="bed-pagination">
                <span class="small text-secondary">
                    Showing {{ firstVisibleBed }}–{{ lastVisibleBed }} of {{ filteredBeds.length }} beds
                </span>
                <div class="d-flex align-items-center gap-2">
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="page <= 1" @click="page -= 1">
                        <i class="bi bi-chevron-left me-1" aria-hidden="true"></i>Previous
                    </button>
                    <span class="small text-secondary page-indicator">Page {{ page }} of {{ pageCount }}</span>
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="page >= pageCount" @click="page += 1">
                        Next<i class="bi bi-chevron-right ms-1" aria-hidden="true"></i>
                    </button>
                </div>
            </footer>
        </section>
    </section>
</template>

<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { fetchAllPages, getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const hostels = ref([])
const floors = ref([])
const rooms = ref([])
const beds = ref([])
const loading = ref(false)
const deletingId = ref(null)
const errorMessage = ref('')
const successMessage = ref('')
const search = ref('')
const selectedHostel = ref('')
const selectedFloor = ref('')
const selectedRoom = ref('')
const page = ref(1)
const pageSize = 12

const bedStatuses = [
    { key: 'available', label: 'Available' },
    { key: 'occupied', label: 'Occupied' },
    { key: 'maintenance', label: 'Maintenance' },
    { key: 'inactive', label: 'Inactive' }
]

const hostelsById = computed(() => new Map(hostels.value.map((hostel) => [String(hostel.id), hostel])))
const floorsById = computed(() => new Map(floors.value.map((floor) => [String(floor.id), floor])))
const roomsById = computed(() => new Map(rooms.value.map((room) => [String(room.id), room])))
const visibleFloors = computed(() => floors.value
    .filter((floor) => !selectedHostel.value || String(floor.hostel_id) === selectedHostel.value)
    .sort((a, b) => compareText(floorLabel(a), floorLabel(b))))
const visibleRooms = computed(() => rooms.value
    .filter((room) => {
        const floorId = room.hostel_floor_id ?? room.floor?.id
        const floor = room.floor || getById(floorsById, floorId)
        const hostelId = floor?.hostel_id ?? floor?.hostel?.id

        if (selectedFloor.value && String(floorId) !== selectedFloor.value) return false
        if (selectedHostel.value && String(hostelId) !== selectedHostel.value) return false
        return true
    })
    .sort((a, b) => compareText(a.room_number, b.room_number)))
const filteredBeds = computed(() => {
    const query = search.value.toLowerCase()

    return beds.value.filter((bed) => {
        const location = bedLocation(bed)

        if (selectedHostel.value && String(location.hostelId) !== selectedHostel.value) return false
        if (selectedFloor.value && String(location.floorId) !== selectedFloor.value) return false
        if (selectedRoom.value && String(location.roomId) !== selectedRoom.value) return false
        if (!query) return true

        return [
            bed.id,
            bed.bed_number,
            bed.status,
            bed.notes,
            location.room?.room_number,
            location.room?.room_type,
            location.floor?.name,
            location.floor?.floor_number,
            location.hostel?.name
        ].some((value) => String(value ?? '').toLowerCase().includes(query))
    })
})
const summaryCards = computed(() => {
    const matchingBeds = filteredBeds.value
    const countStatus = (status) => matchingBeds.filter((bed) => statusTone(bed.status) === status).length

    return [
        { key: 'total', label: 'Total Beds', value: matchingBeds.length, icon: 'bi-grid-3x3-gap' },
        { key: 'available', label: 'Available Beds', value: countStatus('available'), icon: 'bi-check-circle' },
        { key: 'occupied', label: 'Occupied Beds', value: countStatus('occupied'), icon: 'bi-person-fill' },
        { key: 'maintenance', label: 'Maintenance Beds', value: countStatus('maintenance'), icon: 'bi-tools' }
    ]
})
const pageCount = computed(() => Math.max(1, Math.ceil(filteredBeds.value.length / pageSize)))
const pageBeds = computed(() => filteredBeds.value.slice((page.value - 1) * pageSize, page.value * pageSize))
const pageGroups = computed(() => buildBedGroups(pageBeds.value))
const firstVisibleBed = computed(() => filteredBeds.value.length ? (page.value - 1) * pageSize + 1 : 0)
const lastVisibleBed = computed(() => Math.min(page.value * pageSize, filteredBeds.value.length))
const hasActiveFilters = computed(() => Boolean(search.value || selectedHostel.value || selectedFloor.value || selectedRoom.value))

function getById(index, id) {
    if (id === undefined || id === null || id === '') return null
    return index.value.get(String(id)) || null
}

function bedLocation(bed) {
    const roomId = bed.hostel_room_id ?? bed.room?.id
    const room = bed.room || getById(roomsById, roomId)
    const floorId = room?.hostel_floor_id ?? room?.floor?.id
    const floorRecord = getById(floorsById, floorId)
    const floor = room?.floor || floorRecord
    const hostelId = room?.floor?.hostel_id
        ?? room?.floor?.hostel?.id
        ?? floorRecord?.hostel_id
        ?? floorRecord?.hostel?.id
    const hostel = room?.floor?.hostel || floorRecord?.hostel || getById(hostelsById, hostelId)

    return {
        room,
        roomId: roomId ?? room?.id,
        floor,
        floorId: floorId ?? floor?.id,
        hostel,
        hostelId: hostelId ?? hostel?.id
    }
}

function floorLabel(floor) {
    if (!floor) return 'Floor details unavailable'
    if (floor.name) return floor.name
    if (floor.floor_number !== undefined && floor.floor_number !== null) return `Floor ${floor.floor_number}`
    return 'Floor details unavailable'
}

function statusTone(status) {
    const normalized = String(status ?? '').trim().toLowerCase()
    return bedStatuses.some((item) => item.key === normalized) ? normalized : 'inactive'
}

function statusLabel(status) {
    const normalized = String(status ?? '').trim().replaceAll('_', ' ')
    if (!normalized) return 'Unknown'
    return normalized.charAt(0).toUpperCase() + normalized.slice(1)
}

function compareText(first, second) {
    return String(first ?? '').localeCompare(String(second ?? ''), undefined, { numeric: true, sensitivity: 'base' })
}

function buildBedGroups(pageItems) {
    const hostelGroups = new Map()

    for (const bed of pageItems) {
        const location = bedLocation(bed)
        const hostelName = location.hostel?.name || 'Hostel details unavailable'
        const hostelKey = location.hostelId !== undefined && location.hostelId !== null
            ? String(location.hostelId)
            : `hostel:${hostelName}`
        const floorName = floorLabel(location.floor)
        const floorKey = location.floorId !== undefined && location.floorId !== null
            ? String(location.floorId)
            : 'floor:unavailable'
        const roomName = location.room?.room_number
            ? `Room ${location.room.room_number}`
            : 'Room details unavailable'
        const roomKey = location.roomId !== undefined && location.roomId !== null
            ? String(location.roomId)
            : `bed:${bed.id}`

        const hostelGroup = getOrCreate(hostelGroups, hostelKey, () => ({
            key: hostelKey,
            name: hostelName,
            floors: new Map()
        }))
        const floorGroup = getOrCreate(hostelGroup.floors, floorKey, () => ({
            key: floorKey,
            name: floorName,
            rooms: new Map()
        }))
        const roomGroup = getOrCreate(floorGroup.rooms, roomKey, () => ({
            key: roomKey,
            name: roomName,
            roomType: location.room?.room_type || '',
            beds: []
        }))

        roomGroup.beds.push(bed)
    }

    return [...hostelGroups.values()]
        .map((hostelGroup) => ({
            ...hostelGroup,
            bedCount: [...hostelGroup.floors.values()].reduce(
                (total, floorGroup) => total + [...floorGroup.rooms.values()].reduce((floorTotal, roomGroup) => floorTotal + roomGroup.beds.length, 0),
                0
            ),
            floors: [...hostelGroup.floors.values()]
                .map((floorGroup) => ({
                    ...floorGroup,
                    rooms: [...floorGroup.rooms.values()]
                        .map((roomGroup) => ({
                            ...roomGroup,
                            beds: roomGroup.beds.sort((a, b) => compareText(a.bed_number, b.bed_number))
                        }))
                        .sort((a, b) => compareText(a.name, b.name))
                }))
                .sort((a, b) => compareText(a.name, b.name))
        }))
        .sort((a, b) => compareText(a.name, b.name))
}

function getOrCreate(map, key, create) {
    if (!map.has(key)) map.set(key, create())
    return map.get(key)
}

async function loadData() {
    loading.value = true
    errorMessage.value = ''

    try {
        const [hostelData, floorData, roomData, bedData] = await Promise.all([
            fetchAllPages(hostelApi.hostels),
            fetchAllPages(hostelApi.floors),
            fetchAllPages(hostelApi.rooms),
            fetchAllPages(hostelApi.beds)
        ])

        hostels.value = hostelData
        floors.value = floorData
        rooms.value = roomData
        beds.value = bedData
        page.value = 1
    } catch (error) {
        beds.value = []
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

function clearFilters() {
    search.value = ''
    selectedHostel.value = ''
    selectedFloor.value = ''
    selectedRoom.value = ''
}

async function deleteBed(bed) {
    const label = `Bed ${bed.bed_number || bed.id}`
    if (!window.confirm(`Delete "${label}"? This action cannot be undone.`)) return

    deletingId.value = bed.id
    errorMessage.value = ''

    try {
        await hostelApi.deleteBed(bed.id)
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
    if (route.query.success === 'created') successMessage.value = 'Bed created successfully.'
    if (route.query.success === 'updated') successMessage.value = 'Bed updated successfully.'
    loadData()
})
</script>

<style scoped>
.bed-management {
    max-width: 1800px;
    margin-inline: auto;
}

.bed-page-header h1 {
    color: var(--admin-text);
    font-weight: 750;
    letter-spacing: -0.035em;
}

.bed-page-header p:not(.page-eyebrow) {
    max-width: 42rem;
}

.bed-api-note {
    border-color: var(--admin-info-soft);
    background: var(--admin-info-soft);
    color: var(--admin-text-secondary);
}

.bed-api-note i {
    color: var(--admin-blue);
}

.bed-summary-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
}

.bed-summary-card {
    display: flex;
    align-items: center;
    gap: 0.9rem;
    min-width: 0;
    padding: 1.1rem 1.2rem;
    border: 1px solid var(--admin-border);
    border-radius: 1rem;
    background: var(--admin-surface);
    box-shadow: var(--admin-shadow-sm);
}

.bed-summary-icon,
.hostel-group-icon,
.floor-group-icon,
.bed-status-icon {
    display: inline-grid;
    flex: 0 0 auto;
    place-items: center;
}

.bed-summary-icon {
    width: 2.75rem;
    height: 2.75rem;
    border-radius: 0.85rem;
    font-size: 1.1rem;
}

.bed-summary-label {
    color: var(--admin-muted);
    font-size: 0.78rem;
    font-weight: 650;
}

.bed-summary-value {
    color: var(--admin-text);
    font-size: 1.65rem;
    font-weight: 750;
    line-height: 1.15;
    font-variant-numeric: tabular-nums;
}

.bed-summary-card--total .bed-summary-icon {
    background: var(--admin-info-soft);
    color: var(--admin-primary);
}

.bed-summary-card--available .bed-summary-icon {
    background: var(--admin-success-soft);
    color: var(--admin-success);
}

.bed-summary-card--occupied .bed-summary-icon {
    background: var(--admin-danger-soft);
    color: var(--admin-danger);
}

.bed-summary-card--maintenance .bed-summary-icon {
    background: var(--admin-warning-soft);
    color: var(--admin-orange);
}

.bed-layout-card {
    overflow: hidden;
}

.bed-layout-header {
    padding: 1.25rem;
}

.bed-filter-grid {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 1rem;
    align-items: end;
}

.bed-layout-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.85rem 1rem;
    margin-top: 1.1rem;
    padding-top: 1rem;
    border-top: 1px solid var(--admin-border-soft);
}

.bed-legend {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.65rem 1rem;
    margin-left: auto;
}

.bed-legend-item {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--admin-text-secondary);
    font-size: 0.78rem;
    font-weight: 600;
    white-space: nowrap;
}

.bed-legend-dot {
    width: 0.65rem;
    height: 0.65rem;
    border-radius: 50%;
}

.bed-legend-dot--available {
    background: var(--admin-success);
}

.bed-legend-dot--occupied {
    background: var(--admin-danger);
}

.bed-legend-dot--maintenance {
    background: var(--admin-orange);
}

.bed-legend-dot--inactive {
    background: var(--admin-muted);
}

.bed-layout-groups {
    display: grid;
    gap: 1.25rem;
    padding: 1.25rem;
}

.hostel-layout-group {
    min-width: 0;
    padding: 1.1rem;
    border: 1px solid var(--admin-border);
    border-radius: 1rem;
    background: var(--admin-surface);
}

.hostel-group-heading,
.floor-group-heading,
.bed-room-heading {
    display: flex;
    align-items: center;
    gap: 0.75rem;
}

.hostel-group-heading {
    padding-bottom: 1rem;
    border-bottom: 1px solid var(--admin-border-soft);
}

.hostel-group-heading h2,
.floor-group-heading h3,
.bed-room-heading h4 {
    color: var(--admin-text);
    font-weight: 700;
}

.hostel-group-icon,
.floor-group-icon {
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 0.8rem;
    background: var(--admin-info-soft);
    color: var(--admin-blue);
}

.floor-layout-group {
    margin-top: 1rem;
    padding: 1rem;
    border: 1px solid var(--admin-border-soft);
    border-radius: 0.9rem;
    background: var(--admin-surface-soft);
}

.floor-group-heading {
    margin-bottom: 0.9rem;
}

.floor-group-heading .small {
    margin-left: auto;
}

.bed-room-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr));
    gap: 0.85rem;
}

.bed-room-group {
    min-width: 0;
    padding: 0.9rem;
    border: 1px solid var(--admin-border);
    border-radius: 0.85rem;
    background: var(--admin-surface);
}

.bed-room-heading {
    justify-content: space-between;
    margin-bottom: 0.8rem;
}

.room-bed-count {
    flex: 0 0 auto;
    padding: 0.28rem 0.55rem;
    border-radius: 999px;
    background: var(--admin-surface-soft);
    color: var(--admin-muted);
    font-size: 0.72rem;
    font-weight: 650;
}

.bed-card-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 165px), 1fr));
    gap: 0.7rem;
}

.bed-card {
    min-width: 0;
    min-height: 11.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.55rem;
    padding: 1rem;
    border: 1px solid var(--admin-border);
    border-left: 4px solid var(--bed-tone);
    border-radius: 1rem;
    background: color-mix(in srgb, var(--bed-tone-soft) 24%, var(--admin-surface));
    transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
}

.bed-card:hover {
    transform: translateY(-3px);
    border-color: var(--bed-tone);
    box-shadow: var(--admin-shadow);
}

.bed-card--available {
    --bed-tone: var(--admin-success);
    --bed-tone-soft: var(--admin-success-soft);
}

.bed-card--occupied {
    --bed-tone: var(--admin-danger);
    --bed-tone-soft: var(--admin-danger-soft);
}

.bed-card--maintenance {
    --bed-tone: var(--admin-orange);
    --bed-tone-soft: var(--admin-warning-soft);
}

.bed-card--inactive {
    --bed-tone: var(--admin-muted);
    --bed-tone-soft: var(--admin-muted-soft);
}

.bed-card-heading {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
}

.bed-status-icon {
    width: 3.75rem;
    height: 3.75rem;
    border-radius: 1rem;
    background: var(--bed-tone-soft);
    color: var(--bed-tone);
    box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--bed-tone) 18%, transparent);
    transition: transform 0.18s ease, box-shadow 0.18s ease;
}

.bed-illustration {
    display: block;
    width: 2.55rem;
    height: 2.55rem;
    filter: drop-shadow(0 1px 1px color-mix(in srgb, var(--bed-tone) 18%, transparent));
}

.bed-card:hover .bed-status-icon {
    transform: scale(1.05);
}

.bed-status-chip {
    padding: 0.25rem 0.5rem;
    border-radius: 999px;
    background: var(--bed-tone-soft);
    color: var(--bed-tone);
    font-size: 0.68rem;
    font-weight: 700;
    line-height: 1.2;
    text-transform: capitalize;
}

.bed-card-name {
    overflow-wrap: anywhere;
    color: var(--admin-text);
    font-size: 1rem;
    font-weight: 750;
}

.bed-card-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.4rem;
    margin-top: auto;
    padding-top: 0.65rem;
    border-top: 1px solid color-mix(in srgb, var(--bed-tone) 16%, var(--admin-border));
}

.bed-card-actions .bed-action:not(.bed-action--delete):hover,
.bed-card-actions .bed-action:not(.bed-action--delete):focus-visible {
    border-color: var(--bed-tone);
    background: var(--bed-tone-soft);
    color: var(--bed-tone);
}

.bed-action {
    width: 2.1rem;
    height: 2.1rem;
    display: inline-grid;
    flex: 0 0 auto;
    place-items: center;
    padding: 0;
}

.bed-action--delete {
    color: var(--admin-danger);
}

.bed-action--delete:hover,
.bed-action--delete:focus-visible {
    border-color: var(--admin-danger);
    background: var(--admin-danger-soft);
    color: var(--admin-danger);
}

.bed-empty-state {
    display: grid;
    justify-items: center;
    gap: 0.75rem;
    min-height: 15rem;
    padding: 3rem 1rem;
    color: var(--admin-muted);
    text-align: center;
}

.bed-empty-state > i {
    color: var(--admin-primary);
    font-size: 2rem;
}

.bed-empty-state h2 {
    color: var(--admin-text);
}

.bed-pagination {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.8rem;
    padding: 1rem 1.25rem;
    border-top: 1px solid var(--admin-border);
}

.page-indicator {
    min-width: 5.5rem;
    text-align: center;
}

@media (max-width: 991.98px) {
    .bed-summary-grid,
    .bed-filter-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

@media (max-width: 575.98px) {
    .bed-page-header {
        align-items: flex-start !important;
    }

    .bed-page-header > .btn {
        width: 100%;
        justify-content: center;
    }

    .bed-summary-grid,
    .bed-filter-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 0.65rem;
    }

    .bed-summary-card {
        gap: 0.6rem;
        padding: 0.8rem;
    }

    .bed-summary-icon {
        width: 2.25rem;
        height: 2.25rem;
    }

    .bed-summary-label {
        font-size: 0.7rem;
    }

    .bed-summary-value {
        font-size: 1.35rem;
    }

    .bed-layout-header,
    .bed-layout-groups {
        padding: 0.85rem;
    }

    .bed-layout-toolbar {
        align-items: flex-start;
    }

    .bed-legend {
        width: 100%;
        margin-left: 0;
    }

    .hostel-layout-group,
    .floor-layout-group {
        padding: 0.75rem;
    }

    .bed-room-grid {
        grid-template-columns: minmax(0, 1fr);
    }

    .bed-card-grid {
        grid-template-columns: repeat(auto-fill, minmax(min(100%, 140px), 1fr));
    }

    .bed-card {
        min-height: 10.75rem;
        padding: 0.8rem;
    }

    .bed-status-icon {
        width: 3.25rem;
        height: 3.25rem;
    }

    .bed-illustration {
        width: 2.2rem;
        height: 2.2rem;
    }

    .bed-pagination {
        align-items: flex-start;
        padding: 0.85rem;
    }

    .bed-pagination > div {
        width: 100%;
        justify-content: space-between;
        gap: 0.35rem !important;
    }
}
</style>

<template>
    <section class="container-fluid py-4 resource-show-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">{{ heading }}</h1>
                <p class="text-secondary mb-0">{{ module.singular }} record details.</p>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: module.indexRoute }">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to {{ module.plural.toLowerCase() }}
                </RouterLink>
                <RouterLink v-if="record" class="btn btn-primary" :to="{ name: module.editRoute, params: { id: record.id } }">
                    <i class="bi bi-pencil me-1" aria-hidden="true"></i>Edit {{ module.singular }}
                </RouterLink>
            </div>
        </header>

        <div class="alert alert-info" role="note">{{ module.notice }}</div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadRecord(route.params.id)">Try again</button>
        </div>
        <div v-if="loading" class="card resource-detail-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading {{ module.singular.toLowerCase() }} details...
            </div>
        </div>

        <section v-else-if="record" class="card resource-detail-card">
            <div class="card-body p-3 p-lg-4">
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-3 mb-3">
                    <div>
                        <h2 class="h4 mb-1">{{ heading }}</h2>
                        <span class="text-secondary">{{ module.singular }} ID {{ record.id }}</span>
                    </div>
                    <span v-if="hasStatus" class="status-badge" :class="statusClass(record.status)">{{ statusLabel(record.status) }}</span>
                </div>
                <dl class="row detail-list mb-0">
                    <template v-for="field in detailFields" :key="field.label">
                        <dt class="col-12 col-md-4">{{ field.label }}</dt>
                        <dd class="col-12 col-md-8 text-break">{{ field.value }}</dd>
                    </template>
                </dl>
            </div>
        </section>
    </section>
</template>

<script setup>
/* global defineProps */

import { computed, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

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
        indexRoute: 'HostelFloorsIndex',
        editRoute: 'HostelFloorEdit',
        notice: 'Floor status is not stored by the backend. The Description value is the API notes field.'
    },
    room: {
        singular: 'Room',
        plural: 'Rooms',
        indexRoute: 'HostelRoomsIndex',
        editRoute: 'HostelRoomEdit',
        notice: 'Room capacity is not stored by the backend. The Description value is the API notes field.'
    },
    bed: {
        singular: 'Bed',
        plural: 'Beds',
        indexRoute: 'HostelBedsIndex',
        editRoute: 'HostelBedEdit',
        notice: 'Monthly rent is not stored by the backend. Occupied status is managed by student allocations.'
    }
}

const module = modules[props.entity]
const route = useRoute()
const record = ref(null)
const loading = ref(false)
const errorMessage = ref('')
const hasStatus = computed(() => props.entity !== 'floor')
const heading = computed(() => {
    if (!record.value) return `${module.singular} details`
    if (props.entity === 'floor') return record.value.name || `Floor ${record.value.floor_number}`
    if (props.entity === 'room') return `Room ${record.value.room_number}`
    return `Bed ${record.value.bed_number}`
})
const detailFields = computed(() => {
    const item = record.value
    if (!item) return []

    const hostelName = props.entity === 'floor'
        ? item.hostel?.name
        : props.entity === 'room'
            ? item.floor?.hostel?.name
            : item.room?.floor?.hostel?.name
    const floor = props.entity === 'room' ? item.floor : item.room?.floor
    const fields = [{ label: 'Hostel', value: hostelName || '—' }]

    if (props.entity !== 'floor') {
        fields.push({ label: 'Floor', value: floor?.name || (floor?.floor_number !== undefined ? `Floor ${floor.floor_number}` : '—') })
    }
    if (props.entity === 'bed') {
        fields.push({ label: 'Room', value: item.room?.room_number || '—' })
    }

    if (props.entity === 'floor') {
        fields.push(
            { label: 'Floor Number', value: item.floor_number ?? '—' },
            { label: 'Floor Name', value: item.name || 'Not provided' },
            { label: 'Description / Notes', value: item.notes || 'Not provided' },
            { label: 'Rooms', value: item.rooms_count ?? '—' },
            { label: 'Status', value: 'Not tracked by the API' }
        )
    } else if (props.entity === 'room') {
        fields.push(
            { label: 'Room Number', value: item.room_number || '—' },
            { label: 'Room Type', value: item.room_type || 'Not provided' },
            { label: 'Capacity', value: 'Not supported by the API' },
            { label: 'Description / Notes', value: item.notes || 'Not provided' },
            { label: 'Beds', value: item.beds_count ?? '—' }
        )
    } else {
        fields.push(
            { label: 'Bed Number', value: item.bed_number || '—' },
            { label: 'Monthly Rent', value: 'Not supported by the API' },
            { label: 'Notes', value: item.notes || 'Not provided' }
        )
    }

    if (props.entity !== 'floor') {
        fields.push({ label: 'Status', value: statusLabel(item.status) })
    }
    fields.push(
        { label: 'Created', value: formatDate(item.created_at) },
        { label: 'Last updated', value: formatDate(item.updated_at) }
    )

    return fields
})

async function loadRecord(id) {
    if (!id) {
        errorMessage.value = `A ${module.singular.toLowerCase()} ID is required.`
        return
    }

    loading.value = true
    errorMessage.value = ''
    record.value = null

    try {
        let response
        if (props.entity === 'floor') response = await hostelApi.floor(id)
        if (props.entity === 'room') response = await hostelApi.room(id)
        if (props.entity === 'bed') response = await hostelApi.bed(id)

        const data = response?.data?.data
        if (!data || data.id === undefined) throw new Error('The API returned an invalid record.')
        record.value = data
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

function statusClass(status) {
    if (status === 'active' || status === 'available') return 'status-badge--good'
    if (status === 'occupied') return 'status-badge--occupied'
    return 'status-badge--muted'
}

function formatDate(value) {
    if (!value) return '—'
    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

watch(() => route.params.id, loadRecord, { immediate: true })
</script>

<style scoped>
.resource-show-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.resource-detail-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .8rem; font-weight: 700; padding: .35rem .75rem; text-transform: capitalize; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--occupied { background: #eff6ff; color: #1d4ed8; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
.detail-list dt { color: #64748b; font-size: .85rem; font-weight: 650; padding: .75rem 0; }
.detail-list dd { border-bottom: 1px solid #edf1f6; color: #26354d; margin-bottom: 0; padding: .75rem 0; }
.detail-list dt:last-of-type, .detail-list dd:last-of-type { border-bottom: 0; }
</style>

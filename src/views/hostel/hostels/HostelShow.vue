<template>
    <section class="container-fluid py-4 hostel-show-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">{{ hostel?.name || 'Hostel details' }}</h1>
                <p class="text-secondary mb-0">Hostel record and facility information.</p>
            </div>
            <div class="d-flex flex-wrap gap-2">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelsIndex' }">
                    <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to hostels
                </RouterLink>
                <RouterLink v-if="hostel" class="btn btn-primary" :to="{ name: 'HostelEdit', params: { id: hostel.id } }">
                    <i class="bi bi-pencil me-1" aria-hidden="true"></i>Edit Hostel
                </RouterLink>
            </div>
        </header>

        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadHostel(route.params.id)">Try again</button>
        </div>
        <div v-if="loading" class="card hostel-detail-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading hostel details...
            </div>
        </div>

        <template v-else-if="hostel">
            <div class="alert alert-info" role="note">
                Hostel Code and Description are not present in the current Laravel schema. Only fields returned by the API are shown below.
            </div>
            <section class="card hostel-detail-card">
                <div class="card-body p-3 p-lg-4">
                    <div class="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-3 mb-3">
                        <div>
                            <h2 class="h4 mb-1">{{ hostel.name }}</h2>
                            <span class="text-secondary">Hostel ID {{ hostel.id }}</span>
                        </div>
                        <span class="status-badge" :class="`status-badge--${hostel.status}`">{{ statusLabel(hostel.status) }}</span>
                    </div>

                    <dl class="row detail-list mb-0">
                        <dt class="col-12 col-md-4">Hostel Type</dt>
                        <dd class="col-12 col-md-8">{{ genderLabel(hostel.gender) }}</dd>

                        <dt class="col-12 col-md-4">Address</dt>
                        <dd class="col-12 col-md-8 text-break">{{ hostel.address || 'Not provided' }}</dd>

                        <dt class="col-12 col-md-4">Warden Name</dt>
                        <dd class="col-12 col-md-8">{{ hostel.warden_name || 'Not provided' }}</dd>

                        <dt class="col-12 col-md-4">Contact Number</dt>
                        <dd class="col-12 col-md-8">{{ hostel.contact_number || 'Not provided' }}</dd>

                        <dt class="col-12 col-md-4">Floors</dt>
                        <dd class="col-12 col-md-8">{{ hostel.floors_count ?? '—' }}</dd>

                        <dt class="col-12 col-md-4">Visitor records</dt>
                        <dd class="col-12 col-md-8">{{ hostel.visitors_count ?? '—' }}</dd>

                        <dt class="col-12 col-md-4">Created</dt>
                        <dd class="col-12 col-md-8">{{ formatDate(hostel.created_at) }}</dd>

                        <dt class="col-12 col-md-4">Last updated</dt>
                        <dd class="col-12 col-md-8">{{ formatDate(hostel.updated_at) }}</dd>
                    </dl>
                </div>
            </section>
        </template>
    </section>
</template>

<script setup>
import { ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const hostel = ref(null)
const loading = ref(false)
const errorMessage = ref('')

async function loadHostel(id) {
    if (!id) {
        errorMessage.value = 'A hostel ID is required.'
        return
    }

    loading.value = true
    errorMessage.value = ''
    hostel.value = null

    try {
        const response = await hostelApi.hostel(id)
        const record = response?.data?.data
        if (!record || record.id === undefined) {
            throw new Error('The hostel API returned an invalid record.')
        }
        hostel.value = record
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

function genderLabel(gender) {
    return gender === 'boys' ? 'Boys' : gender === 'girls' ? 'Girls' : '—'
}

function statusLabel(status) {
    return status === 'active' ? 'Active' : status === 'inactive' ? 'Inactive' : 'Unknown'
}

function formatDate(value) {
    if (!value) {
        return '—'
    }

    const date = new Date(value)
    return Number.isNaN(date.getTime())
        ? '—'
        : new Intl.DateTimeFormat(undefined, { year: 'numeric', month: 'short', day: 'numeric' }).format(date)
}

watch(() => route.params.id, loadHostel, { immediate: true })
</script>

<style scoped>
.hostel-show-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.hostel-detail-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .8rem; font-weight: 700; padding: .35rem .75rem; }
.status-badge--active { background: #ecfdf5; color: #047857; }
.status-badge--inactive { background: #f1f5f9; color: #475569; }
.detail-list dt { color: #64748b; font-size: .85rem; font-weight: 650; padding: .75rem 0; }
.detail-list dd { border-bottom: 1px solid #edf1f6; color: #26354d; margin-bottom: 0; padding: .75rem 0; }
.detail-list dt:last-of-type,
.detail-list dd:last-of-type { border-bottom: 0; }
</style>

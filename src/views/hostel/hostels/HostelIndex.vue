<template>
    <section class="container-fluid py-4 hostel-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Hostels</h1>
                <p class="text-secondary mb-0">Manage boys' and girls' hostel facilities.</p>
            </div>
            <RouterLink class="btn btn-primary d-inline-flex align-items-center gap-2" :to="{ name: 'HostelCreate' }">
                <i class="bi bi-plus-lg" aria-hidden="true"></i>
                Add Hostel
            </RouterLink>
        </header>

        <div v-if="schemaNotice" class="alert alert-info" role="note">{{ schemaNotice }}</div>
        <div v-if="successMessage" class="alert alert-success alert-dismissible" role="status">
            {{ successMessage }}
            <button type="button" class="btn-close" aria-label="Dismiss" @click="successMessage = ''"></button>
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadHostels">
                Try again
            </button>
        </div>

        <section class="card hostel-card">
            <div class="card-header bg-white border-0 p-3 p-lg-4">
                <div class="row g-3 align-items-center">
                    <div class="col-12 col-lg">
                        <h2 class="h5 mb-1">Hostel directory</h2>
                        <p class="text-secondary small mb-0">
                            {{ meta.total }} {{ meta.total === 1 ? 'hostel' : 'hostels' }} found
                        </p>
                    </div>
                    <div class="col-12 col-lg-5">
                        <label class="visually-hidden" for="hostel-search">Search hostels by name</label>
                        <div class="input-group">
                            <span class="input-group-text bg-white"><i class="bi bi-search" aria-hidden="true"></i></span>
                            <input
                                id="hostel-search"
                                v-model="search"
                                class="form-control"
                                type="search"
                                placeholder="Search hostel name..."
                                autocomplete="off"
                            >
                            <button v-if="search" class="btn btn-outline-secondary" type="button" @click="clearSearch">
                                Clear
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <div class="table-responsive">
                <table class="table table-hover align-middle mb-0 hostel-table">
                    <thead>
                        <tr>
                            <th scope="col">Hostel name</th>
                            <th scope="col">Type</th>
                            <th scope="col">Warden</th>
                            <th scope="col">Contact</th>
                            <th scope="col">Address</th>
                            <th scope="col">Status</th>
                            <th scope="col" class="text-end">Actions</th>
                        </tr>
                    </thead>
                    <tbody v-if="hostels.length">
                        <tr v-for="hostel in hostels" :key="hostel.id">
                            <td>
                                <RouterLink class="hostel-name" :to="{ name: 'HostelShow', params: { id: hostel.id } }">
                                    {{ hostel.name }}
                                </RouterLink>
                                <small class="d-block text-secondary">ID {{ hostel.id }}</small>
                            </td>
                            <td><span class="type-badge" :class="`type-badge--${hostel.gender}`">{{ genderLabel(hostel.gender) }}</span></td>
                            <td>{{ hostel.warden_name || '—' }}</td>
                            <td>{{ hostel.contact_number || '—' }}</td>
                            <td class="address-cell">{{ hostel.address || '—' }}</td>
                            <td><span class="status-badge" :class="`status-badge--${hostel.status}`">{{ statusLabel(hostel.status) }}</span></td>
                            <td>
                                <div class="d-flex justify-content-end gap-1">
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: 'HostelShow', params: { id: hostel.id } }" :aria-label="`View ${hostel.name}`" title="View">
                                        <i class="bi bi-eye" aria-hidden="true"></i>
                                    </RouterLink>
                                    <RouterLink class="btn btn-sm btn-light action-button" :to="{ name: 'HostelEdit', params: { id: hostel.id } }" :aria-label="`Edit ${hostel.name}`" title="Edit">
                                        <i class="bi bi-pencil" aria-hidden="true"></i>
                                    </RouterLink>
                                    <button
                                        class="btn btn-sm btn-light action-button action-button--danger"
                                        type="button"
                                        :disabled="deletingId === hostel.id"
                                        :aria-label="`Delete ${hostel.name}`"
                                        title="Delete"
                                        @click="deleteHostel(hostel)"
                                    >
                                        <span v-if="deletingId === hostel.id" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                                        <i v-else class="bi bi-trash3" aria-hidden="true"></i>
                                    </button>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                    <tbody v-else>
                        <tr>
                            <td colspan="7" class="table-empty">
                                <span v-if="loading"><span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Loading hostels...</span>
                                <span v-else-if="errorMessage">Hostel records are unavailable until the API request succeeds.</span>
                                <span v-else>No hostels match your search.</span>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <footer class="card-footer bg-white border-0 d-flex justify-content-between align-items-center gap-3 px-3 px-lg-4 py-3">
                <span class="small text-secondary">Page {{ meta.current_page }} of {{ meta.last_page }}</span>
                <div class="btn-group">
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="loading || meta.current_page <= 1" @click="changePage(meta.current_page - 1)">
                        Previous
                    </button>
                    <button class="btn btn-sm btn-outline-secondary" type="button" :disabled="loading || meta.current_page >= meta.last_page" @click="changePage(meta.current_page + 1)">
                        Next
                    </button>
                </div>
            </footer>
        </section>
    </section>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const hostels = ref([])
const loading = ref(false)
const deletingId = ref(null)
const errorMessage = ref('')
const successMessage = ref('')
const search = ref('')
const page = ref(1)
const meta = ref({ current_page: 1, last_page: 1, total: 0 })
const schemaNotice = 'Hostel Code and Description are not supported by the current Laravel hostel schema, so they are not displayed or submitted.'
let searchTimer

async function loadHostels() {
    loading.value = true
    errorMessage.value = ''

    try {
        const response = await hostelApi.hostels({
            search: search.value.trim() || undefined,
            page: page.value,
            per_page: 10
        })
        const records = response?.data?.data
        const responseMeta = response?.data?.meta

        if (!Array.isArray(records) || !responseMeta || !Number.isFinite(Number(responseMeta.total))) {
            throw new Error('The hostels API returned an invalid list response.')
        }

        hostels.value = records
        meta.value = {
            current_page: Number(responseMeta.current_page) || 1,
            last_page: Number(responseMeta.last_page) || 1,
            total: Number(responseMeta.total)
        }
    } catch (error) {
        hostels.value = []
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

function changePage(nextPage) {
    page.value = nextPage
    loadHostels()
}

function clearSearch() {
    search.value = ''
}

async function deleteHostel(hostel) {
    if (!window.confirm(`Delete "${hostel.name}"? This action cannot be undone.`)) {
        return
    }

    deletingId.value = hostel.id
    errorMessage.value = ''

    try {
        await hostelApi.deleteHostel(hostel.id)
        successMessage.value = `“${hostel.name}” was deleted.`
        if (hostels.value.length === 1 && page.value > 1) {
            page.value -= 1
        }
        await loadHostels()
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        deletingId.value = null
    }
}

function genderLabel(gender) {
    return gender === 'boys' ? 'Boys' : gender === 'girls' ? 'Girls' : '—'
}

function statusLabel(status) {
    return status === 'active' ? 'Active' : status === 'inactive' ? 'Inactive' : 'Unknown'
}

watch(search, () => {
    window.clearTimeout(searchTimer)
    page.value = 1
    searchTimer = window.setTimeout(loadHostels, 300)
})

onMounted(() => {
    if (route.query.success === 'created') {
        successMessage.value = 'Hostel created successfully.'
    } else if (route.query.success === 'updated') {
        successMessage.value = 'Hostel updated successfully.'
    }
    loadHostels()
})

onBeforeUnmount(() => window.clearTimeout(searchTimer))
</script>

<style scoped>
.hostel-page { max-width: 1800px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.hostel-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); overflow: hidden; }
.hostel-table { min-width: 900px; }
.hostel-table thead th { background: #f8fafc; border-bottom-color: #e7edf5; color: #64748b; font-size: .72rem; letter-spacing: .04em; padding: .8rem 1rem; text-transform: uppercase; white-space: nowrap; }
.hostel-table tbody td { border-bottom-color: #edf1f6; color: #34425a; padding: .9rem 1rem; }
.hostel-name { color: #1d4ed8; font-weight: 700; }
.hostel-name:hover { text-decoration: underline; }
.address-cell { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.type-badge, .status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 650; padding: .3rem .65rem; }
.type-badge--boys { background: #eff6ff; color: #1d4ed8; }
.type-badge--girls { background: #fdf2f8; color: #be185d; }
.status-badge--active { background: #ecfdf5; color: #047857; }
.status-badge--inactive { background: #f1f5f9; color: #475569; }
.action-button { align-items: center; display: inline-flex; height: 2rem; justify-content: center; width: 2rem; }
.action-button--danger { color: #dc2626; }
.action-button--danger:hover { background: #fef2f2; color: #b91c1c; }
.table-empty { color: #64748b !important; padding: 3rem 1rem !important; text-align: center; }
</style>

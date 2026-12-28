<template>
    <section class="container-fluid py-4 allocation-form-page">
        <header class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
            <div>
                <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
                <h1 class="h3 mb-1">Edit allocation</h1>
                <p class="text-secondary mb-0">Update the fields supported by the allocation API.</p>
            </div>
            <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelAllocationShow', params: { id: route.params.id } }">
                <i class="bi bi-arrow-left me-1" aria-hidden="true"></i>Back to details
            </RouterLink>
        </header>

        <div class="alert alert-info" role="note">
            The backend only allows the monthly fee and notes to be updated. Student, bed, allocation date, and status cannot
            be changed here; monthly fee is editable only while the allocation is active.
        </div>
        <div v-if="errorMessage" class="alert alert-danger d-flex flex-wrap justify-content-between align-items-center gap-3" role="alert">
            <span>{{ errorMessage }}</span>
            <button class="btn btn-sm btn-outline-danger" type="button" :disabled="loading" @click="loadAllocation">Try again</button>
        </div>

        <div v-if="loading" class="card allocation-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading allocation...
            </div>
        </div>

        <form v-else-if="allocation" ref="formElement" class="card allocation-form-card needs-validation" :class="{ 'was-validated': validated }" novalidate @submit.prevent="save">
            <div class="card-body p-3 p-lg-4">
                <h2 class="h5 mb-3">Allocation #{{ allocation.id }}</h2>
                <div class="assignment-summary row g-3 mb-4">
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Student</span>
                        <strong>{{ studentName }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Hostel</span>
                        <strong>{{ allocation.bed?.room?.floor?.hostel?.name || '—' }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Floor / room / bed</span>
                        <strong>{{ floorName }} / {{ allocation.bed?.room?.room_number || '—' }} / {{ allocation.bed?.bed_number || '—' }}</strong>
                    </div>
                    <div class="col-12 col-md-6">
                        <span class="summary-label">Allocation status</span>
                        <span class="status-badge" :class="allocation.status === 'active' ? 'status-badge--good' : 'status-badge--muted'">{{ statusLabel(allocation.status) }}</span>
                    </div>
                </div>

                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="edit-monthly-fee">Monthly rent <span v-if="allocation.status === 'active'" class="text-danger">*</span></label>
                        <input id="edit-monthly-fee" v-model.trim="form.monthly_fee" class="form-control" type="number" min="0" max="99999999.99" step="0.01" inputmode="decimal" :disabled="allocation.status !== 'active'" :required="allocation.status === 'active'">
                        <div class="invalid-feedback">Enter a non-negative amount with up to two decimal places.</div>
                        <small v-if="allocation.status !== 'active'" class="form-text text-secondary">Only active allocations can have their monthly fee changed.</small>
                    </div>
                    <div class="col-12">
                        <label class="form-label" for="edit-allocation-notes">Notes</label>
                        <textarea id="edit-allocation-notes" v-model.trim="form.notes" class="form-control" rows="4"></textarea>
                    </div>
                </div>
            </div>
            <div class="card-footer bg-white d-flex flex-wrap justify-content-end gap-2 p-3 p-lg-4">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelAllocationShow', params: { id: allocation.id } }">Cancel</RouterLink>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Saving...' : 'Save changes' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const router = useRouter()
const allocation = ref(null)
const formElement = ref(null)
const loading = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')
const form = ref({ monthly_fee: '', notes: '' })

const studentName = computed(() => allocation.value?.student?.name || `Student #${allocation.value?.student_id ?? '—'}`)
const floorName = computed(() => {
    const floor = allocation.value?.bed?.room?.floor
    return floor?.name || (floor?.floor_number !== undefined ? `Floor ${floor.floor_number}` : '—')
})

async function loadAllocation() {
    loading.value = true
    errorMessage.value = ''
    try {
        const response = await hostelApi.allocation(route.params.id)
        const record = response?.data?.data
        if (!record || record.id === undefined) throw new Error('The API returned an invalid allocation record.')
        allocation.value = record
        form.value.monthly_fee = record.monthly_fee ?? ''
        form.value.notes = record.notes || ''
    } catch (error) {
        allocation.value = null
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function save() {
    validated.value = true
    if (!formElement.value?.reportValidity()) return

    saving.value = true
    errorMessage.value = ''
    const payload = { notes: form.value.notes || null }
    if (allocation.value.status === 'active') payload.monthly_fee = form.value.monthly_fee

    try {
        await hostelApi.updateAllocation(allocation.value.id, payload)
        await router.push({ name: 'HostelAllocationsIndex', query: { success: 'updated' } })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        saving.value = false
    }
}

function statusLabel(status) {
    return status ? status.replaceAll('_', ' ') : 'Unknown'
}

onMounted(loadAllocation)
</script>

<style scoped>
.allocation-form-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.allocation-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
.assignment-summary { background: #f8fafc; border: 1px solid #edf1f6; border-radius: .75rem; margin-left: 0; margin-right: 0; padding: 1rem; }
.assignment-summary > div { display: flex; flex-direction: column; gap: .3rem; }
.summary-label { color: #64748b; font-size: .75rem; font-weight: 700; text-transform: uppercase; }
.status-badge { border-radius: 999px; display: inline-flex; font-size: .75rem; font-weight: 650; padding: .3rem .65rem; text-transform: capitalize; width: fit-content; }
.status-badge--good { background: #ecfdf5; color: #047857; }
.status-badge--muted { background: #f1f5f9; color: #475569; }
</style>

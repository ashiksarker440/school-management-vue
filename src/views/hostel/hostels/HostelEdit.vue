<template>
    <section class="container-fluid py-4 hostel-form-page">
        <header class="mb-4">
            <p class="page-eyebrow mb-1">HOSTEL MANAGEMENT</p>
            <h1 class="h3 mb-1">Edit Hostel</h1>
            <p class="text-secondary mb-0">Update the hostel's supported information.</p>
        </header>

        <div v-if="errorMessage" class="alert alert-danger" role="alert">
            <strong>{{ errorOperation === 'load' ? 'Could not load hostel.' : 'Could not update hostel.' }}</strong> {{ errorMessage }}
        </div>
        <div class="alert alert-info" role="note">
            Hostel Code and Description are not present in the current Laravel schema and cannot be saved. Hostel Type is stored in the API's <code>gender</code> field.
        </div>

        <div v-if="loading" class="card hostel-form-card">
            <div class="card-body d-flex align-items-center gap-2 text-secondary">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Loading hostel details...
            </div>
        </div>

        <form v-else-if="hostel" ref="formElement" class="card hostel-form-card needs-validation" :class="{ 'was-validated': validated }" novalidate @submit.prevent="updateHostel">
            <div class="card-body p-3 p-lg-4">
                <h2 class="h5 mb-4">Hostel information</h2>
                <div class="row g-3">
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="hostel-name">Hostel Name <span class="text-danger">*</span></label>
                        <input id="hostel-name" v-model.trim="form.name" class="form-control" type="text" maxlength="120" required>
                        <div class="invalid-feedback">Enter a hostel name (maximum 120 characters).</div>
                    </div>
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="hostel-gender">Hostel Type <span class="text-danger">*</span></label>
                        <select id="hostel-gender" v-model="form.gender" class="form-select" required>
                            <option disabled value="">Select hostel type</option>
                            <option value="boys">Boys</option>
                            <option value="girls">Girls</option>
                        </select>
                        <div class="invalid-feedback">Select Boys or Girls.</div>
                    </div>
                    <div class="col-12">
                        <label class="form-label" for="hostel-address">Address</label>
                        <textarea id="hostel-address" v-model.trim="form.address" class="form-control" rows="3"></textarea>
                    </div>
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="hostel-warden">Warden Name</label>
                        <input id="hostel-warden" v-model.trim="form.warden_name" class="form-control" type="text" maxlength="120">
                    </div>
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="hostel-contact">Contact Number</label>
                        <input id="hostel-contact" v-model.trim="form.contact_number" class="form-control" type="tel" maxlength="30">
                    </div>
                    <div class="col-12 col-md-6">
                        <label class="form-label" for="hostel-status">Status</label>
                        <select id="hostel-status" v-model="form.status" class="form-select" required>
                            <option value="active">Active</option>
                            <option value="inactive">Inactive</option>
                        </select>
                    </div>
                </div>
            </div>
            <div class="card-footer bg-white d-flex flex-wrap justify-content-end gap-2 p-3 p-lg-4">
                <RouterLink class="btn btn-outline-secondary" :to="{ name: 'HostelShow', params: { id: hostel.id } }">Cancel</RouterLink>
                <button class="btn btn-primary d-inline-flex align-items-center gap-2" type="submit" :disabled="saving">
                    <span v-if="saving" class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                    {{ saving ? 'Saving...' : 'Save Changes' }}
                </button>
            </div>
        </form>
    </section>
</template>

<script setup>
import { ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { getHostelApiErrorMessage, hostelApi } from '../../../services/hostelApi'

const route = useRoute()
const router = useRouter()
const formElement = ref(null)
const hostel = ref(null)
const loading = ref(false)
const saving = ref(false)
const validated = ref(false)
const errorMessage = ref('')
const errorOperation = ref('load')
const form = ref({
    name: '',
    gender: '',
    address: '',
    warden_name: '',
    contact_number: '',
    status: 'active'
})

async function loadHostel(id) {
    loading.value = true
    errorMessage.value = ''
    errorOperation.value = 'load'
    hostel.value = null

    try {
        const response = await hostelApi.hostel(id)
        const record = response?.data?.data
        if (!record || record.id === undefined) {
            throw new Error('The hostel API returned an invalid record.')
        }

        hostel.value = record
        form.value = {
            name: record.name || '',
            gender: record.gender || '',
            address: record.address || '',
            warden_name: record.warden_name || '',
            contact_number: record.contact_number || '',
            status: record.status || 'active'
        }
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        loading.value = false
    }
}

async function updateHostel() {
    validated.value = true
    if (!formElement.value?.reportValidity()) {
        return
    }

    saving.value = true
    errorMessage.value = ''
    errorOperation.value = 'update'

    try {
        await hostelApi.updateHostel(hostel.value.id, toPayload())
        await router.push({ name: 'HostelsIndex', query: { success: 'updated' } })
    } catch (error) {
        errorMessage.value = getHostelApiErrorMessage(error)
    } finally {
        saving.value = false
    }
}

function toPayload() {
    return {
        name: form.value.name.trim(),
        gender: form.value.gender,
        address: form.value.address.trim() || null,
        warden_name: form.value.warden_name.trim() || null,
        contact_number: form.value.contact_number.trim() || null,
        status: form.value.status
    }
}

watch(() => route.params.id, loadHostel, { immediate: true })
</script>

<style scoped>
.hostel-form-page { max-width: 1100px; }
.page-eyebrow { color: #64748b; font-size: .7rem; font-weight: 800; letter-spacing: .11em; }
.hostel-form-card { border: 1px solid #e7edf5; border-radius: 1rem; box-shadow: 0 .5rem 1.5rem rgba(23, 35, 59, .045); }
.form-label { color: #34425a; font-weight: 600; }
</style>

<template>
    <div class="decision-backdrop" @click.self="cancel" @keydown.esc.prevent.stop="cancel">
        <section
            ref="dialog"
            class="modal-dialog modal-dialog-centered decision-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="teacher-leave-decision-title"
            aria-describedby="teacher-leave-decision-description"
            tabindex="-1"
        >
            <div class="modal-content border-0 shadow">
                <header class="modal-header">
                    <h2 id="teacher-leave-decision-title" class="modal-title fs-5">
                        {{ decision === 'approve' ? 'Approve leave application' : 'Reject leave application' }}
                    </h2>
                    <button
                        type="button"
                        class="btn-close"
                        aria-label="Close"
                        :disabled="loading"
                        @click="cancel"
                    ></button>
                </header>

                <form @submit.prevent="confirmDecision">
                    <div class="modal-body">
                        <p id="teacher-leave-decision-description" class="text-secondary">
                            Confirm {{ decision }} for {{ applicationLabel || 'this application' }}.
                        </p>
                        <label class="form-label" for="teacher-leave-decision-remarks">
                            {{ decision === 'approve' ? 'Approval' : 'Rejection' }} remarks
                            <span class="text-secondary fw-normal">(optional)</span>
                        </label>
                        <textarea
                            id="teacher-leave-decision-remarks"
                            v-model.trim="remarks"
                            class="form-control"
                            rows="3"
                            maxlength="5000"
                            :disabled="loading"
                            placeholder="Add remarks if needed"
                        ></textarea>
                        <div v-if="errorMessage" class="alert alert-danger mt-3 mb-0" role="alert">
                            {{ errorMessage }}
                        </div>
                    </div>

                    <footer class="modal-footer">
                        <button class="btn btn-outline-secondary" type="button" :disabled="loading" @click="cancel">
                            Cancel
                        </button>
                        <button
                            class="btn"
                            :class="decision === 'approve' ? 'btn-success' : 'btn-danger'"
                            type="submit"
                            :disabled="loading"
                        >
                            <span v-if="loading" class="spinner-border spinner-border-sm me-1" aria-hidden="true"></span>
                            {{ loading ? 'Saving...' : decision === 'approve' ? 'Confirm approval' : 'Confirm rejection' }}
                        </button>
                    </footer>
                </form>
            </div>
        </section>
    </div>
</template>

<script setup>
import { onMounted, ref } from 'vue'

const props = defineProps({
    decision: {
        type: String,
        required: true,
        validator: (value) => ['approve', 'reject'].includes(value)
    },
    applicationLabel: {
        type: String,
        default: ''
    },
    loading: {
        type: Boolean,
        default: false
    },
    errorMessage: {
        type: String,
        default: ''
    }
})

const emit = defineEmits(['confirm', 'cancel'])
const dialog = ref(null)
const remarks = ref('')

function cancel() {
    if (!props.loading) emit('cancel')
}

function confirmDecision() {
    if (!props.loading) emit('confirm', remarks.value)
}

onMounted(() => dialog.value?.focus())
</script>

<style scoped>
.decision-backdrop { align-items: center; background: rgba(15, 23, 42, .5); display: flex; inset: 0; justify-content: center; overflow-y: auto; padding: 1rem; position: fixed; z-index: 1080; }
.decision-dialog { margin: auto; max-width: 32rem; width: 100%; }
.modal-content { border-radius: 1rem; }
</style>

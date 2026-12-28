<template>
    <main class="login-page">
        <section class="login-card card">
            <div class="login-brand">
                <span class="login-brand-icon">
                    <i class="bi bi-mortarboard-fill" aria-hidden="true"></i>
                </span>
                <div>
                    <p class="login-eyebrow mb-1">SCHOOL MANAGEMENT</p>
                    <h1 class="h4 mb-0">Welcome back</h1>
                </div>
            </div>

            <p class="text-secondary mb-4">Sign in with your school account to continue.</p>

            <div v-if="errorMessage" class="alert alert-danger" role="alert">
                {{ errorMessage }}
            </div>

            <form ref="formElement" @submit.prevent="submit">
                <div class="mb-3">
                    <label class="form-label" for="login-email">Email address</label>
                    <input
                        id="login-email"
                        v-model.trim="form.email"
                        class="form-control form-control-lg"
                        :class="{ 'is-invalid': fieldErrors.email?.length }"
                        type="email"
                        name="email"
                        autocomplete="username"
                        required
                        autofocus
                    >
                    <div v-if="fieldErrors.email?.length" class="invalid-feedback">
                        {{ fieldErrors.email[0] }}
                    </div>
                </div>

                <div class="mb-4">
                    <label class="form-label" for="login-password">Password</label>
                    <input
                        id="login-password"
                        v-model="form.password"
                        class="form-control form-control-lg"
                        :class="{ 'is-invalid': fieldErrors.password?.length }"
                        type="password"
                        name="password"
                        autocomplete="current-password"
                        required
                    >
                    <div v-if="fieldErrors.password?.length" class="invalid-feedback">
                        {{ fieldErrors.password[0] }}
                    </div>
                </div>

                <button class="btn btn-primary btn-lg w-100" type="submit" :disabled="submitting">
                    <span v-if="submitting" class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>
                    {{ submitting ? 'Signing in...' : 'Sign in' }}
                </button>
            </form>

            <p class="login-footnote mb-0">
                <i class="bi bi-shield-lock me-1" aria-hidden="true"></i>
                Your session is secured with your school account.
            </p>
        </section>
    </main>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'

const route = useRoute()
const router = useRouter()
const store = useStore()
const formElement = ref(null)
const submitting = ref(false)
const errorMessage = ref('')
const fieldErrors = ref({})
const form = reactive({
    email: '',
    password: ''
})

function showRouteMessage() {
    if (route.query.logoutError) {
        errorMessage.value = 'Your browser session was cleared, but the server could not confirm logout. Check your connection.'
    } else if (route.query.authError === 'forbidden') {
        errorMessage.value = 'Your account is not permitted to access the school system.'
    } else if (route.query.authError === 'unavailable') {
        errorMessage.value = 'Unable to verify your session. Check the API connection and try again.'
    }
}

function getRedirectTarget() {
    const redirect = route.query.redirect
    return typeof redirect === 'string' && redirect.startsWith('/') && !redirect.startsWith('//')
        ? redirect
        : { name: 'HostelDashboard' }
}

async function submit() {
    if (!formElement.value?.reportValidity()) {
        return
    }

    submitting.value = true
    errorMessage.value = ''
    fieldErrors.value = {}

    try {
        await store.dispatch('login', {
            email: form.email,
            password: form.password
        })
        form.password = ''
        await router.replace(getRedirectTarget())
    } catch (error) {
        const status = error.response?.status
        const validationErrors = error.response?.data?.errors

        if (status === 422 && validationErrors) {
            fieldErrors.value = validationErrors
            errorMessage.value = Object.values(validationErrors).flat().join(' ')
        } else if (status === 401) {
            errorMessage.value = 'The email or password is incorrect.'
        } else if (status === 403) {
            errorMessage.value = 'Your account is not permitted to sign in.'
        } else if (status === 419) {
            errorMessage.value = 'The security token expired. Refresh the page and try again.'
        } else {
            errorMessage.value = error.response?.data?.message
                || 'Unable to connect to the school API. Check the API URL and try again.'
        }
    } finally {
        submitting.value = false
    }
}

onMounted(showRouteMessage)
</script>

<style scoped>
.login-page {
    align-items: center;
    background:
        radial-gradient(circle at 12% 12%, rgba(13, 148, 136, .13), transparent 28rem),
        linear-gradient(135deg, #f3f6fb, #eef4f7);
    display: flex;
    justify-content: center;
    min-height: 100vh;
    padding: 1.5rem;
}

.login-card {
    border: 1px solid #e2e8f0;
    border-radius: 1.25rem;
    box-shadow: 0 1.25rem 3.5rem rgba(15, 23, 42, .1);
    max-width: 27rem;
    padding: clamp(1.5rem, 5vw, 2.5rem);
    width: 100%;
}

.login-brand {
    align-items: center;
    display: flex;
    gap: 1rem;
    margin-bottom: 1.75rem;
}

.login-brand-icon {
    align-items: center;
    background: #e6f4f2;
    border-radius: 1rem;
    color: #0f766e;
    display: inline-flex;
    flex: 0 0 3.25rem;
    font-size: 1.5rem;
    height: 3.25rem;
    justify-content: center;
}

.login-eyebrow {
    color: #64748b;
    font-size: .68rem;
    font-weight: 800;
    letter-spacing: .12em;
}

.form-label {
    color: #334155;
    font-weight: 600;
}

.login-footnote {
    border-top: 1px solid #e9eef4;
    color: #64748b;
    font-size: .82rem;
    margin-top: 1.5rem;
    padding-top: 1.25rem;
    text-align: center;
}
</style>

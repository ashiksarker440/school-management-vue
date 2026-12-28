<template>
    <div class="admin-shell">
        <div
            class="sidebar-backdrop"
            aria-hidden="true"
            @click="closeMobileSidebar"
        ></div>

        <Sidebar :show-workspace-user="!isTeacherLeaveArea" @navigate="closeMobileSidebar" />

        <div class="admin-main">
            <Navbar
                :sidebar-expanded="sidebarExpanded"
                :show-account-menu="!isTeacherLeaveArea"
                @toggle-sidebar="toggleSidebar"
                @logout="handleLogout"
            />

            <main class="dashboard-content">
                <RouterView />
            </main>

            <Footer />
        </div>
    </div>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { RouterView, useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import Sidebar from '../components/Sidebar.vue'
import Navbar from '../components/Navbar.vue'
import Footer from '../components/Footer.vue'

const router = useRouter()
const route = useRoute()
const store = useStore()
const isMini = ref(false)
const isMobileOpen = ref(false)
let breakpointQuery

const sidebarExpanded = computed(() => (
    isDesktop() ? !isMini.value : isMobileOpen.value
))
const isTeacherLeaveArea = computed(() => route.path.startsWith('/teacher-leaves'))

function isDesktop() {
    return window.matchMedia('(min-width: 992px)').matches
}

function readSavedMiniState() {
    try {
        return window.localStorage.getItem('adminHMD.sidebarMini') === 'true'
    } catch (error) {
        console.warn('Could not read the saved sidebar preference.', error)
        return false
    }
}

function saveMiniState() {
    try {
        window.localStorage.setItem('adminHMD.sidebarMini', String(isMini.value))
    } catch (error) {
        console.warn('Could not save the sidebar preference.', error)
    }
}

function syncSidebarState() {
    document.body.classList.toggle('sidebar-mini', isDesktop() && isMini.value)
    document.body.classList.toggle('sidebar-open', !isDesktop() && isMobileOpen.value)
}

function toggleSidebar() {
    if (isDesktop()) {
        isMini.value = !isMini.value
        saveMiniState()
    } else {
        isMobileOpen.value = !isMobileOpen.value
    }

    syncSidebarState()
}

function closeMobileSidebar() {
    if (!isDesktop()) {
        isMobileOpen.value = false
        syncSidebarState()
    }
}

function handleBreakpointChange() {
    isMobileOpen.value = false
    syncSidebarState()
}

async function handleLogout() {
    try {
        await store.dispatch('logout')
        await router.replace({ name: 'Login' })
    } catch (error) {
        console.error('The server could not confirm logout.', error)
        await router.replace({ name: 'Login', query: { logoutError: '1' } })
    }
}

onMounted(() => {
    breakpointQuery = window.matchMedia('(min-width: 992px)')
    isMini.value = readSavedMiniState()
    syncSidebarState()

    breakpointQuery.addEventListener('change', handleBreakpointChange)
})

onBeforeUnmount(() => {
    breakpointQuery?.removeEventListener('change', handleBreakpointChange)
    document.body.classList.remove('sidebar-mini', 'sidebar-open')
})
</script>

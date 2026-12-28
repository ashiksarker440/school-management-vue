<template>
    <aside class="admin-sidebar" id="adminSidebar" aria-label="Main navigation">
        <div class="sidebar-header">
            <RouterLink class="brand-mark" to="/" aria-label="School Management">
                <span class="brand-icon">
                    <i class="bi bi-grid-1x2-fill" aria-hidden="true"></i>
                </span>
                <span class="brand-copy">
                    <span class="brand-title">School</span>
                    <span class="brand-subtitle">Management</span>
                </span>
            </RouterLink>
        </div>

        <nav class="sidebar-nav">

            <a class="nav-link" href="http://localhost:8000/students">
                <span class="nav-icon">
                    <i class="bi bi-person" aria-hidden="true"></i>
                </span>
                <span class="nav-text">Student</span>
            </a>
            <RouterLink v-for="item in navigation" :key="item.path" :to="item.path" class="nav-link"
                active-class="active" @click="$emit('navigate')">
                <span class="nav-icon">
                    <i :class="`bi ${item.icon}`" aria-hidden="true"></i>
                </span>
                <span class="nav-text">{{ item.label }}</span>
            </RouterLink>
        </nav>

        <div v-if="showWorkspaceUser" class="sidebar-user">
            <img class="avatar-img avatar-md sidebar-user-avatar" src="/assets/images/avatar/avatar.jpg"
                alt="School Admin">
            <strong>School Admin</strong>
            <small>Active Workspace</small>
        </div>

        <div class="sidebar-footer">
            <span class="status-dot"></span>
            <span class="sidebar-footer-text">System running smoothly</span>
        </div>
    </aside>
</template>

<script>
import { RouterLink } from 'vue-router'

const navigation = [
    { label: 'Dashboard', path: '/', icon: 'bi-speedometer2' },
    { label: 'Hostel Dashboard', path: '/hostel/dashboard', icon: 'bi-buildings' },
    { label: 'Hostels', path: '/hostels', icon: 'bi-house-door' },
    { label: 'Floors', path: '/hostel/floors', icon: 'bi-layers' },
    { label: 'Rooms', path: '/hostel/rooms', icon: 'bi-door-open' },
    { label: 'Beds', path: '/hostel/beds', icon: 'bi-grid-3x3-gap' },
    { label: 'Allocations', path: '/hostel/allocations', icon: 'bi-person-check' },
    { label: 'Hostel Fees', path: '/hostel/fees', icon: 'bi-cash-coin' },
    { label: 'Classes', path: '/classes', icon: 'bi-easel' },
    { label: 'Teachers', path: '/teachers', icon: 'bi-person-workspace' },
    { label: 'Apply for Leave', path: '/teacher-leaves/apply', icon: 'bi-calendar2-plus' },
    { label: 'Check Leave Status', path: '/teacher-leaves/status', icon: 'bi-search' },
    { label: 'Teacher Leave Admin', path: '/teacher-leaves', icon: 'bi-calendar2-week' },
    { label: 'Departments', path: '/departments', icon: 'bi-building' },
    { label: 'Attendances', path: '/attendances', icon: 'bi-calendar-check' },
    { label: 'Designations', path: '/designations', icon: 'bi-award' },
    { label: 'Groups', path: '/groups', icon: 'bi-collection' },
    { label: 'Sections', path: '/sections', icon: 'bi-list-columns' },
    { label: 'Shifts', path: '/shifts', icon: 'bi-clock-history' },
    { label: 'Sessions', path: '/sessions', icon: 'bi-calendar3' },
    { label: 'Fees', path: '/fees', icon: 'bi-cash-stack' },
    { label: 'Fee Categories', path: '/fee-categories', icon: 'bi-tags' },
    { label: 'Fee Payments', path: '/fee-payments', icon: 'bi-receipt' },
    { label: 'Subjects', path: '/subjects', icon: 'bi-book' },
    { label: 'Exams', path: '/exams', icon: 'bi-journal-text' },
    { label: 'Exam Subjects', path: '/exam-subjects', icon: 'bi-journals' },
    { label: 'Results', path: '/results', icon: 'bi-award' },
    { label: 'Certificates', path: '/certificates', icon: 'bi-file-earmark-text' }
]

export default {
    name: 'Sidebar',
    props: {
        showWorkspaceUser: {
            type: Boolean,
            default: true
        }
    },
    components: {
        RouterLink
    },
    emits: ['navigate'],
    data() {
        return {
            navigation
        }
    }
}
</script>

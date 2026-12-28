<template>
    <nav class="navbar admin-navbar navbar-expand bg-white">
        <div class="container-fluid px-3 px-lg-4">
            <button
                class="sidebar-toggle"
                type="button"
                data-sidebar-toggle
                aria-controls="adminSidebar"
                :aria-expanded="sidebarExpanded"
                aria-label="Toggle sidebar"
                @click="$emit('toggle-sidebar')"
            >
                <span></span>
                <span></span>
                <span></span>
            </button>

            <form class="d-none d-md-flex ms-3 flex-grow-1" role="search" @submit.prevent>
                <input
                    class="form-control search-input"
                    type="search"
                    placeholder="Search users, orders, reports"
                    aria-label="Search"
                >
            </form>

            <div class="navbar-actions ms-auto">
                <button
                    class="icon-button theme-toggle"
                    type="button"
                    :aria-label="themeLabel"
                    :title="themeLabel"
                    @click="toggleTheme"
                >
                    <i :class="themeIcon" aria-hidden="true"></i>
                </button>

                <div class="dropdown">
                    <button
                        class="icon-button"
                        type="button"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                        aria-label="Notifications"
                    >
                        <span class="notification-dot"></span>
                        <i class="bi bi-bell" aria-hidden="true"></i>
                    </button>
                    <div class="dropdown-menu dropdown-menu-end notification-menu">
                        <div class="dropdown-header fw-bold text-body">Notifications</div>
                        <a class="dropdown-item" href="#notifications" @click.prevent>
                            <span class="notification-title">New user registered</span>
                            <span class="notification-time">4 minutes ago</span>
                        </a>
                        <a class="dropdown-item" href="#notifications" @click.prevent>
                            <span class="notification-title">Revenue target reached</span>
                            <span class="notification-time">32 minutes ago</span>
                        </a>
                        <a class="dropdown-item" href="#notifications" @click.prevent>
                            <span class="notification-title">Security review completed</span>
                            <span class="notification-time">1 hour ago</span>
                        </a>
                    </div>
                </div>

                <div v-if="showAccountMenu" class="dropdown">
                    <button
                        class="profile-button dropdown-toggle"
                        type="button"
                        data-bs-toggle="dropdown"
                        aria-expanded="false"
                        aria-label="Admin account"
                    >
                        <img
                            class="avatar-img avatar-sm"
                            src="/assets/images/avatar/avatar.jpg"
                            alt="Admin Hasan"
                        >
                        <span class="profile-name d-none d-sm-inline">Admin Hasan</span>
                    </button>
                    <ul class="dropdown-menu dropdown-menu-end">
                        <li><a class="dropdown-item" href="#profile" @click.prevent>Profile</a></li>
                        <li><a class="dropdown-item" href="#settings" @click.prevent>Account settings</a></li>
                        <li><hr class="dropdown-divider"></li>
                        <li>
                            <button class="dropdown-item text-danger" type="button" @click="$emit('logout')">
                                Sign out
                            </button>
                        </li>
                    </ul>
                </div>
            </div>
        </div>
    </nav>
</template>

<script>
export default {
    name: 'Navbar',
    props: {
        sidebarExpanded: {
            type: Boolean,
            default: true
        },
        showAccountMenu: {
            type: Boolean,
            default: true
        }
    },
    emits: ['logout', 'toggle-sidebar'],
    data() {
        return {
            theme: 'light'
        }
    },
    computed: {
        themeLabel() {
            return `Switch to ${this.theme === 'dark' ? 'light' : 'dark'} mode`
        },
        themeIcon() {
            return this.theme === 'dark' ? 'bi bi-sun' : 'bi bi-moon-stars'
        }
    },
    mounted() {
        this.theme = this.getPreferredTheme()
        this.applyTheme()
    },
    methods: {
        getPreferredTheme() {
            try {
                const savedTheme = window.localStorage.getItem('adminHMD.colorTheme')
                if (savedTheme === 'dark' || savedTheme === 'light') {
                    return savedTheme
                }
            } catch (error) {
                console.warn('Could not read the saved color theme.', error)
            }

            return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
        },
        applyTheme() {
            document.documentElement.setAttribute('data-theme', this.theme)
            document.documentElement.setAttribute('data-bs-theme', this.theme)
        },
        toggleTheme() {
            this.theme = this.theme === 'dark' ? 'light' : 'dark'
            this.applyTheme()

            try {
                window.localStorage.setItem('adminHMD.colorTheme', this.theme)
            } catch (error) {
                console.warn('Could not save the color theme preference.', error)
            }
        }
    }
}
</script>

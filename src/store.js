import { createStore } from 'vuex'
import { authApi } from './services/authApi'

export default createStore({
    state() {
        return {
            user: null,
            roles: [],
            teacher_id: null,
            isAuthenticated: false,
            authChecked: false
        }
    },
    mutations: {
        setAuthenticatedUser(state, user) {
            state.user = {
                id: user.id,
                name: user.name,
                email: user.email
            }
            state.roles = [...user.roles]
            state.teacher_id = user.teacher_id
            state.isAuthenticated = true
            state.authChecked = true
        },
        clearAuthentication(state) {
            state.user = null
            state.roles = []
            state.teacher_id = null
            state.isAuthenticated = false
            state.authChecked = true
        }
    },
    actions: {
        async login({ dispatch }, credentials) {
            await authApi.csrfCookie()
            await authApi.login(credentials)

            const user = await dispatch('fetchUser', { force: true })
            if (!user) {
                throw new Error('The authenticated session could not be verified.')
            }

            return user
        },
        async fetchUser({ state, commit }, { force = false } = {}) {
            if (state.authChecked && !force) {
                return state.user
            }

            try {
                const response = await authApi.me()
                const user = response?.data?.data

                if (!user || !Array.isArray(user.roles) || !Object.prototype.hasOwnProperty.call(user, 'teacher_id')) {
                    throw new Error('The authenticated user response is invalid.')
                }

                commit('setAuthenticatedUser', user)

                return state.user
            } catch (error) {
                if (error.response?.status === 401) {
                    commit('clearAuthentication')
                    return null
                }

                throw error
            }
        },
        async logout({ commit }) {
            try {
                await authApi.csrfCookie()
                await authApi.logout()
            } finally {
                commit('clearAuthentication')
            }
        }
    }
})

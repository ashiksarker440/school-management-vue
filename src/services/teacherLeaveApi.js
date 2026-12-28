import axios from 'axios'
import { authApi } from './authApi'

const requestConfig = {
    headers: {
        Accept: 'application/json'
    },
    withCredentials: true,
    withXSRFToken: true
}

export const teacherLeaveApi = {
    getTeachers() {
        return axios.get('/teachers', requestConfig)
    },
    async createTeacherLeave(data) {
        await authApi.csrfCookie()
        return axios.post('/teacher-leaves', data, requestConfig)
    },
    async getTeacherLeaveStatus(data) {
        await authApi.csrfCookie()
        return axios.post('/teacher-leaves/status', data, requestConfig)
    },
    unlockAdmin(pin) {
        return axios.post('/teacher-leaves/admin/unlock', { pin }, requestConfig)
    },
    getAdminTeacherLeaves(params = {}) {
        return axios.get('/teacher-leaves/admin', { ...requestConfig, params })
    },
    getAdminTeacherLeave(id) {
        return axios.get(`/teacher-leaves/admin/${encodeURIComponent(id)}`, requestConfig)
    },
    async approveTeacherLeave(id, data = {}) {
        await authApi.csrfCookie()
        return axios.patch(
            `/teacher-leaves/admin/${encodeURIComponent(id)}/approve`,
            data,
            requestConfig
        )
    },
    async rejectTeacherLeave(id, data = {}) {
        await authApi.csrfCookie()
        return axios.patch(
            `/teacher-leaves/admin/${encodeURIComponent(id)}/reject`,
            data,
            requestConfig
        )
    },
    async lockAdmin() {
        await authApi.csrfCookie()
        return axios.post('/teacher-leaves/admin/lock', {}, requestConfig)
    }
}

export function getTeacherLeaveApiErrorMessage(error) {
    const status = error?.response?.status

    const validationErrors = error?.response?.data?.errors
    if (validationErrors) {
        return Object.values(validationErrors).flat().join(' ')
    }

    if (status === 401) {
        return error?.response?.data?.message || 'The Admin session has expired. Unlock the panel again.'
    }
    if (status === 403) {
        return error?.response?.data?.message || 'You do not have permission to perform this action.'
    }
    if (status === 419) {
        return 'The request failed CSRF verification. Refresh the page and try again.'
    }
    if (status === 429) {
        return error?.response?.data?.message || 'Too many requests. Wait a moment and try again.'
    }

    return error?.response?.data?.message
        || error?.message
        || 'Unable to connect to the teacher leave API. Check the API URL and try again.'
}

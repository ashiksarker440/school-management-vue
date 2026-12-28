import axios from 'axios'

const apiBaseUrl = (import.meta.env.VITE_API_BASE_URL || '/api').replace(/\/+$/, '')
const requestConfig = {
    headers: {
        Accept: 'application/json'
    },
    withCredentials: true,
    withXSRFToken: true
}

function csrfCookieUrl() {
    const url = new URL(apiBaseUrl, window.location.origin)
    const backendPath = url.pathname.replace(/\/api\/?$/i, '').replace(/\/$/, '')
    url.pathname = `${backendPath}/sanctum/csrf-cookie`

    return url.toString()
}

export const authApi = {
    csrfCookie() {
        return axios.get(csrfCookieUrl(), requestConfig)
    },
    login(credentials) {
        return axios.post('/login', credentials, requestConfig)
    },
    me() {
        return axios.get('/me', requestConfig)
    },
    logout() {
        return axios.post('/logout', {}, requestConfig)
    }
}

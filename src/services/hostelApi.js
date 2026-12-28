import axios from 'axios'

const requestConfig = {
    headers: {
        Accept: 'application/json'
    },
    withCredentials: true
}

export const hostelApi = {
    hostels(params = {}) {
        return axios.get('/hostels', { ...requestConfig, params })
    },
    hostel(id) {
        return axios.get(`/hostels/${encodeURIComponent(id)}`, requestConfig)
    },
    createHostel(data) {
        return axios.post('/hostels', data, requestConfig)
    },
    updateHostel(id, data) {
        return axios.put(`/hostels/${encodeURIComponent(id)}`, data, requestConfig)
    },
    deleteHostel(id) {
        return axios.delete(`/hostels/${encodeURIComponent(id)}`, requestConfig)
    },
    floors(params = {}) {
        return axios.get('/hostel-floors', { ...requestConfig, params })
    },
    floor(id) {
        return axios.get(`/hostel-floors/${encodeURIComponent(id)}`, requestConfig)
    },
    createFloor(data) {
        return axios.post('/hostel-floors', data, requestConfig)
    },
    updateFloor(id, data) {
        return axios.put(`/hostel-floors/${encodeURIComponent(id)}`, data, requestConfig)
    },
    deleteFloor(id) {
        return axios.delete(`/hostel-floors/${encodeURIComponent(id)}`, requestConfig)
    },
    rooms(params = {}) {
        return axios.get('/hostel-rooms', { ...requestConfig, params })
    },
    room(id) {
        return axios.get(`/hostel-rooms/${encodeURIComponent(id)}`, requestConfig)
    },
    createRoom(data) {
        return axios.post('/hostel-rooms', data, requestConfig)
    },
    updateRoom(id, data) {
        return axios.put(`/hostel-rooms/${encodeURIComponent(id)}`, data, requestConfig)
    },
    deleteRoom(id) {
        return axios.delete(`/hostel-rooms/${encodeURIComponent(id)}`, requestConfig)
    },
    beds(params = {}) {
        return axios.get('/hostel-beds', { ...requestConfig, params })
    },
    bed(id) {
        return axios.get(`/hostel-beds/${encodeURIComponent(id)}`, requestConfig)
    },
    availableBeds(params = {}) {
        return axios.get('/hostel-beds/availability', { ...requestConfig, params })
    },
    createBed(data) {
        return axios.post('/hostel-beds', data, requestConfig)
    },
    updateBed(id, data) {
        return axios.put(`/hostel-beds/${encodeURIComponent(id)}`, data, requestConfig)
    },
    deleteBed(id) {
        return axios.delete(`/hostel-beds/${encodeURIComponent(id)}`, requestConfig)
    },
    allocations(params = {}) {
        return axios.get('/hostel-allocations', { ...requestConfig, params })
    },
    allocation(id) {
        return axios.get(`/hostel-allocations/${encodeURIComponent(id)}`, requestConfig)
    },
    createAllocation(data) {
        return axios.post('/hostel-allocations/check-in', data, requestConfig)
    },
    updateAllocation(id, data) {
        return axios.put(`/hostel-allocations/${encodeURIComponent(id)}`, data, requestConfig)
    },
    deleteAllocation(id) {
        return axios.delete(`/hostel-allocations/${encodeURIComponent(id)}`, requestConfig)
    },
    checkOutAllocation(id) {
        return axios.post(`/hostel-allocations/${encodeURIComponent(id)}/check-out`, {}, requestConfig)
    },
    students() {
        return axios.get('/students', requestConfig)
    },
    hostelFees(params = {}) {
        return axios.get('/hostel-fees', { ...requestConfig, params })
    },
    hostelFee(id) {
        return axios.get(`/hostel-fees/${encodeURIComponent(id)}`, requestConfig)
    },
    createHostelFee(data) {
        return axios.post('/hostel-fees', data, requestConfig)
    },
    generateMonthlyHostelFees(data) {
        return axios.post('/hostel-fees/generate-monthly', data, requestConfig)
    },
    updateHostelFee(id, data) {
        return axios.put(`/hostel-fees/${encodeURIComponent(id)}`, data, requestConfig)
    },
    deleteHostelFee(id) {
        return axios.delete(`/hostel-fees/${encodeURIComponent(id)}`, requestConfig)
    },
    payments(params = {}) {
        return axios.get('/hostel-payments', { ...requestConfig, params })
    },
    createHostelPayment(data) {
        return axios.post('/hostel-payments', data, requestConfig)
    },
    summary() {
        return axios.get('/hostel-reports/summary', requestConfig)
    },
    occupancy() {
        return axios.get('/hostel-reports/occupancy', requestConfig)
    }
}

export function getHostelApiErrorMessage(error) {
    const status = error?.response?.status

    if (status === 401) {
        return 'Please sign in to the school system to manage hostels.'
    }
    if (status === 403) {
        return 'Your account does not have permission to manage hostels.'
    }

    const validationErrors = error?.response?.data?.errors
    if (validationErrors) {
        return Object.values(validationErrors).flat().join(' ')
    }

    return error?.response?.data?.message
        || error?.message
        || 'Unable to connect to the hostel API. Check the API URL and try again.'
}

export async function fetchAllPages(request, params = {}) {
    const firstResponse = await request({ ...params, page: 1, per_page: 100 })
    const firstData = firstResponse?.data?.data
    const firstMeta = firstResponse?.data?.meta
    const lastPage = Number(firstMeta?.last_page)

    if (!Array.isArray(firstData) || !Number.isInteger(lastPage) || lastPage < 1) {
        throw new Error('The API returned an invalid paginated response.')
    }

    const records = [...firstData]
    const batchSize = 4

    for (let firstPage = 2; firstPage <= lastPage; firstPage += batchSize) {
        const pageNumbers = Array.from(
            { length: Math.min(batchSize, lastPage - firstPage + 1) },
            (_, index) => firstPage + index
        )
        const responses = await Promise.all(pageNumbers.map((page) => (
            request({ ...params, page, per_page: 100 })
        )))

        for (const response of responses) {
            const pageData = response?.data?.data
            if (!Array.isArray(pageData)) {
                throw new Error('The API returned an invalid page of records.')
            }
            records.push(...pageData)
        }
    }

    return records
}

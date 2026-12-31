import axios from 'axios'

export const dashboardApi = {
    summary(params = {}) {
        return axios.get('/dashboard', { params })
    },
    recordTeacherAttendance(data) {
        return axios.post('/teacher-attendances', data)
    }
}

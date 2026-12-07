import apiClient from './apiClient'

export default {
  login(credentials) {
    return apiClient.post('/auth/login', credentials)
  },
  register(data) {
    return apiClient.post('/auth/register', data)
  },
  getProfile() {
    return apiClient.get('/auth/profile')
  },
  updateProfile(data) {
    return apiClient.put('/auth/profile', data)
  },
  getStatusEmail() {
    return apiClient.get('/auth/email/status')
  },
  simpanKonfigurasiEmail(data) {
    return apiClient.post('/auth/email/config', data)
  },
  testKirimEmail(email) {
    return apiClient.post('/auth/email/test', { email })
  },
}


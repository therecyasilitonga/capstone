import apiClient from './apiClient'

export default {
  getAll() {
    return apiClient.get('/users')
  },
  create(payload) {
    return apiClient.post('/users', payload)
  },
  updateRole(id, role) {
    return apiClient.patch(`/users/${id}/role`, { role })
  },
}

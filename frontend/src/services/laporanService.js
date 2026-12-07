import apiClient from './apiClient'

export default {
  getAll(params) {
    return apiClient.get('/laporan', { params })
  },
  getById(id) {
    return apiClient.get(`/laporan/${id}`)
  },
  create(formData) {
    return apiClient.post('/laporan', formData)
  },
  update(id, formData) {
    return apiClient.put(`/laporan/${id}`, formData)
  },
  delete(id) {
    return apiClient.delete(`/laporan/${id}`)
  },
  updateStatus(id, payload) {
    return apiClient.patch(`/laporan/${id}/status`, payload)
  },
  assignPetugas(id, payload) {
    return apiClient.patch(`/laporan/${id}/tugaskan`, payload)
  },
  uploadBuktiPerbaikan(id, formData) {
    return apiClient.post(`/laporan/${id}/bukti`, formData)
  },
  kirimFeedback(id, payload) {
    return apiClient.post(`/laporan/${id}/feedback`, payload)
  },
  getPetugasTersedia() {
    return apiClient.get('/laporan/petugas-tersedia')
  },
  getRekapStatistik() {
    return apiClient.get('/dashboard/rekap')
  },
}

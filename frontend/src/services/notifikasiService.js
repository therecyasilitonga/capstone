import apiClient from './apiClient'

export default {
  getAll() {
    return apiClient.get('/notifikasi')
  },
  tandaiDibaca(id) {
    return apiClient.patch(`/notifikasi/${id}/baca`)
  },
  tandaiSemuaDibaca() {
    return apiClient.patch('/notifikasi/baca-semua')
  },
}

// Foto yang diunggah disimpan backend di /uploads, jadi alamatnya harus diawali origin backend
const ORIGIN_BACKEND = new URL(import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api').origin

export function urlFile(path) {
  if (!path) return null
  if (/^https?:\/\//.test(path)) return path
  return `${ORIGIN_BACKEND}${path}`
}

// Menyusun pesan galat yang ramah pengguna dari galat axios
export function pesanGalat(error, cadangan = 'Terjadi kesalahan, silakan coba lagi') {
  if (error?.response?.data?.message) return error.response.data.message
  if (error?.code === 'ECONNABORTED') return 'Server terlalu lama merespons, coba lagi sebentar lagi'
  if (error?.request && !error.response) {
    return 'Tidak dapat terhubung ke server. Pastikan backend sudah berjalan.'
  }
  return error?.message || cadangan
}

export function inisial(nama = '') {
  const kata = nama.trim().split(/\s+/).filter(Boolean)
  if (kata.length === 0) return '?'
  if (kata.length === 1) return kata[0].slice(0, 2).toUpperCase()
  return (kata[0][0] + kata[kata.length - 1][0]).toUpperCase()
}

export function linkGoogleMaps(lat, lng) {
  return `https://www.google.com/maps?q=${lat},${lng}`
}

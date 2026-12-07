import axios from 'axios'

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api',
  timeout: 20000,
})

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const url = error.config?.url || ''
    const galatLogin = url.includes('/auth/login') || url.includes('/auth/register')

    // Token kedaluwarsa atau tidak valid: bersihkan sesi lalu arahkan ke halaman masuk.
    // Percobaan login yang gagal (juga 401) tidak boleh memicu pengalihan ini.
    if (error.response?.status === 401 && !galatLogin) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      const { default: router } = await import('@/router')
      if (router.currentRoute.value.name !== 'login') {
        router.replace({ name: 'login', query: { sesi: 'berakhir' } })
      }
    }
    return Promise.reject(error)
  }
)

export default apiClient

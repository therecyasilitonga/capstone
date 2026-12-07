import { defineStore } from 'pinia'
import authService from '@/services/authService'
import { ROLE_META } from '@/utils/konstanta'
import { useNotifikasiStore } from '@/store/notifikasiStore'

function bacaUserTersimpan() {
  try {
    const raw = localStorage.getItem('user')
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

// Membaca waktu kedaluwarsa dari payload JWT agar token basi tidak dianggap login
function tokenMasihBerlaku(token) {
  if (!token) return false
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')))
    return !payload.exp || payload.exp * 1000 > Date.now()
  } catch {
    return false
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: bacaUserTersimpan(),
    token: localStorage.getItem('token') || null,
  }),

  getters: {
    isLoggedIn: (state) => tokenMasihBerlaku(state.token) && !!state.user,
    role: (state) => state.user?.role || null,
    halamanUtama() {
      return ROLE_META[this.role]?.beranda || '/login'
    },
  },

  actions: {
    async login(credentials) {
      const response = await authService.login(credentials)
      this.token = response.data.data.token
      this.user = response.data.data.user

      localStorage.setItem('token', this.token)
      localStorage.setItem('user', JSON.stringify(this.user))

      return this.user
    },

    async register(data) {
      return await authService.register(data)
    },

    async updateProfile(data) {
      const response = await authService.updateProfile(data)
      this.user = response.data.data
      localStorage.setItem('user', JSON.stringify(this.user))
      return this.user
    },

    logout() {
      this.token = null
      this.user = null
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      useNotifikasiStore().bersihkan()
    },
  },
})


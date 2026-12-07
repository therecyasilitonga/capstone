import { defineStore } from 'pinia'
import notifikasiService from '@/services/notifikasiService'

export const useNotifikasiStore = defineStore('notifikasi', {
  state: () => ({
    daftar: [],
    belumDibaca: 0,
    memuat: false,
  }),

  actions: {
    async muatNotifikasi({ senyap = false } = {}) {
      if (!senyap) this.memuat = true
      try {
        const res = await notifikasiService.getAll()
        const payload = res.data?.data || {}
        this.daftar = payload.daftar || []
        this.belumDibaca = payload.belum_dibaca ?? 0
      } catch {
        // Kegagalan latar belakang tidak perlu mengganggu tampilan utama
      } finally {
        this.memuat = false
      }
    },

    async tandaiDibaca(id) {
      const target = this.daftar.find((item) => item.id === id)
      if (target && !target.sudah_dibaca) {
        target.sudah_dibaca = true
        this.belumDibaca = Math.max(0, this.belumDibaca - 1)
      }
      try {
        await notifikasiService.tandaiDibaca(id)
      } catch {
        // abaikan jika gagal
      }
    },

    async tandaiSemuaDibaca() {
      this.daftar.forEach((item) => {
        item.sudah_dibaca = true
      })
      this.belumDibaca = 0
      try {
        await notifikasiService.tandaiSemuaDibaca()
      } catch {
        // abaikan jika gagal
      }
    },

    bersihkan() {
      this.daftar = []
      this.belumDibaca = 0
    },
  },
})

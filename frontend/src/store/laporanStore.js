import { defineStore } from 'pinia'
import laporanService from '@/services/laporanService'
import { pesanGalat } from '@/utils/berkas'

export const useLaporanStore = defineStore('laporan', {
  state: () => ({
    daftarLaporan: [],
    laporanTerpilih: null,
    isLoading: false,
    isLoadingDetail: false,
    errorMessage: null,
    // jumlah antrean kerja admin, dipakai untuk lencana angka di sidebar
    antrean: { menunggu: 0, valid: 0 },
  }),

  getters: {
    laporanMenunggu: (state) =>
      state.daftarLaporan.filter((item) => item.status === 'menunggu_verifikasi'),
    laporanSelesai: (state) => state.daftarLaporan.filter((item) => item.status === 'selesai'),
  },

  actions: {
    async ambilSemuaLaporan(params = {}) {
      this.isLoading = true
      this.errorMessage = null
      try {
        const response = await laporanService.getAll(params)
        this.daftarLaporan = response.data.data
      } catch (error) {
        this.errorMessage = pesanGalat(error, 'Gagal memuat data laporan')
      } finally {
        this.isLoading = false
      }
    },

    async ambilDetailLaporan(id) {
      this.isLoadingDetail = true
      this.errorMessage = null
      try {
        const response = await laporanService.getById(id)
        this.laporanTerpilih = response.data.data
        return this.laporanTerpilih
      } catch (error) {
        this.laporanTerpilih = null
        this.errorMessage = pesanGalat(error, 'Gagal memuat detail laporan')
        return null
      } finally {
        this.isLoadingDetail = false
      }
    },

    // Menyelaraskan satu laporan hasil respons API ke daftar dan detail yang sedang dibuka
    perbarui(laporan) {
      const index = this.daftarLaporan.findIndex((item) => item.id === laporan.id)
      if (index !== -1) this.daftarLaporan[index] = { ...this.daftarLaporan[index], ...laporan }
      if (this.laporanTerpilih?.id === laporan.id) this.laporanTerpilih = laporan
    },

    async buatLaporanBaru(formData) {
      const response = await laporanService.create(formData)
      this.daftarLaporan.unshift(response.data.data)
      return response.data.data
    },

    async perbaruiLaporan(id, formData) {
      const response = await laporanService.update(Number(id), formData)
      this.perbarui(response.data.data)
      return response.data.data
    },

    async hapusLaporan(id) {
      await laporanService.delete(Number(id))
      this.daftarLaporan = this.daftarLaporan.filter((item) => item.id !== Number(id))
      if (this.laporanTerpilih?.id === Number(id)) {
        this.laporanTerpilih = null
      }
    },

    async verifikasiLaporan(id, status, tambahan = {}) {
      const response = await laporanService.updateStatus(Number(id), { status, ...tambahan })
      this.perbarui(response.data.data)
      return response.data.data
    },

    async tugaskanPetugas(id, idPetugas, catatan = '') {
      const response = await laporanService.assignPetugas(Number(id), {
        id_petugas: idPetugas,
        catatan,
      })
      this.perbarui(response.data.data)
      return response.data.data
    },

    async unggahBukti(id, berkas) {
      const formData = new FormData()
      formData.append('bukti', berkas)
      const response = await laporanService.uploadBuktiPerbaikan(Number(id), formData)
      this.perbarui(response.data.data)
      return response.data.data
    },

    async kirimFeedback(id, rating, ulasan) {
      const response = await laporanService.kirimFeedback(Number(id), { rating, ulasan })
      this.perbarui(response.data.data)
      return response.data.data
    },

    async muatAntrean() {
      try {
        const response = await laporanService.getAll({ status: 'menunggu_verifikasi,valid' })
        const data = response.data.data
        this.antrean = {
          menunggu: data.filter((item) => item.status === 'menunggu_verifikasi').length,
          valid: data.filter((item) => item.status === 'valid').length,
        }
      } catch {
        // lencana hanya pelengkap; kegagalan tidak perlu mengganggu halaman
      }
    },
  },
})

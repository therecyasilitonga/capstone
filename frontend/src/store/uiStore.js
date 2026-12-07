import { defineStore } from 'pinia'

let urutanToast = 0

export const useUiStore = defineStore('ui', {
  state: () => ({
    toasts: [],
    sidebarTerbuka: false,
  }),

  actions: {
    tambahToast(tipe, pesan, durasi = 4500) {
      const id = ++urutanToast
      this.toasts.push({ id, tipe, pesan })
      if (durasi > 0) setTimeout(() => this.hapusToast(id), durasi)
      return id
    },
    hapusToast(id) {
      this.toasts = this.toasts.filter((item) => item.id !== id)
    },
    bukaSidebar() {
      this.sidebarTerbuka = true
    },
    tutupSidebar() {
      this.sidebarTerbuka = false
    },
  },
})

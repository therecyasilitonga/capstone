<script setup>
import { onMounted, onUnmounted } from 'vue'
import { RouterView } from 'vue-router'
import SidebarComponent from './SidebarComponent.vue'
import NavbarComponent from './NavbarComponent.vue'
import { useAuthStore } from '@/store/authStore'
import { useLaporanStore } from '@/store/laporanStore'
import { useNotifikasiStore } from '@/store/notifikasiStore'

const authStore = useAuthStore()
const laporanStore = useLaporanStore()
const notifikasiStore = useNotifikasiStore()

let timerNotifikasi = null

onMounted(() => {
  if (authStore.role === 'admin') laporanStore.muatAntrean()
  notifikasiStore.muatNotifikasi()
  timerNotifikasi = setInterval(() => {
    if (authStore.isLoggedIn) {
      notifikasiStore.muatNotifikasi({ senyap: true })
    }
  }, 30000)
})

onUnmounted(() => {
  if (timerNotifikasi) clearInterval(timerNotifikasi)
})
</script>

<template>
  <div class="min-h-screen lg:pl-72">
    <SidebarComponent />
    <div class="flex min-h-screen flex-col">
      <NavbarComponent />
      <main class="flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div class="mx-auto w-full max-w-7xl">
          <RouterView />
        </div>
      </main>
    </div>
  </div>
</template>

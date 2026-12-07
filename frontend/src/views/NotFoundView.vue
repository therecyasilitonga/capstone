<script setup>
import { useAuthStore } from '@/store/authStore'
import IkonSvg from '@/components/common/IkonSvg.vue'

const authStore = useAuthStore()
</script>

<template>
  <div class="flex min-h-screen flex-col items-center justify-center bg-canvas px-6 text-center">
    <div class="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-white shadow-card">
      <img src="/logo.png" alt="Logo Dishub" class="h-11 w-auto" />
    </div>
    <p class="text-6xl font-extrabold text-brand-800 tabular-nums">404</p>
    <h1 class="mt-2 text-xl font-extrabold text-ink">Halaman tidak ditemukan</h1>
    <p class="mt-1 max-w-sm text-sm text-ink-500">Alamat yang Anda tuju tidak tersedia atau sudah dipindahkan.</p>
    <RouterLink :to="authStore.isLoggedIn ? authStore.halamanUtama : '/login'" class="btn btn-primary mt-6">
      <IkonSvg nama="home" :ukuran="17" /> Kembali ke beranda
    </RouterLink>
  </div>
</template>

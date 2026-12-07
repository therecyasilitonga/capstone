<script setup>
import { computed, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/store/authStore'
import { useLaporanStore } from '@/store/laporanStore'
import { useUiStore } from '@/store/uiStore'
import { ROLE_META } from '@/utils/konstanta'
import { inisial } from '@/utils/berkas'
import IkonSvg from './IkonSvg.vue'

const authStore = useAuthStore()
const laporanStore = useLaporanStore()
const uiStore = useUiStore()
const route = useRoute()
const router = useRouter()

const menuPelapor = [
  { label: 'Beranda', to: '/pelapor', ikon: 'home', tepat: true },
  { label: 'Buat laporan', to: '/pelapor/buat-laporan', ikon: 'plus' },
  { label: 'Riwayat laporan', to: '/pelapor/riwayat', ikon: 'clock' },
  { label: 'Profil saya', to: '/pelapor/profil', ikon: 'user' },
]

const menuAdmin = computed(() => [
  { label: 'Dashboard', to: '/admin', ikon: 'grid', tepat: true },
  { label: 'Verifikasi laporan', to: '/admin/verifikasi', ikon: 'clipboard-check', lencana: laporanStore.antrean.menunggu },
  { label: 'Penugasan', to: '/admin/penugasan', ikon: 'send', lencana: laporanStore.antrean.valid },
  { label: 'Semua laporan', to: '/admin/laporan', ikon: 'list' },
  { label: 'Peta sebaran', to: '/admin/peta', ikon: 'map' },
  { label: 'Kelola pengguna', to: '/admin/pengguna', ikon: 'users' },
  { label: 'Profil saya', to: '/admin/profil', ikon: 'user' },
])

const menuPetugas = [
  { label: 'Daftar tugas', to: '/petugas', ikon: 'tool' },
  { label: 'Profil saya', to: '/petugas/profil', ikon: 'user' },
]

const menu = computed(() => {
  if (authStore.role === 'admin') return menuAdmin.value
  if (authStore.role === 'petugas') return menuPetugas
  return menuPelapor
})

function aktif(item) {
  if (item.tepat) return route.path === item.to
  return route.path === item.to || route.path.startsWith(`${item.to}/`)
}

function keluar() {
  authStore.logout()
  uiStore.tutupSidebar()
  router.push({ name: 'login' })
}

// Sidebar versi mobile menutup sendiri setelah berpindah halaman
watch(
  () => route.fullPath,
  () => uiStore.tutupSidebar()
)
</script>

<template>
  <div
    v-if="uiStore.sidebarTerbuka"
    class="fixed inset-0 z-40 bg-brand-950/55 lg:hidden"
    aria-hidden="true"
    @click="uiStore.tutupSidebar()"
  />

  <aside
    class="fixed inset-y-0 left-0 z-50 flex w-72 flex-col bg-brand-900 text-brand-100 transition-transform duration-200 lg:translate-x-0"
    :class="uiStore.sidebarTerbuka ? 'translate-x-0' : '-translate-x-full'"
    aria-label="Navigasi utama"
  >
    <div class="flex items-center gap-3 px-5 pb-5 pt-6">
      <div class="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white">
        <img src="/logo.png" alt="Logo Dishub" class="h-9 w-auto" />
      </div>
      <div class="min-w-0">
        <p class="truncate text-base font-extrabold leading-tight text-white">Dishub Pekanbaru</p>
        <p class="truncate text-xs text-brand-300">Pelaporan Kerusakan Jalan</p>
      </div>
    </div>

    <nav class="flex-1 overflow-y-auto px-3 py-2">
      <ul class="space-y-1">
        <li v-for="item in menu" :key="item.to">
          <RouterLink
            :to="item.to"
            class="group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition-colors"
            :class="aktif(item) ? 'bg-white/10 text-white' : 'text-brand-200 hover:bg-white/5 hover:text-white'"
          >
            <span
              v-if="aktif(item)"
              class="absolute -left-3 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-gold-500"
            />
            <IkonSvg :nama="item.ikon" :ukuran="19" />
            <span class="flex-1 truncate">{{ item.label }}</span>
            <span
              v-if="item.lencana"
              class="min-w-[1.4rem] rounded-full bg-gold-500 px-1.5 py-0.5 text-center text-[11px] font-bold leading-none text-brand-950 tabular-nums"
            >
              {{ item.lencana }}
            </span>
          </RouterLink>
        </li>
      </ul>
    </nav>

    <div class="border-t border-white/10 p-4">
      <div class="flex items-center gap-3 rounded-xl bg-white/5 p-3">
        <RouterLink
          :to="'/' + authStore.role + '/profil'"
          class="flex min-w-0 flex-1 items-center gap-3 transition-opacity hover:opacity-85"
          title="Buka profil saya"
        >
          <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-500 text-sm font-extrabold text-brand-950">
            {{ inisial(authStore.user?.nama) }}
          </div>
          <div class="min-w-0 flex-1">
            <p class="truncate text-sm font-semibold text-white">{{ authStore.user?.nama }}</p>
            <p class="truncate text-xs text-brand-300 flex items-center gap-1">
              {{ ROLE_META[authStore.role]?.label }}
              <IkonSvg nama="edit" :ukuran="12" class="opacity-70" />
            </p>
          </div>
        </RouterLink>
        <button
          class="rounded-lg p-2 text-brand-300 transition-colors hover:bg-white/10 hover:text-white"
          title="Keluar"
          aria-label="Keluar dari akun"
          @click="keluar"
        >
          <IkonSvg nama="log-out" :ukuran="18" />
        </button>
      </div>
    </div>
  </aside>
</template>

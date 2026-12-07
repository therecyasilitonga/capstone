<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuthStore } from '@/store/authStore'
import { useUiStore } from '@/store/uiStore'
import { useNotifikasiStore } from '@/store/notifikasiStore'
import { formatHariLengkap, formatRelatif } from '@/utils/formatTanggal'
import { ROLE_META } from '@/utils/konstanta'
import IkonSvg from './IkonSvg.vue'
import ModalEmailPreview from './ModalEmailPreview.vue'

const route = useRoute()
const router = useRouter()
const authStore = useAuthStore()
const uiStore = useUiStore()
const notifikasiStore = useNotifikasiStore()

const dropdownTerbuka = ref(false)
const wadahNotifikasi = ref(null)
const emailPratinjau = ref(null)

function bukaPratinjauEmail(notif) {
  notifikasiStore.tandaiDibaca(notif.id)
  dropdownTerbuka.value = false
  emailPratinjau.value = notif
}

const tampilkanTombolLapor = computed(
  () => authStore.role === 'pelapor' && route.name !== 'buat-laporan'
)

function toggleDropdown() {
  dropdownTerbuka.value = !dropdownTerbuka.value
  if (dropdownTerbuka.value) {
    notifikasiStore.muatNotifikasi({ senyap: true })
  }
}

function tutupSaatKlikLuar(event) {
  if (wadahNotifikasi.value && !wadahNotifikasi.value.contains(event.target)) {
    dropdownTerbuka.value = false
  }
}

async function bukaNotifikasi(notif) {
  await notifikasiStore.tandaiDibaca(notif.id)
  dropdownTerbuka.value = false

  if (!notif.id_laporan) return
  if (authStore.role === 'pelapor') {
    router.push({ name: 'riwayat-laporan', query: { buka: notif.id_laporan } })
  } else if (authStore.role === 'petugas') {
    router.push({ name: 'detail-tugas', params: { id: notif.id_laporan } })
  } else if (authStore.role === 'admin') {
    if (notif.status_laporan === 'menunggu_verifikasi') {
      router.push({ path: '/admin/verifikasi' })
    } else if (notif.status_laporan === 'menunggu_verifikasi_akhir') {
      router.push({ path: '/admin/verifikasi', query: { tab: 'perbaikan' } })
    } else {
      router.push({ path: '/admin/laporan', query: { buka: notif.id_laporan } })
    }
  }
}

onMounted(() => {
  document.addEventListener('click', tutupSaatKlikLuar)
})

onUnmounted(() => {
  document.removeEventListener('click', tutupSaatKlikLuar)
})
</script>

<template>
  <header class="sticky top-0 z-30 border-b border-line bg-white/85 backdrop-blur">
    <div class="flex h-16 items-center gap-3 px-4 sm:px-6 lg:px-8">
      <button
        class="-ml-1 rounded-lg p-2 text-ink-600 hover:bg-brand-50 lg:hidden"
        aria-label="Buka menu"
        @click="uiStore.bukaSidebar()"
      >
        <IkonSvg nama="menu" :ukuran="22" />
      </button>

      <div class="min-w-0 flex-1">
        <h1 class="truncate text-lg font-extrabold leading-tight text-ink">{{ route.meta.judul }}</h1>
        <p class="hidden truncate text-xs text-ink-500 sm:block">{{ route.meta.deskripsi }}</p>
      </div>

      <p class="hidden text-sm text-ink-500 xl:block">{{ formatHariLengkap() }}</p>

      <RouterLink v-if="tampilkanTombolLapor" to="/pelapor/buat-laporan" class="btn btn-gold btn-sm sm:h-9 sm:px-4 sm:text-sm">
        <IkonSvg nama="plus" :ukuran="16" />
        <span class="hidden sm:inline">Buat laporan</span>
        <span class="sm:hidden">Lapor</span>
      </RouterLink>

      <!-- Lonceng Notifikasi Proses Perbaikan & Verifikasi -->
      <div ref="wadahNotifikasi" class="relative">
        <button
          type="button"
          class="relative flex h-9 w-9 items-center justify-center rounded-xl border border-line bg-white text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-700"
          aria-label="Notifikasi"
          @click.stop="toggleDropdown"
        >
          <IkonSvg nama="bell" :ukuran="18" />
          <span
            v-if="notifikasiStore.belumDibaca > 0"
            class="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-extrabold text-white ring-2 ring-white tabular-nums"
          >
            {{ notifikasiStore.belumDibaca > 9 ? '9+' : notifikasiStore.belumDibaca }}
          </span>
        </button>

        <div
          v-if="dropdownTerbuka"
          class="absolute right-0 mt-2 w-80 sm:w-96 origin-top-right overflow-hidden rounded-2xl border border-line bg-white shadow-xl ring-1 ring-black/5 z-50"
        >
          <div class="flex items-center justify-between border-b border-line bg-canvas/80 px-4 py-3">
            <div>
              <h3 class="text-sm font-extrabold text-ink">Notifikasi</h3>
              <p class="text-[11px] text-ink-500">Pembaruan verifikasi & progres perbaikan</p>
            </div>
            <button
              v-if="notifikasiStore.belumDibaca > 0"
              type="button"
              class="text-xs font-bold text-brand-700 hover:underline"
              @click="notifikasiStore.tandaiSemuaDibaca()"
            >
              Tandai dibaca semua
            </button>
          </div>

          <div class="max-h-96 overflow-y-auto divide-y divide-line">
            <div v-if="!notifikasiStore.daftar.length" class="px-4 py-8 text-center text-xs text-ink-500">
              <IkonSvg nama="bell" :ukuran="24" class="mx-auto mb-2 text-ink-300" />
              Belum ada notifikasi saat ini.
            </div>

            <button
              v-for="item in notifikasiStore.daftar"
              :key="item.id"
              type="button"
              class="w-full text-left px-4 py-3 transition-colors hover:bg-brand-50/50 flex gap-3 items-start"
              :class="!item.sudah_dibaca ? 'bg-brand-50/35' : ''"
              @click="bukaNotifikasi(item)"
            >
              <span
                class="mt-1.5 h-2 w-2 shrink-0 rounded-full"
                :class="item.sudah_dibaca ? 'bg-slate-200' : 'bg-brand-600'"
              />
              <div class="min-w-0 flex-1 space-y-1">
                <p class="text-xs font-bold text-ink leading-snug">{{ item.judul }}</p>
                <p class="text-xs text-ink-600 line-clamp-2 whitespace-pre-line leading-relaxed">{{ item.pesan }}</p>
                <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5 text-[10px]">
                  <span class="text-ink-400">{{ formatRelatif(item.created_at) }}</span>
                  <div class="flex items-center gap-1.5">
                    <span
                      class="inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold"
                      :class="
                        item.mode_kirim === 'simulasi'
                          ? 'bg-sky-50 text-sky-700'
                          : item.email_terkirim
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-500'
                      "
                      :title="item.info_email || ''"
                    >
                      <IkonSvg nama="mail" :ukuran="10" />
                      {{
                        item.mode_kirim === 'simulasi'
                          ? 'Simulasi Email'
                          : item.email_terkirim
                          ? 'Email terkirim'
                          : 'Notifikasi aplikasi'
                      }}
                    </span>
                    <button
                      v-if="item.html_email"
                      type="button"
                      class="rounded-full bg-brand-50 px-2 py-0.5 font-bold text-brand-700 hover:bg-brand-100"
                      @click.stop="bukaPratinjauEmail(item)"
                    >
                      Lihat Email
                    </button>
                  </div>
                </div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <span
        class="hidden rounded-full px-3 py-1 text-xs font-bold sm:inline-block"
        :class="ROLE_META[authStore.role]?.badge"
      >
        {{ ROLE_META[authStore.role]?.singkat }}
      </span>
    </div>
  </header>

  <ModalEmailPreview
    :tampil="!!emailPratinjau"
    :email="emailPratinjau"
    @tutup="emailPratinjau = null"
  />
</template>

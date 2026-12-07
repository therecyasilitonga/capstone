<script setup>
import { computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/store/authStore'
import { useLaporanStore } from '@/store/laporanStore'
import { STATUS_AKTIF } from '@/utils/konstanta'
import StatCard from '@/components/common/StatCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import CardLaporan from '@/components/laporan/CardLaporan.vue'

const authStore = useAuthStore()
const laporanStore = useLaporanStore()
const router = useRouter()

onMounted(() => laporanStore.ambilSemuaLaporan())

const daftar = computed(() => laporanStore.daftarLaporan)
const jumlahDiproses = computed(() => daftar.value.filter((item) => STATUS_AKTIF.includes(item.status)).length)
const jumlahSelesai = computed(() => daftar.value.filter((item) => ['selesai', 'diarsipkan'].includes(item.status) && item.id_petugas).length)
const jumlahDitolak = computed(() => daftar.value.filter((item) => item.status === 'ditolak').length)
const belumDinilai = computed(() => daftar.value.filter((item) => item.status === 'selesai' && !item.rating).length)
const terbaru = computed(() => daftar.value.slice(0, 4))

const namaDepan = computed(() => (authStore.user?.nama || '').split(' ')[0])

const tahapan = [
  { judul: 'Laporan dikirim', teks: 'Admin menerima laporan beserta foto dan lokasinya.' },
  { judul: 'Verifikasi', teks: 'Admin memeriksa kebenaran laporan dan memastikan tidak ganda.' },
  { judul: 'Penugasan', teks: 'Laporan valid diteruskan ke petugas lapangan terdekat.' },
  { judul: 'Perbaikan', teks: 'Petugas memperbaiki dan mengunggah bukti pengerjaan.' },
  { judul: 'Selesai', teks: 'Anda dapat memberi penilaian atas hasil perbaikan.' },
]

function buka(laporan) {
  router.push({ name: 'riwayat-laporan', query: { buka: laporan.id } })
}
</script>

<template>
  <div class="space-y-6">
    <section class="card flex flex-col gap-5 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-7">
      <div>
        <h2 class="text-2xl font-extrabold text-ink">Halo, {{ namaDepan }}</h2>
        <p class="mt-1 max-w-xl text-sm text-ink-500">
          Lihat jalan rusak di sekitar Anda? Laporkan sekarang, lalu pantau perkembangannya di sini sampai perbaikan selesai.
        </p>
      </div>
      <RouterLink to="/pelapor/buat-laporan" class="btn btn-gold btn-lg shrink-0">
        <IkonSvg nama="plus" :ukuran="19" /> Buat laporan baru
      </RouterLink>
    </section>

    <RouterLink
      v-if="belumDinilai > 0"
      :to="{ name: 'riwayat-laporan', query: { filter: 'selesai' } }"
      class="flex items-center gap-3 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-sm font-semibold text-gold-800 transition-colors hover:bg-gold-100"
    >
      <IkonSvg nama="star" :ukuran="18" />
      <span class="flex-1">{{ belumDinilai }} laporan Anda sudah selesai diperbaiki. Beri penilaian untuk membantu kami meningkatkan layanan.</span>
      <IkonSvg nama="chevron-right" :ukuran="18" />
    </RouterLink>

    <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <StatCard label="Total laporan" :nilai="daftar.length" ikon="file-text" nada="brand" :memuat="laporanStore.isLoading && !daftar.length" />
      <StatCard label="Sedang diproses" :nilai="jumlahDiproses" ikon="clock" nada="orange" :memuat="laporanStore.isLoading && !daftar.length" />
      <StatCard label="Selesai diperbaiki" :nilai="jumlahSelesai" ikon="check-circle" nada="emerald" :memuat="laporanStore.isLoading && !daftar.length" />
      <StatCard label="Ditolak" :nilai="jumlahDitolak" ikon="x-circle" nada="rose" :memuat="laporanStore.isLoading && !daftar.length" />
    </section>

    <div class="grid gap-6 xl:grid-cols-5">
      <section class="xl:col-span-3">
        <div class="mb-3 flex items-center justify-between">
          <h3 class="text-base font-extrabold text-ink">Laporan terbaru</h3>
          <RouterLink v-if="daftar.length" to="/pelapor/riwayat" class="text-sm font-semibold text-brand-700 hover:underline">Lihat semua</RouterLink>
        </div>

        <div v-if="laporanStore.isLoading && !daftar.length" class="space-y-3">
          <div v-for="n in 3" :key="n" class="skeleton h-28" />
        </div>
        <div v-else-if="laporanStore.errorMessage" class="card">
          <EmptyState ikon="alert-triangle" nada="rose" judul="Data belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
            <button class="btn btn-outline" @click="laporanStore.ambilSemuaLaporan()">Coba lagi</button>
          </EmptyState>
        </div>
        <div v-else-if="terbaru.length" class="space-y-3">
          <CardLaporan v-for="item in terbaru" :key="item.id" :laporan="item" :tampil-prioritas="false" @klik="buka" />
        </div>
        <div v-else class="card">
          <EmptyState ikon="map-pin" judul="Belum ada laporan" deskripsi="Laporan pertama Anda akan muncul di sini beserta perkembangan statusnya.">
            <RouterLink to="/pelapor/buat-laporan" class="btn btn-primary">Buat laporan pertama</RouterLink>
          </EmptyState>
        </div>
      </section>

      <section class="xl:col-span-2">
        <h3 class="mb-3 text-base font-extrabold text-ink">Bagaimana laporan ditangani</h3>
        <ol class="card divide-y divide-line">
          <li v-for="(item, indeks) in tahapan" :key="item.judul" class="flex gap-3.5 p-4">
            <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-800 tabular-nums">
              {{ indeks + 1 }}
            </span>
            <div>
              <p class="text-sm font-bold text-ink">{{ item.judul }}</p>
              <p class="text-sm text-ink-500">{{ item.teks }}</p>
            </div>
          </li>
        </ol>
      </section>
    </div>
  </div>
</template>

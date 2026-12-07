<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useLaporanStore } from '@/store/laporanStore'
import { PRIORITAS_META } from '@/utils/konstanta'
import StatCard from '@/components/common/StatCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import CardLaporan from '@/components/laporan/CardLaporan.vue'

const laporanStore = useLaporanStore()
const router = useRouter()

const filter = ref('aktif')
const FILTER = [
  { kunci: 'aktif', label: 'Perlu dikerjakan' },
  { kunci: 'selesai', label: 'Selesai' },
  { kunci: 'semua', label: 'Semua' },
]

onMounted(() => laporanStore.ambilSemuaLaporan())

const daftar = computed(() => laporanStore.daftarLaporan)
const baru = computed(() => daftar.value.filter((item) => item.status === 'ditugaskan').length)
const berjalan = computed(() => daftar.value.filter((item) => ['dalam_perbaikan', 'menunggu_verifikasi_akhir'].includes(item.status)).length)
const menungguVerifikasi = computed(() => daftar.value.filter((item) => item.status === 'menunggu_verifikasi_akhir').length)
const selesai = computed(() => daftar.value.filter((item) => ['selesai', 'diarsipkan'].includes(item.status)).length)

const tampil = computed(() => {
  const sumber = daftar.value.filter((item) => {
    if (filter.value === 'aktif') return ['ditugaskan', 'dalam_perbaikan', 'menunggu_verifikasi_akhir'].includes(item.status)
    if (filter.value === 'selesai') return ['selesai', 'diarsipkan'].includes(item.status)
    return true
  })
  // tugas paling mendesak lebih dulu: prioritas tinggi, lalu yang paling lama menunggu
  return [...sumber].sort(
    (a, b) =>
      (PRIORITAS_META[b.prioritas]?.bobot || 0) - (PRIORITAS_META[a.prioritas]?.bobot || 0) ||
      new Date(a.created_at) - new Date(b.created_at)
  )
})

function buka(laporan) {
  router.push({ name: 'detail-tugas', params: { id: laporan.id } })
}
</script>

<template>
  <div class="space-y-6">
    <section class="grid gap-4 sm:grid-cols-3">
      <StatCard label="Tugas baru" :nilai="baru" ikon="send" nada="violet" hint="Belum dimulai" :memuat="laporanStore.isLoading && !daftar.length" />
      <StatCard label="Sedang dikerjakan" :nilai="berjalan" ikon="tool" nada="orange" hint="Menunggu bukti perbaikan" :memuat="laporanStore.isLoading && !daftar.length" />
      <StatCard label="Selesai" :nilai="selesai" ikon="check-circle" nada="emerald" hint="Total yang telah Anda tuntaskan" :memuat="laporanStore.isLoading && !daftar.length" />
    </section>

    <div class="flex flex-wrap gap-2" role="tablist">
      <button
        v-for="item in FILTER"
        :key="item.kunci"
        role="tab"
        :aria-selected="filter === item.kunci"
        class="btn btn-sm"
        :class="filter === item.kunci ? 'btn-primary' : 'btn-outline'"
        @click="filter = item.kunci"
      >
        {{ item.label }}
      </button>
    </div>

    <div v-if="laporanStore.isLoading && !daftar.length" class="space-y-3">
      <div v-for="n in 3" :key="n" class="skeleton h-28" />
    </div>

    <div v-else-if="laporanStore.errorMessage" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Tugas belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
        <button class="btn btn-outline" @click="laporanStore.ambilSemuaLaporan()">Coba lagi</button>
      </EmptyState>
    </div>

    <div v-else-if="tampil.length" class="grid gap-3 lg:grid-cols-2">
      <CardLaporan v-for="item in tampil" :key="item.id" :laporan="item" @klik="buka" />
    </div>

    <div v-else class="card">
      <EmptyState
        ikon="check-circle"
        :judul="filter === 'aktif' ? 'Tidak ada tugas yang menunggu' : 'Belum ada data'"
        :deskripsi="filter === 'aktif' ? 'Tugas baru dari admin akan muncul di sini.' : 'Tugas yang masuk pada kategori ini akan tampil di sini.'"
      />
    </div>
  </div>
</template>

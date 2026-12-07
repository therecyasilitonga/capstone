<script setup>
import { ref, computed, onMounted } from 'vue'
import { useLaporanStore } from '@/store/laporanStore'
import { STATUS_META, URUTAN_STATUS, STATUS_AKTIF } from '@/utils/konstanta'
import { formatRelatif } from '@/utils/formatTanggal'
import { urutkanPrioritas } from '@/utils/urutan'
import EmptyState from '@/components/common/EmptyState.vue'
import DrawerComponent from '@/components/common/DrawerComponent.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import PetaLaporan from '@/components/laporan/PetaLaporan.vue'
import DetailLaporan from '@/components/laporan/DetailLaporan.vue'
import PrioritasBadge from '@/components/laporan/PrioritasBadge.vue'

const laporanStore = useLaporanStore()

const statusDipilih = ref([...STATUS_AKTIF])
const fokus = ref(null)
const drawerTerbuka = ref(false)

onMounted(() => laporanStore.ambilSemuaLaporan())

const tampil = computed(() => laporanStore.daftarLaporan.filter((item) => statusDipilih.value.includes(item.status)))
const terurut = computed(() => urutkanPrioritas(tampil.value))

function hitung(status) {
  return laporanStore.daftarLaporan.filter((item) => item.status === status).length
}

function alihStatus(status) {
  statusDipilih.value = statusDipilih.value.includes(status)
    ? statusDipilih.value.filter((item) => item !== status)
    : [...statusDipilih.value, status]
}

function fokuskan(laporan) {
  fokus.value = { id: laporan.id, lat: Number(laporan.lokasi_lat), lng: Number(laporan.lokasi_lng), n: Date.now() }
}

async function bukaDetail(laporan) {
  fokuskan(laporan)
  drawerTerbuka.value = true
  await laporanStore.ambilDetailLaporan(laporan.id)
}
</script>

<template>
  <div class="space-y-4">
    <div class="flex flex-wrap items-center gap-2" role="group" aria-label="Filter status pada peta">
      <button
        v-for="kunci in URUTAN_STATUS"
        :key="kunci"
        class="btn btn-sm"
        :class="statusDipilih.includes(kunci) ? 'btn-primary' : 'btn-outline'"
        :aria-pressed="statusDipilih.includes(kunci)"
        @click="alihStatus(kunci)"
      >
        <span class="h-2 w-2 rounded-full" :style="{ background: STATUS_META[kunci].warna }" />
        {{ STATUS_META[kunci].label }}
        <span class="tabular-nums opacity-70">{{ hitung(kunci) }}</span>
      </button>
    </div>

    <div v-if="laporanStore.errorMessage" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Peta belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
        <button class="btn btn-outline" @click="laporanStore.ambilSemuaLaporan()">Coba lagi</button>
      </EmptyState>
    </div>

    <div v-else class="grid gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div class="card p-2">
        <PetaLaporan
          tinggi="h-[26rem] lg:h-[calc(100vh-14rem)] lg:min-h-[30rem]"
          :daftar-titik="tampil"
          :fokus="fokus"
          sesuaikan-batas
          legenda
          @klik-titik="bukaDetail"
        />
      </div>

      <aside class="card flex max-h-[26rem] flex-col overflow-hidden lg:max-h-[calc(100vh-12rem)]">
        <header class="border-b border-line px-4 py-3">
          <h2 class="text-sm font-extrabold text-ink">
            {{ tampil.length }} titik ditampilkan
          </h2>
          <p class="text-xs text-ink-500">Prioritas tinggi dan yang paling lama menunggu di atas</p>
        </header>
        <ul v-if="terurut.length" class="flex-1 divide-y divide-line overflow-y-auto">
          <li v-for="item in terurut" :key="item.id">
            <button
              class="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-brand-50/60"
              :class="fokus?.id === item.id ? 'bg-brand-50' : ''"
              @click="fokuskan(item)"
              @dblclick="bukaDetail(item)"
            >
              <span class="mt-1 h-3 w-3 shrink-0 rounded-full" :style="{ background: STATUS_META[item.status]?.warna }" />
              <span class="min-w-0 flex-1">
                <span class="flex items-center gap-2">
                  <span class="truncate text-sm font-bold text-ink">{{ item.jenis_kerusakan }}</span>
                  <PrioritasBadge v-if="item.prioritas === 'tinggi'" prioritas="tinggi" />
                </span>
                <span class="block truncate text-xs text-ink-500">
                  #{{ item.id }} · {{ item.kecamatan || 'Kecamatan belum diisi' }} · {{ formatRelatif(item.created_at) }}
                </span>
              </span>
              <span
                class="mt-0.5 rounded-lg p-1 text-brand-700 hover:bg-brand-100"
                role="button"
                tabindex="0"
                aria-label="Buka detail"
                @click.stop="bukaDetail(item)"
                @keydown.enter.stop="bukaDetail(item)"
              >
                <IkonSvg nama="eye" :ukuran="16" />
              </span>
            </button>
          </li>
        </ul>
        <EmptyState v-else ikon="map-pin" judul="Tidak ada titik" deskripsi="Aktifkan salah satu status di atas untuk menampilkan laporan." />
      </aside>
    </div>

    <DrawerComponent
      :tampil="drawerTerbuka"
      :judul="laporanStore.laporanTerpilih?.jenis_kerusakan || 'Detail laporan'"
      :subjudul="laporanStore.laporanTerpilih ? `Laporan #${laporanStore.laporanTerpilih.id}` : ''"
      @tutup="drawerTerbuka = false"
    >
      <div v-if="laporanStore.isLoadingDetail" class="space-y-4">
        <div class="skeleton h-48" />
        <div class="skeleton h-24" />
      </div>
      <EmptyState v-else-if="!laporanStore.laporanTerpilih" ikon="alert-triangle" nada="rose" judul="Laporan tidak ditemukan" :deskripsi="laporanStore.errorMessage || ''" />
      <DetailLaporan v-else :laporan="laporanStore.laporanTerpilih" />
      <template v-if="laporanStore.laporanTerpilih && !laporanStore.isLoadingDetail" #footer>
        <div class="flex justify-end">
          <RouterLink :to="{ path: '/admin/laporan', query: { buka: laporanStore.laporanTerpilih.id } }" class="btn btn-outline">
            Kelola di halaman Semua laporan
          </RouterLink>
        </div>
      </template>
    </DrawerComponent>
  </div>
</template>

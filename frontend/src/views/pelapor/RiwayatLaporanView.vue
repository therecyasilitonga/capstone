<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLaporanStore } from '@/store/laporanStore'
import { useToast } from '@/composables/useToast'
import { STATUS_AKTIF } from '@/utils/konstanta'
import { pesanGalat } from '@/utils/berkas'
import EmptyState from '@/components/common/EmptyState.vue'
import DrawerComponent from '@/components/common/DrawerComponent.vue'
import ModalComponent from '@/components/common/ModalComponent.vue'
import StarRating from '@/components/common/StarRating.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import CardLaporan from '@/components/laporan/CardLaporan.vue'
import DetailLaporan from '@/components/laporan/DetailLaporan.vue'
import ModalEditLaporan from '@/components/laporan/ModalEditLaporan.vue'

const laporanStore = useLaporanStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const FILTER = [
  { kunci: 'semua', label: 'Semua' },
  { kunci: 'diproses', label: 'Diproses' },
  { kunci: 'selesai', label: 'Selesai' },
  { kunci: 'ditolak', label: 'Ditolak' },
]

const filter = ref(FILTER.some((f) => f.kunci === route.query.filter) ? route.query.filter : 'semua')
const kataKunci = ref('')
const drawerTerbuka = ref(false)

const modalEditTerbuka = ref(false)
const modalHapusTerbuka = ref(false)
const sedangHapus = ref(false)

const rating = ref(0)
const ulasan = ref('')
const mengirimFeedback = ref(false)

const hasil = computed(() => {
  const kata = kataKunci.value.trim().toLowerCase()
  return laporanStore.daftarLaporan.filter((item) => {
    if (filter.value === 'diproses' && !STATUS_AKTIF.includes(item.status)) return false
    if (filter.value === 'selesai' && !['selesai', 'diarsipkan'].includes(item.status)) return false
    if (filter.value === 'ditolak' && item.status !== 'ditolak') return false
    if (!kata) return true
    return [item.id, item.jenis_kerusakan, item.deskripsi, item.kecamatan].join(' ').toLowerCase().includes(kata)
  })
})

function hitung(kunci) {
  if (kunci === 'semua') return laporanStore.daftarLaporan.length
  return laporanStore.daftarLaporan.filter((item) => {
    if (kunci === 'diproses') return STATUS_AKTIF.includes(item.status)
    if (kunci === 'selesai') return ['selesai', 'diarsipkan'].includes(item.status)
    return item.status === 'ditolak'
  }).length
}

async function bukaDetail(laporan) {
  rating.value = 0
  ulasan.value = ''
  drawerTerbuka.value = true
  await laporanStore.ambilDetailLaporan(laporan.id)
}

function tutupDetail() {
  drawerTerbuka.value = false
  if (route.query.buka) router.replace({ query: { ...route.query, buka: undefined } })
}

function bukaEdit() {
  modalEditTerbuka.value = true
}

function bukaHapus() {
  modalHapusTerbuka.value = true
}

async function eksekusiHapus() {
  if (!laporanStore.laporanTerpilih) return
  sedangHapus.value = true
  try {
    const id = laporanStore.laporanTerpilih.id
    await laporanStore.hapusLaporan(id)
    toast.sukses(`Laporan #${id} berhasil dihapus`)
    modalHapusTerbuka.value = false
    tutupDetail()
  } catch (error) {
    toast.gagal(pesanGalat(error, 'Gagal menghapus laporan'))
  } finally {
    sedangHapus.value = false
  }
}

function saatTersimpan() {
  if (laporanStore.laporanTerpilih) {
    laporanStore.ambilDetailLaporan(laporanStore.laporanTerpilih.id)
  }
}

async function kirimPenilaian() {
  if (!rating.value) {
    toast.gagal('Pilih jumlah bintang terlebih dahulu')
    return
  }
  mengirimFeedback.value = true
  try {
    await laporanStore.kirimFeedback(laporanStore.laporanTerpilih.id, rating.value, ulasan.value)
    toast.sukses('Terima kasih, penilaian Anda sudah tersimpan')
  } catch (error) {
    toast.gagal(pesanGalat(error))
  } finally {
    mengirimFeedback.value = false
  }
}

const bolehMenilai = computed(
  () => ['selesai', 'diarsipkan'].includes(laporanStore.laporanTerpilih?.status) && !laporanStore.laporanTerpilih?.rating
)

const bolehUbahHapus = computed(
  () => ['menunggu_verifikasi', 'ditolak', 'valid'].includes(laporanStore.laporanTerpilih?.status)
)

onMounted(async () => {
  await laporanStore.ambilSemuaLaporan()
  if (route.query.buka) bukaDetail({ id: route.query.buka })
})

watch(
  () => route.query.buka,
  (id) => {
    if (id && !drawerTerbuka.value) bukaDetail({ id })
  }
)
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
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
          <span class="rounded-full px-1.5 text-[11px] tabular-nums" :class="filter === item.kunci ? 'bg-white/20' : 'bg-brand-100 text-brand-800'">
            {{ hitung(item.kunci) }}
          </span>
        </button>
      </div>
      <div class="relative sm:w-72">
        <IkonSvg nama="search" :ukuran="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
        <input v-model="kataKunci" type="search" class="input !pl-9" placeholder="Cari jenis, lokasi, atau nomor" aria-label="Cari laporan" />
      </div>
    </div>

    <div v-if="laporanStore.isLoading && !laporanStore.daftarLaporan.length" class="space-y-3">
      <div v-for="n in 4" :key="n" class="skeleton h-28" />
    </div>

    <div v-else-if="laporanStore.errorMessage" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Data belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
        <button class="btn btn-outline" @click="laporanStore.ambilSemuaLaporan()">Coba lagi</button>
      </EmptyState>
    </div>

    <div v-else-if="hasil.length" class="grid gap-3 lg:grid-cols-2">
      <CardLaporan v-for="item in hasil" :key="item.id" :laporan="item" :tampil-prioritas="false" @klik="bukaDetail" />
    </div>

    <div v-else class="card">
      <EmptyState
        ikon="inbox"
        :judul="laporanStore.daftarLaporan.length ? 'Tidak ada laporan yang cocok' : 'Belum ada laporan'"
        :deskripsi="laporanStore.daftarLaporan.length ? 'Coba ganti filter atau kata kunci pencarian.' : 'Laporan yang Anda kirim akan tercatat di sini.'"
      >
        <RouterLink v-if="!laporanStore.daftarLaporan.length" to="/pelapor/buat-laporan" class="btn btn-primary">Buat laporan</RouterLink>
      </EmptyState>
    </div>

    <DrawerComponent
      :tampil="drawerTerbuka"
      :judul="laporanStore.laporanTerpilih?.jenis_kerusakan || 'Detail laporan'"
      :subjudul="laporanStore.laporanTerpilih ? `Laporan #${laporanStore.laporanTerpilih.id}` : ''"
      @tutup="tutupDetail"
    >
      <div v-if="laporanStore.isLoadingDetail" class="space-y-4">
        <div class="skeleton h-48" />
        <div class="skeleton h-24" />
        <div class="skeleton h-40" />
      </div>
      <EmptyState v-else-if="!laporanStore.laporanTerpilih" ikon="alert-triangle" nada="rose" judul="Laporan tidak ditemukan" :deskripsi="laporanStore.errorMessage || ''" />
      <DetailLaporan v-else :laporan="laporanStore.laporanTerpilih" :tampil-pelapor="false">
        <!-- Aksi Edit & Hapus untuk Laporan yang Belum Diproses Lanjut -->
        <section v-if="bolehUbahHapus" class="flex flex-wrap gap-2.5 rounded-xl border border-line bg-canvas p-3">
          <button
            type="button"
            class="btn btn-outline btn-sm flex-1"
            @click="bukaEdit"
          >
            <IkonSvg nama="edit" :ukuran="15" /> Edit Laporan
          </button>
          <button
            type="button"
            class="btn btn-danger-outline btn-sm flex-1"
            @click="bukaHapus"
          >
            <IkonSvg nama="trash" :ukuran="15" /> Hapus Laporan
          </button>
        </section>

        <section v-if="bolehMenilai" class="rounded-xl border border-brand-200 bg-brand-50/60 p-4">
          <p class="text-sm font-extrabold text-ink">Bagaimana hasil perbaikannya?</p>
          <p class="mb-3 text-xs text-ink-500">Penilaian Anda membantu Dishub meningkatkan layanan.</p>
          <StarRating v-model="rating" :ukuran="28" />
          <textarea v-model="ulasan" rows="2" maxlength="500" class="input mt-3" placeholder="Tulis komentar singkat (opsional)" aria-label="Komentar" />
          <button class="btn btn-primary mt-3" :disabled="mengirimFeedback" @click="kirimPenilaian">
            <IkonSvg nama="send" :ukuran="16" /> {{ mengirimFeedback ? 'Mengirim…' : 'Kirim penilaian' }}
          </button>
        </section>
      </DetailLaporan>
    </DrawerComponent>

    <!-- Modal Edit Laporan -->
    <ModalEditLaporan
      :tampil="modalEditTerbuka"
      :laporan="laporanStore.laporanTerpilih"
      @tutup="modalEditTerbuka = false"
      @tersimpan="saatTersimpan"
    />

    <!-- Modal Konfirmasi Hapus Laporan -->
    <ModalComponent
      :tampil="modalHapusTerbuka"
      judul="Hapus Laporan Kerusakan"
      ukuran="sm"
      @tutup="modalHapusTerbuka = false"
    >
      <div class="space-y-3">
        <p class="text-sm text-ink-600">
          Apakah Anda yakin ingin menghapus laporan <strong>#{{ laporanStore.laporanTerpilih?.id }}</strong> ({{ laporanStore.laporanTerpilih?.jenis_kerusakan }})?
        </p>
        <p class="text-xs text-rose-600 bg-rose-50 p-2.5 rounded-lg border border-rose-200">
          Tindakan ini bersifat permanen dan data laporan akan dihapus dari sistem.
        </p>
      </div>

      <template #footer>
        <button type="button" class="btn btn-outline btn-sm" :disabled="sedangHapus" @click="modalHapusTerbuka = false">
          Batal
        </button>
        <button type="button" class="btn btn-danger btn-sm" :disabled="sedangHapus" @click="eksekusiHapus">
          <IkonSvg v-if="!sedangHapus" nama="trash" :ukuran="15" />
          <span v-if="sedangHapus" class="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent mr-1"></span>
          {{ sedangHapus ? 'Menghapus…' : 'Ya, Hapus' }}
        </button>
      </template>
    </ModalComponent>
  </div>
</template>

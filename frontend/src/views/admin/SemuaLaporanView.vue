<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLaporanStore } from '@/store/laporanStore'
import { useToast } from '@/composables/useToast'
import { STATUS_META, URUTAN_STATUS, PRIORITAS_META, KECAMATAN_PEKANBARU } from '@/utils/konstanta'
import { formatTanggalSingkat } from '@/utils/formatTanggal'
import { pesanGalat } from '@/utils/berkas'
import EmptyState from '@/components/common/EmptyState.vue'
import DrawerComponent from '@/components/common/DrawerComponent.vue'
import ModalComponent from '@/components/common/ModalComponent.vue'
import PaginasiBar from '@/components/common/PaginasiBar.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import PrioritasBadge from '@/components/laporan/PrioritasBadge.vue'
import StatusBadge from '@/components/laporan/StatusBadge.vue'
import DetailLaporan from '@/components/laporan/DetailLaporan.vue'
import ModalEditLaporan from '@/components/laporan/ModalEditLaporan.vue'

const laporanStore = useLaporanStore()
const route = useRoute()
const router = useRouter()
const toast = useToast()

const PER_HALAMAN = 10

const kataKunci = ref('')
const filterStatus = ref(STATUS_META[route.query.status] ? route.query.status : '')
const filterPrioritas = ref(PRIORITAS_META[route.query.prioritas] ? route.query.prioritas : '')
const filterKecamatan = ref('')
const halaman = ref(1)

const drawerTerbuka = ref(false)
const konfirmasiArsip = ref(false)
const modalEditTerbuka = ref(false)
const modalHapusTerbuka = ref(false)
const sedangHapus = ref(false)
const proses = ref(false)

const hasil = computed(() => {
  const kata = kataKunci.value.trim().toLowerCase()
  return laporanStore.daftarLaporan.filter((item) => {
    if (filterStatus.value && item.status !== filterStatus.value) return false
    if (filterPrioritas.value && item.prioritas !== filterPrioritas.value) return false
    if (filterKecamatan.value && item.kecamatan !== filterKecamatan.value) return false
    if (!kata) return true
    return [item.id, item.jenis_kerusakan, item.deskripsi, item.kecamatan, item.pelapor?.nama, item.petugas?.nama]
      .join(' ')
      .toLowerCase()
      .includes(kata)
  })
})

const halamanIni = computed(() => hasil.value.slice((halaman.value - 1) * PER_HALAMAN, halaman.value * PER_HALAMAN))
const adaFilter = computed(() => kataKunci.value || filterStatus.value || filterPrioritas.value || filterKecamatan.value)

watch([kataKunci, filterStatus, filterPrioritas, filterKecamatan], () => (halaman.value = 1))

function setelUlang() {
  kataKunci.value = ''
  filterStatus.value = ''
  filterPrioritas.value = ''
  filterKecamatan.value = ''
}

async function buka(laporan) {
  drawerTerbuka.value = true
  await laporanStore.ambilDetailLaporan(laporan.id)
}

function tutup() {
  drawerTerbuka.value = false
  if (route.query.buka) router.replace({ query: { ...route.query, buka: undefined } })
}

async function ubahStatus(status, pesan) {
  const laporan = laporanStore.laporanTerpilih
  proses.value = true
  try {
    await laporanStore.verifikasiLaporan(laporan.id, status)
    toast.sukses(pesan.replace('{id}', laporan.id))
    konfirmasiArsip.value = false
    laporanStore.muatAntrean()
  } catch (error) {
    toast.gagal(pesanGalat(error))
  } finally {
    proses.value = false
  }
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
    laporanStore.muatAntrean()
    tutup()
  } catch (error) {
    toast.gagal(pesanGalat(error, 'Gagal menghapus laporan'))
  } finally {
    sedangHapus.value = false
  }
}

function saatTersimpan() {
  if (laporanStore.laporanTerpilih) {
    laporanStore.ambilDetailLaporan(laporanStore.laporanTerpilih.id)
    laporanStore.muatAntrean()
  }
}

function unduhCsv() {
  const kolom = ['ID', 'Jenis kerusakan', 'Deskripsi', 'Kecamatan', 'Status', 'Prioritas', 'Pelapor', 'Petugas', 'Latitude', 'Longitude', 'Tanggal lapor', 'Rating']
  const esc = (nilai) => `"${String(nilai ?? '').replace(/"/g, '""')}"`
  const baris = hasil.value.map((item) =>
    [
      item.id,
      item.jenis_kerusakan,
      item.deskripsi,
      item.kecamatan,
      STATUS_META[item.status]?.label,
      PRIORITAS_META[item.prioritas]?.singkat,
      item.pelapor?.nama,
      item.petugas?.nama,
      item.lokasi_lat,
      item.lokasi_lng,
      new Date(item.created_at).toLocaleString('id-ID'),
      item.rating,
    ]
      .map(esc)
      .join(',')
  )
  // BOM di awal agar Excel membaca huruf berakar UTF-8 dengan benar
  const isi = `\uFEFF${[kolom.map(esc).join(','), ...baris].join('\r\n')}`
  const url = URL.createObjectURL(new Blob([isi], { type: 'text/csv;charset=utf-8' }))
  const tautan = document.createElement('a')
  tautan.href = url
  tautan.download = `laporan-kerusakan-jalan-${new Date().toISOString().slice(0, 10)}.csv`
  tautan.click()
  URL.revokeObjectURL(url)
  toast.sukses(`${hasil.value.length} laporan diekspor ke CSV`)
}

onMounted(async () => {
  await laporanStore.ambilSemuaLaporan()
  if (route.query.buka) buka({ id: route.query.buka })
})
</script>

<template>
  <div class="space-y-5">
    <div class="card p-4">
      <div class="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1.4fr_1fr_1fr_1fr_auto]">
        <div class="relative">
          <IkonSvg nama="search" :ukuran="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input v-model="kataKunci" type="search" class="input !pl-9" placeholder="Cari nomor, jenis, pelapor, petugas" aria-label="Cari laporan" />
        </div>
        <select v-model="filterStatus" class="input" aria-label="Filter status">
          <option value="">Semua status</option>
          <option v-for="kunci in URUTAN_STATUS" :key="kunci" :value="kunci">{{ STATUS_META[kunci].label }}</option>
        </select>
        <select v-model="filterPrioritas" class="input" aria-label="Filter prioritas">
          <option value="">Semua prioritas</option>
          <option v-for="(meta, kunci) in PRIORITAS_META" :key="kunci" :value="kunci">{{ meta.label }}</option>
        </select>
        <select v-model="filterKecamatan" class="input" aria-label="Filter kecamatan">
          <option value="">Semua kecamatan</option>
          <option v-for="nama in KECAMATAN_PEKANBARU" :key="nama" :value="nama">{{ nama }}</option>
        </select>
        <button class="btn btn-outline" :disabled="!hasil.length" @click="unduhCsv">
          <IkonSvg nama="download" :ukuran="16" /> Ekspor CSV
        </button>
      </div>
      <button v-if="adaFilter" class="mt-3 text-sm font-semibold text-brand-700 hover:underline" @click="setelUlang">Hapus semua filter</button>
    </div>

    <div v-if="laporanStore.isLoading && !laporanStore.daftarLaporan.length" class="card space-y-3 p-5">
      <div v-for="n in 6" :key="n" class="skeleton h-10" />
    </div>

    <div v-else-if="laporanStore.errorMessage" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Data belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
        <button class="btn btn-outline" @click="laporanStore.ambilSemuaLaporan()">Coba lagi</button>
      </EmptyState>
    </div>

    <div v-else-if="hasil.length" class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="tabel">
          <thead>
            <tr>
              <th>No.</th>
              <th>Jenis kerusakan</th>
              <th>Kecamatan</th>
              <th>Pelapor</th>
              <th>Petugas</th>
              <th>Prioritas</th>
              <th>Status</th>
              <th>Tanggal</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in halamanIni" :key="item.id" class="baris-klik" @click="buka(item)">
              <td class="font-semibold text-ink-500 tabular-nums">#{{ item.id }}</td>
              <td class="font-bold text-ink">{{ item.jenis_kerusakan }}</td>
              <td class="text-ink-600">{{ item.kecamatan || '-' }}</td>
              <td class="text-ink-600">{{ item.pelapor?.nama }}</td>
              <td class="text-ink-600">{{ item.petugas?.nama || '-' }}</td>
              <td><PrioritasBadge :prioritas="item.prioritas" /></td>
              <td><StatusBadge :status="item.status" /></td>
              <td class="whitespace-nowrap text-ink-500">{{ formatTanggalSingkat(item.created_at) }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <PaginasiBar v-model:halaman="halaman" :total="hasil.length" :per-halaman="PER_HALAMAN" />
    </div>

    <div v-else class="card">
      <EmptyState
        ikon="search"
        :judul="laporanStore.daftarLaporan.length ? 'Tidak ada laporan yang cocok' : 'Belum ada laporan masuk'"
        :deskripsi="laporanStore.daftarLaporan.length ? 'Ubah atau hapus filter untuk melihat lebih banyak laporan.' : 'Laporan dari masyarakat akan tampil di sini.'"
      >
        <button v-if="adaFilter" class="btn btn-outline" @click="setelUlang">Hapus filter</button>
      </EmptyState>
    </div>

    <DrawerComponent
      :tampil="drawerTerbuka"
      :judul="laporanStore.laporanTerpilih?.jenis_kerusakan || 'Detail laporan'"
      :subjudul="laporanStore.laporanTerpilih ? `Laporan #${laporanStore.laporanTerpilih.id}` : ''"
      @tutup="tutup"
    >
      <div v-if="laporanStore.isLoadingDetail" class="space-y-4">
        <div class="skeleton h-48" />
        <div class="skeleton h-24" />
        <div class="skeleton h-40" />
      </div>
      <EmptyState v-else-if="!laporanStore.laporanTerpilih" ikon="alert-triangle" nada="rose" judul="Laporan tidak ditemukan" :deskripsi="laporanStore.errorMessage || ''" />
      <DetailLaporan v-else :laporan="laporanStore.laporanTerpilih">
        <section class="flex flex-wrap gap-2.5 rounded-xl border border-line bg-canvas p-3">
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
      </DetailLaporan>

      <template v-if="laporanStore.laporanTerpilih && !laporanStore.isLoadingDetail" #footer>
        <div class="flex flex-wrap items-center justify-end gap-2">
          <RouterLink v-if="laporanStore.laporanTerpilih.status === 'menunggu_verifikasi'" to="/admin/verifikasi" class="btn btn-primary">
            <IkonSvg nama="clipboard-check" :ukuran="17" /> Periksa di halaman verifikasi
          </RouterLink>
          <RouterLink
            v-if="laporanStore.laporanTerpilih.status === 'menunggu_verifikasi_akhir'"
            :to="{ path: '/admin/verifikasi', query: { tab: 'perbaikan' } }"
            class="btn btn-primary bg-amber-600 hover:bg-amber-700"
          >
            <IkonSvg nama="check-circle" :ukuran="17" /> Verifikasi Hasil Perbaikan
          </RouterLink>
          <button v-if="laporanStore.laporanTerpilih.status === 'ditolak'" class="btn btn-outline" :disabled="proses" @click="ubahStatus('valid', 'Laporan #{id} dinyatakan valid kembali')">
            Validasi ulang
          </button>
          <button v-if="['selesai', 'ditolak'].includes(laporanStore.laporanTerpilih.status)" class="btn btn-primary" @click="konfirmasiArsip = true">
            <IkonSvg nama="archive" :ukuran="17" /> Arsipkan laporan
          </button>
        </div>
      </template>
    </DrawerComponent>

    <ModalComponent :tampil="konfirmasiArsip" judul="Arsipkan laporan ini?" ukuran="sm" @tutup="konfirmasiArsip = false">
      <p class="text-sm text-ink-600">
        Laporan <strong>#{{ laporanStore.laporanTerpilih?.id }}</strong> akan ditutup dan dipindahkan ke arsip. Riwayat dan penilaian pelapor tetap tersimpan.
      </p>
      <template #footer>
        <button class="btn btn-outline" @click="konfirmasiArsip = false">Batal</button>
        <button class="btn btn-primary" :disabled="proses" @click="ubahStatus('diarsipkan', 'Laporan #{id} berhasil diarsipkan')">
          {{ proses ? 'Memproses…' : 'Ya, arsipkan' }}
        </button>
      </template>
    </ModalComponent>

    <!-- Modal Edit Laporan Admin -->
    <ModalEditLaporan
      :tampil="modalEditTerbuka"
      :laporan="laporanStore.laporanTerpilih"
      @tutup="modalEditTerbuka = false"
      @tersimpan="saatTersimpan"
    />

    <!-- Modal Hapus Laporan Admin -->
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

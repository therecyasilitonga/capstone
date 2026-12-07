<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useLaporanStore } from '@/store/laporanStore'
import { useToast } from '@/composables/useToast'
import { PRIORITAS_META } from '@/utils/konstanta'
import { formatRelatif } from '@/utils/formatTanggal'
import { pesanGalat, urlFile } from '@/utils/berkas'
import { urutkanPrioritas } from '@/utils/urutan'
import EmptyState from '@/components/common/EmptyState.vue'
import DrawerComponent from '@/components/common/DrawerComponent.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import PrioritasBadge from '@/components/laporan/PrioritasBadge.vue'
import StatusBadge from '@/components/laporan/StatusBadge.vue'
import DetailLaporan from '@/components/laporan/DetailLaporan.vue'

const route = useRoute()
const router = useRouter()
const laporanStore = useLaporanStore()
const toast = useToast()

const tabAktif = ref(route.query.tab === 'perbaikan' ? 'perbaikan' : 'masuk')
const kataKunci = ref('')
const filterPrioritas = ref('')
const drawerTerbuka = ref(false)

const catatan = ref('')
const prioritasPilihan = ref('sedang')
const proses = ref('')
const galatCatatan = ref('')

onMounted(() => laporanStore.ambilSemuaLaporan())

// Sinkronkan tab dengan URL query parameter
watch(
  () => route.query.tab,
  (tabBaru) => {
    if (tabBaru === 'perbaikan') tabAktif.value = 'perbaikan'
    else tabAktif.value = 'masuk'
  }
)

function gantiTab(tab) {
  tabAktif.value = tab
  router.replace({ query: { ...route.query, tab: tab === 'perbaikan' ? 'perbaikan' : undefined } })
}

// Saring antrean berdasarkan tab
const antreanMasuk = computed(() => {
  const kata = kataKunci.value.trim().toLowerCase()
  const saring = laporanStore.daftarLaporan.filter((item) => {
    if (item.status !== 'menunggu_verifikasi') return false
    if (filterPrioritas.value && item.prioritas !== filterPrioritas.value) return false
    if (!kata) return true
    return [item.id, item.jenis_kerusakan, item.deskripsi, item.kecamatan, item.pelapor?.nama].join(' ').toLowerCase().includes(kata)
  })
  return urutkanPrioritas(saring)
})

const antreanPerbaikan = computed(() => {
  const kata = kataKunci.value.trim().toLowerCase()
  const saring = laporanStore.daftarLaporan.filter((item) => {
    if (item.status !== 'menunggu_verifikasi_akhir') return false
    if (filterPrioritas.value && item.prioritas !== filterPrioritas.value) return false
    if (!kata) return true
    return [item.id, item.jenis_kerusakan, item.deskripsi, item.kecamatan, item.petugas?.nama, item.pelapor?.nama].join(' ').toLowerCase().includes(kata)
  })
  return urutkanPrioritas(saring)
})

const antrean = computed(() => (tabAktif.value === 'perbaikan' ? antreanPerbaikan.value : antreanMasuk.value))

async function periksa(laporan) {
  catatan.value = ''
  galatCatatan.value = ''
  drawerTerbuka.value = true
  const detail = await laporanStore.ambilDetailLaporan(laporan.id)
  if (detail) prioritasPilihan.value = detail.prioritas
}

function tutup() {
  drawerTerbuka.value = false
}

function isiAlasanDuplikat(duplikat) {
  catatan.value = `Duplikat dengan laporan #${duplikat.id} (berjarak ±${duplikat.jarak_meter} m)`
  galatCatatan.value = ''
}

async function putuskan(status) {
  const laporan = laporanStore.laporanTerpilih
  if (!laporan) return

  // Validasi catatan jika menolak laporan baru atau meminta revisi perbaikan
  if (status === 'ditolak' && catatan.value.trim().length < 5) {
    galatCatatan.value = 'Tulis alasan penolakan (minimal 5 karakter) agar pelapor tahu penyebabnya.'
    return
  }
  if (status === 'dalam_perbaikan' && catatan.value.trim().length < 5) {
    galatCatatan.value = 'Tulis instruksi revisi (minimal 5 karakter) agar petugas tahu bagian yang harus diperbaiki ulang.'
    return
  }

  proses.value = status
  try {
    await laporanStore.verifikasiLaporan(laporan.id, status, {
      catatan: catatan.value,
      ...(status === 'valid' ? { prioritas: prioritasPilihan.value } : {}),
    })

    let pesanSukses = ''
    if (status === 'valid') pesanSukses = `Laporan #${laporan.id} dinyatakan valid dan siap ditugaskan ke petugas`
    else if (status === 'ditolak') pesanSukses = `Laporan #${laporan.id} ditolak, pelapor telah diberi tahu`
    else if (status === 'selesai') pesanSukses = `Perbaikan laporan #${laporan.id} disetujui & selesai! Notifikasi telah dikirim ke pelapor.`
    else if (status === 'dalam_perbaikan') pesanSukses = `Laporan #${laporan.id} dikembalikan ke petugas untuk perbaikan ulang (revisi).`

    toast.sukses(pesanSukses)
    laporanStore.muatAntrean()
    tutup()
  } catch (error) {
    toast.gagal(pesanGalat(error))
  } finally {
    proses.value = ''
  }
}

watch(catatan, () => (galatCatatan.value = ''))
</script>

<template>
  <div class="space-y-5">
    <!-- Tab Navigasi Verifikasi -->
    <div class="flex flex-wrap items-center gap-2 border-b border-line pb-3" role="tablist">
      <button
        role="tab"
        :aria-selected="tabAktif === 'masuk'"
        class="btn btn-sm"
        :class="tabAktif === 'masuk' ? 'btn-primary' : 'btn-outline'"
        @click="gantiTab('masuk')"
      >
        <IkonSvg nama="clipboard-check" :ukuran="16" />
        Laporan Baru Masuk
        <span
          class="ml-1.5 rounded-full px-2 py-0.5 text-xs font-bold"
          :class="tabAktif === 'masuk' ? 'bg-white/20 text-white' : 'bg-brand-100 text-brand-800'"
        >
          {{ antreanMasuk.length }}
        </span>
      </button>

      <button
        role="tab"
        :aria-selected="tabAktif === 'perbaikan'"
        class="btn btn-sm"
        :class="tabAktif === 'perbaikan' ? 'btn-primary bg-amber-600 hover:bg-amber-700 border-amber-600' : 'btn-outline'"
        @click="gantiTab('perbaikan')"
      >
        <IkonSvg nama="check-circle" :ukuran="16" />
        Verifikasi Hasil Perbaikan Petugas
        <span
          class="ml-1.5 rounded-full px-2 py-0.5 text-xs font-bold"
          :class="tabAktif === 'perbaikan' ? 'bg-white/20 text-white' : antreanPerbaikan.length ? 'bg-amber-100 text-amber-800 ring-1 ring-amber-300' : 'bg-slate-100 text-slate-600'"
        >
          {{ antreanPerbaikan.length }}
        </span>
      </button>
    </div>

    <!-- Bar Pencarian & Filter -->
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <p class="text-sm text-ink-500">
        <strong class="text-base font-extrabold text-ink tabular-nums">{{ antrean.length }}</strong>
        {{ tabAktif === 'perbaikan' ? 'hasil perbaikan menunggu verifikasi akhir' : 'laporan baru menunggu pemeriksaan' }}
      </p>
      <div class="flex flex-col gap-2 sm:flex-row">
        <select v-model="filterPrioritas" class="input sm:w-44" aria-label="Filter prioritas">
          <option value="">Semua prioritas</option>
          <option v-for="(meta, kunci) in PRIORITAS_META" :key="kunci" :value="kunci">{{ meta.label }}</option>
        </select>
        <div class="relative sm:w-72">
          <IkonSvg nama="search" :ukuran="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            v-model="kataKunci"
            type="search"
            class="input !pl-9"
            :placeholder="tabAktif === 'perbaikan' ? 'Cari laporan atau petugas...' : 'Cari laporan atau pelapor...'"
            aria-label="Cari laporan"
          />
        </div>
      </div>
    </div>

    <!-- Loading State -->
    <div v-if="laporanStore.isLoading && !laporanStore.daftarLaporan.length" class="space-y-3">
      <div v-for="n in 4" :key="n" class="skeleton h-16" />
    </div>

    <!-- Error State -->
    <div v-else-if="laporanStore.errorMessage" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Antrean belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
        <button class="btn btn-outline" @click="laporanStore.ambilSemuaLaporan()">Coba lagi</button>
      </EmptyState>
    </div>

    <!-- Tabel Daftar Laporan -->
    <div v-else-if="antrean.length" class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="tabel">
          <thead>
            <tr>
              <th>Laporan</th>
              <th>Lokasi</th>
              <th>{{ tabAktif === 'perbaikan' ? 'Petugas Lapangan' : 'Pelapor' }}</th>
              <th>Prioritas</th>
              <th>Status</th>
              <th>{{ tabAktif === 'perbaikan' ? 'Waktu Lapor' : 'Masuk' }}</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in antrean" :key="item.id" class="baris-klik" @click="periksa(item)">
              <td>
                <div class="flex items-center gap-3">
                  <div class="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-brand-50 relative">
                    <img v-if="tabAktif === 'perbaikan' && item.bukti_url" :src="urlFile(item.bukti_url)" alt="" class="h-full w-full object-cover" loading="lazy" />
                    <img v-else-if="item.foto_url" :src="urlFile(item.foto_url)" alt="" class="h-full w-full object-cover" loading="lazy" />
                    <div v-else class="flex h-full items-center justify-center text-brand-300"><IkonSvg nama="image" :ukuran="18" /></div>
                  </div>
                  <div class="min-w-0">
                    <p class="font-bold text-ink">{{ item.jenis_kerusakan }}</p>
                    <p class="text-xs text-ink-500 tabular-nums">#{{ item.id }}</p>
                  </div>
                </div>
              </td>
              <td class="text-ink-600">{{ item.kecamatan || '-' }}</td>
              <td class="text-ink-600 font-medium">
                {{ tabAktif === 'perbaikan' ? (item.petugas?.nama || 'Petugas') : item.pelapor?.nama }}
              </td>
              <td><PrioritasBadge :prioritas="item.prioritas" /></td>
              <td><StatusBadge :status="item.status" /></td>
              <td class="whitespace-nowrap text-ink-500">{{ formatRelatif(item.updated_at || item.created_at) }}</td>
              <td class="text-right">
                <button
                  class="btn btn-sm"
                  :class="tabAktif === 'perbaikan' ? 'btn-primary bg-amber-600 hover:bg-amber-700' : 'btn-primary'"
                  @click.stop="periksa(item)"
                >
                  Periksa
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Empty State -->
    <div v-else class="card">
      <EmptyState
        ikon="check-circle"
        :judul="kataKunci || filterPrioritas ? 'Tidak ada laporan yang cocok' : (tabAktif === 'perbaikan' ? 'Tidak ada perbaikan menunggu verifikasi' : 'Antrean laporan baru kosong')"
        :deskripsi="
          kataKunci || filterPrioritas
            ? 'Ubah kata kunci atau filter prioritas pencarian Anda.'
            : (tabAktif === 'perbaikan'
              ? 'Semua pekerjaan perbaikan dari petugas telah diverifikasi.'
              : 'Semua laporan baru yang masuk dari pelapor sudah diperiksa.')
        "
      />
    </div>

    <!-- Drawer Detail & Verifikasi -->
    <DrawerComponent
      :tampil="drawerTerbuka"
      :judul="laporanStore.laporanTerpilih?.jenis_kerusakan || 'Periksa laporan'"
      :subjudul="laporanStore.laporanTerpilih ? `Laporan #${laporanStore.laporanTerpilih.id} · ${laporanStore.laporanTerpilih.kecamatan || 'Kota Pekanbaru'}` : ''"
      @tutup="tutup"
    >
      <div v-if="laporanStore.isLoadingDetail" class="space-y-4">
        <div class="skeleton h-48" />
        <div class="skeleton h-24" />
        <div class="skeleton h-40" />
      </div>
      <EmptyState v-else-if="!laporanStore.laporanTerpilih" ikon="alert-triangle" nada="rose" judul="Laporan tidak ditemukan" :deskripsi="laporanStore.errorMessage || ''" />

      <DetailLaporan v-else :laporan="laporanStore.laporanTerpilih">
        <!-- Peringatan duplikat (khusus laporan baru) -->
        <section
          v-if="laporanStore.laporanTerpilih.status === 'menunggu_verifikasi' && laporanStore.laporanTerpilih.kemungkinan_duplikat?.length"
          class="rounded-xl border border-gold-300 bg-gold-50 p-4"
        >
          <p class="flex items-center gap-2 text-sm font-extrabold text-gold-800">
            <IkonSvg nama="alert-triangle" :ukuran="17" /> Kemungkinan laporan ganda
          </p>
          <p class="mb-3 mt-1 text-xs text-gold-800">Ada laporan aktif lain dalam radius 100 meter. Periksa apakah membahas kerusakan yang sama.</p>
          <ul class="space-y-2">
            <li v-for="dup in laporanStore.laporanTerpilih.kemungkinan_duplikat" :key="dup.id" class="flex flex-wrap items-center gap-2 rounded-lg bg-white p-3 text-sm">
              <span class="font-bold tabular-nums">#{{ dup.id }}</span>
              <span class="flex-1 text-ink-600">{{ dup.jenis_kerusakan }} · ±{{ dup.jarak_meter }} m</span>
              <StatusBadge :status="dup.status" />
              <button class="btn btn-outline btn-sm" @click="isiAlasanDuplikat(dup)">Pakai sebagai alasan tolak</button>
            </li>
          </ul>
        </section>
      </DetailLaporan>

      <!-- Footer Aksi Verifikasi Admin -->
      <template v-if="laporanStore.laporanTerpilih && !laporanStore.isLoadingDetail" #footer>
        <!-- 1. Form Verifikasi Laporan Baru (Menunggu Verifikasi Awal) -->
        <div v-if="laporanStore.laporanTerpilih.status === 'menunggu_verifikasi'" class="space-y-3">
          <div class="grid gap-3 sm:grid-cols-3">
            <div>
              <label for="prioritas" class="label">Prioritas</label>
              <select id="prioritas" v-model="prioritasPilihan" class="input">
                <option v-for="(meta, kunci) in PRIORITAS_META" :key="kunci" :value="kunci">{{ meta.singkat }}</option>
              </select>
            </div>
            <div class="sm:col-span-2">
              <label for="catatan-admin" class="label">Catatan <span class="font-normal text-ink-500">(wajib bila menolak)</span></label>
              <input id="catatan-admin" v-model="catatan" type="text" class="input" :class="galatCatatan ? 'input-error' : ''" placeholder="Alasan penolakan atau catatan untuk pelapor" />
            </div>
          </div>
          <p v-if="galatCatatan" class="field-error !mt-0">{{ galatCatatan }}</p>
          <div class="flex flex-wrap justify-end gap-2">
            <button class="btn btn-danger-outline" :disabled="!!proses" @click="putuskan('ditolak')">
              <IkonSvg nama="x-circle" :ukuran="17" /> {{ proses === 'ditolak' ? 'Memproses…' : 'Tolak laporan' }}
            </button>
            <button class="btn btn-primary" :disabled="!!proses" @click="putuskan('valid')">
              <IkonSvg nama="check-circle" :ukuran="17" /> {{ proses === 'valid' ? 'Memproses…' : 'Tandai valid' }}
            </button>
          </div>
        </div>

        <!-- 2. Form Verifikasi Hasil Perbaikan Petugas (Menunggu Verifikasi Akhir) -->
        <div v-else-if="laporanStore.laporanTerpilih.status === 'menunggu_verifikasi_akhir'" class="space-y-3">
          <div>
            <label for="catatan-perbaikan" class="label">
              Catatan Verifikasi / Instruksi Revisi
              <span class="font-normal text-ink-500">(wajib jika meminta perbaikan ulang)</span>
            </label>
            <textarea
              id="catatan-perbaikan"
              v-model="catatan"
              rows="2"
              class="input"
              :class="galatCatatan ? 'input-error' : ''"
              placeholder="Misal: Perbaikan rapi / atau instruksi jika perlu perbaikan ulang"
            />
            <p v-if="galatCatatan" class="field-error !mt-1">{{ galatCatatan }}</p>
          </div>

          <div class="flex flex-wrap justify-end gap-2">
            <!-- Tombol Minta Revisi / Perbaikan Ulang -->
            <button class="btn btn-outline text-amber-700 hover:bg-amber-50" :disabled="!!proses" @click="putuskan('dalam_perbaikan')">
              <IkonSvg nama="rotate-ccw" :ukuran="16" /> {{ proses === 'dalam_perbaikan' ? 'Memproses…' : 'Minta Perbaikan Ulang (Revisi)' }}
            </button>
            <!-- Tombol Setujui Selesai -->
            <button class="btn btn-primary bg-emerald-600 hover:bg-emerald-700" :disabled="!!proses" @click="putuskan('selesai')">
              <IkonSvg nama="check-circle" :ukuran="17" /> {{ proses === 'selesai' ? 'Memproses…' : 'Verifikasi & Setujui Selesai' }}
            </button>
          </div>
        </div>

        <!-- 3. Status Lainnya -->
        <div v-else class="flex items-center justify-between text-sm text-ink-500">
          <span>Status: <strong>{{ laporanStore.laporanTerpilih.status }}</strong></span>
          <span v-if="laporanStore.laporanTerpilih.status === 'selesai'" class="text-emerald-700 font-semibold flex items-center gap-1">
            <IkonSvg nama="check" :ukuran="15" /> Perbaikan telah selesai & diverifikasi
          </span>
        </div>
      </template>
    </DrawerComponent>
  </div>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue'
import { useLaporanStore } from '@/store/laporanStore'
import laporanService from '@/services/laporanService'
import { useToast } from '@/composables/useToast'
import { formatRelatif } from '@/utils/formatTanggal'
import { pesanGalat, urlFile, inisial } from '@/utils/berkas'
import { urutkanPrioritas } from '@/utils/urutan'
import EmptyState from '@/components/common/EmptyState.vue'
import DrawerComponent from '@/components/common/DrawerComponent.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import PrioritasBadge from '@/components/laporan/PrioritasBadge.vue'
import StatusBadge from '@/components/laporan/StatusBadge.vue'
import DetailLaporan from '@/components/laporan/DetailLaporan.vue'

const laporanStore = useLaporanStore()
const toast = useToast()

const tab = ref('baru')
const drawerTerbuka = ref(false)
const daftarPetugas = ref([])
const memuatPetugas = ref(false)
const petugasDipilih = ref(null)
const catatan = ref('')
const proses = ref(false)

async function muat() {
  await laporanStore.ambilSemuaLaporan({ status: 'valid,ditugaskan,dalam_perbaikan' })
}

async function muatPetugas() {
  memuatPetugas.value = true
  try {
    const respons = await laporanService.getPetugasTersedia()
    daftarPetugas.value = respons.data.data
  } catch (error) {
    toast.gagal(pesanGalat(error, 'Daftar petugas gagal dimuat'))
  } finally {
    memuatPetugas.value = false
  }
}

onMounted(() => {
  muat()
  muatPetugas()
})

const perluDitugaskan = computed(() => urutkanPrioritas(laporanStore.daftarLaporan.filter((item) => item.status === 'valid')))
const sedangDitangani = computed(() =>
  laporanStore.daftarLaporan.filter((item) => ['ditugaskan', 'dalam_perbaikan'].includes(item.status))
)
const tampil = computed(() => (tab.value === 'baru' ? perluDitugaskan.value : sedangDitangani.value))

async function buka(laporan) {
  petugasDipilih.value = laporan.id_petugas || null
  catatan.value = ''
  drawerTerbuka.value = true
  await laporanStore.ambilDetailLaporan(laporan.id)
}

const bolehMenugaskan = computed(() => ['valid', 'ditugaskan'].includes(laporanStore.laporanTerpilih?.status))
const dialihkan = computed(() => laporanStore.laporanTerpilih?.status === 'ditugaskan')

async function tugaskan() {
  const laporan = laporanStore.laporanTerpilih
  if (!petugasDipilih.value) {
    toast.gagal('Pilih petugas terlebih dahulu')
    return
  }
  proses.value = true
  try {
    await laporanStore.tugaskanPetugas(laporan.id, petugasDipilih.value, catatan.value)
    const petugas = daftarPetugas.value.find((item) => item.id === petugasDipilih.value)
    toast.sukses(`Laporan #${laporan.id} ${dialihkan.value ? 'dialihkan' : 'ditugaskan'} kepada ${petugas?.nama || 'petugas'}`)
    drawerTerbuka.value = false
    laporanStore.muatAntrean()
    muatPetugas()
  } catch (error) {
    toast.gagal(pesanGalat(error))
  } finally {
    proses.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap gap-2" role="tablist">
      <button class="btn btn-sm" :class="tab === 'baru' ? 'btn-primary' : 'btn-outline'" role="tab" :aria-selected="tab === 'baru'" @click="tab = 'baru'">
        Perlu ditugaskan
        <span class="rounded-full px-1.5 text-[11px] tabular-nums" :class="tab === 'baru' ? 'bg-white/20' : 'bg-gold-100 text-gold-800'">{{ perluDitugaskan.length }}</span>
      </button>
      <button class="btn btn-sm" :class="tab === 'proses' ? 'btn-primary' : 'btn-outline'" role="tab" :aria-selected="tab === 'proses'" @click="tab = 'proses'">
        Sedang ditangani
        <span class="rounded-full px-1.5 text-[11px] tabular-nums" :class="tab === 'proses' ? 'bg-white/20' : 'bg-brand-100 text-brand-800'">{{ sedangDitangani.length }}</span>
      </button>
    </div>

    <div v-if="laporanStore.isLoading && !laporanStore.daftarLaporan.length" class="space-y-3">
      <div v-for="n in 4" :key="n" class="skeleton h-16" />
    </div>

    <div v-else-if="laporanStore.errorMessage" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Data belum bisa dimuat" :deskripsi="laporanStore.errorMessage">
        <button class="btn btn-outline" @click="muat">Coba lagi</button>
      </EmptyState>
    </div>

    <div v-else-if="tampil.length" class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="tabel">
          <thead>
            <tr>
              <th>Laporan</th>
              <th>Kecamatan</th>
              <th>Prioritas</th>
              <th>{{ tab === 'baru' ? 'Menunggu sejak' : 'Petugas' }}</th>
              <th v-if="tab === 'proses'">Status</th>
              <th class="text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in tampil" :key="item.id" class="baris-klik" @click="buka(item)">
              <td>
                <div class="flex items-center gap-3">
                  <div class="h-11 w-11 shrink-0 overflow-hidden rounded-lg bg-brand-50">
                    <img v-if="item.foto_url" :src="urlFile(item.foto_url)" alt="" class="h-full w-full object-cover" loading="lazy" />
                    <div v-else class="flex h-full items-center justify-center text-brand-300"><IkonSvg nama="image" :ukuran="18" /></div>
                  </div>
                  <div>
                    <p class="font-bold text-ink">{{ item.jenis_kerusakan }}</p>
                    <p class="text-xs text-ink-500 tabular-nums">#{{ item.id }}</p>
                  </div>
                </div>
              </td>
              <td class="text-ink-600">{{ item.kecamatan || '-' }}</td>
              <td><PrioritasBadge :prioritas="item.prioritas" /></td>
              <td v-if="tab === 'baru'" class="whitespace-nowrap text-ink-500">{{ formatRelatif(item.created_at) }}</td>
              <td v-else class="text-ink-600">{{ item.petugas?.nama || '-' }}</td>
              <td v-if="tab === 'proses'"><StatusBadge :status="item.status" /></td>
              <td class="text-right">
                <button class="btn btn-sm" :class="tab === 'baru' ? 'btn-primary' : 'btn-outline'" @click.stop="buka(item)">
                  {{ tab === 'baru' ? 'Tugaskan' : item.status === 'ditugaskan' ? 'Alihkan' : 'Lihat' }}
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="card">
      <EmptyState
        :ikon="tab === 'baru' ? 'check-circle' : 'tool'"
        :judul="tab === 'baru' ? 'Tidak ada laporan yang menunggu penugasan' : 'Belum ada tugas yang berjalan'"
        :deskripsi="tab === 'baru' ? 'Laporan yang sudah diverifikasi dan berstatus valid akan muncul di sini.' : 'Tugas yang sudah diberikan ke petugas akan dipantau di sini.'"
      >
        <RouterLink v-if="tab === 'baru'" to="/admin/verifikasi" class="btn btn-outline">Ke verifikasi laporan</RouterLink>
      </EmptyState>
    </div>

    <DrawerComponent
      :tampil="drawerTerbuka"
      :judul="laporanStore.laporanTerpilih?.jenis_kerusakan || 'Penugasan'"
      :subjudul="laporanStore.laporanTerpilih ? `Laporan #${laporanStore.laporanTerpilih.id}` : ''"
      @tutup="drawerTerbuka = false"
    >
      <div v-if="laporanStore.isLoadingDetail" class="space-y-4">
        <div class="skeleton h-48" />
        <div class="skeleton h-24" />
      </div>
      <EmptyState v-else-if="!laporanStore.laporanTerpilih" ikon="alert-triangle" nada="rose" judul="Laporan tidak ditemukan" :deskripsi="laporanStore.errorMessage || ''" />

      <DetailLaporan v-else :laporan="laporanStore.laporanTerpilih">
        <section v-if="bolehMenugaskan" class="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
          <h3 class="text-sm font-extrabold text-ink">{{ dialihkan ? 'Alihkan ke petugas lain' : 'Pilih petugas lapangan' }}</h3>
          <p class="mb-3 text-xs text-ink-500">Pertimbangkan jumlah tugas aktif agar beban kerja merata.</p>

          <div v-if="memuatPetugas" class="skeleton h-20" />
          <EmptyState v-else-if="!daftarPetugas.length" ikon="users" judul="Belum ada akun petugas" deskripsi="Buat akun dengan role petugas di menu Kelola pengguna.">
            <RouterLink to="/admin/pengguna" class="btn btn-outline">Kelola pengguna</RouterLink>
          </EmptyState>
          <div v-else class="space-y-2" role="radiogroup" aria-label="Pilih petugas">
            <label
              v-for="petugas in daftarPetugas"
              :key="petugas.id"
              class="flex cursor-pointer items-center gap-3 rounded-xl border bg-white p-3 transition-colors"
              :class="petugasDipilih === petugas.id ? 'border-brand-600 ring-2 ring-brand-100' : 'border-line hover:border-brand-200'"
            >
              <input v-model="petugasDipilih" type="radio" name="petugas" :value="petugas.id" class="accent-brand-800" />
              <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gold-100 text-xs font-extrabold text-gold-800">{{ inisial(petugas.nama) }}</span>
              <span class="min-w-0 flex-1">
                <span class="block truncate text-sm font-bold text-ink">{{ petugas.nama }}</span>
                <span class="block truncate text-xs text-ink-500">{{ petugas.email }}</span>
              </span>
              <span
                class="shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums"
                :class="petugas.tugas_aktif === 0 ? 'bg-emerald-50 text-emerald-700' : petugas.tugas_aktif > 3 ? 'bg-rose-50 text-rose-700' : 'bg-slate-100 text-slate-600'"
              >
                {{ petugas.tugas_aktif === 0 ? 'Tersedia' : `${petugas.tugas_aktif} tugas aktif` }}
              </span>
            </label>
          </div>

          <label for="catatan-tugas" class="label mt-4">Catatan untuk petugas (opsional)</label>
          <textarea id="catatan-tugas" v-model="catatan" rows="2" class="input" placeholder="Misalnya: bawa material hotmix, lokasi dekat sekolah" />
        </section>
      </DetailLaporan>

      <template v-if="bolehMenugaskan && !laporanStore.isLoadingDetail && laporanStore.laporanTerpilih" #footer>
        <div class="flex justify-end gap-2">
          <button class="btn btn-outline" @click="drawerTerbuka = false">Batal</button>
          <button class="btn btn-primary" :disabled="proses || !petugasDipilih" @click="tugaskan">
            <IkonSvg nama="send" :ukuran="17" /> {{ proses ? 'Memproses…' : dialihkan ? 'Alihkan tugas' : 'Tugaskan petugas' }}
          </button>
        </div>
      </template>
    </DrawerComponent>
  </div>
</template>

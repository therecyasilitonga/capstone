<script setup>
import { ref, computed, watch } from 'vue'
import { useLaporanStore } from '@/store/laporanStore'
import { useToast } from '@/composables/useToast'
import { pesanGalat, linkGoogleMaps } from '@/utils/berkas'
import EmptyState from '@/components/common/EmptyState.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import DetailLaporan from '@/components/laporan/DetailLaporan.vue'
import BerkasUpload from '@/components/laporan/BerkasUpload.vue'

const props = defineProps({
  id: { type: String, required: true },
})

const laporanStore = useLaporanStore()
const toast = useToast()

const catatan = ref('')
const berkasBukti = ref(null)
const proses = ref('')

const laporan = computed(() => laporanStore.laporanTerpilih)

// Tahapan kerja petugas, dipakai untuk penanda progres
const tahap = computed(() => {
  const status = laporan.value?.status
  const sudahMulai = ['dalam_perbaikan', 'menunggu_verifikasi_akhir', 'selesai', 'diarsipkan'].includes(status)
  const sudahBukti = !!laporan.value?.bukti_url
  const sudahLapor = ['menunggu_verifikasi_akhir', 'selesai', 'diarsipkan'].includes(status)
  const sudahSelesai = ['selesai', 'diarsipkan'].includes(status)
  return [
    { label: 'Tugas diterima', selesai: true },
    { label: 'Mulai perbaikan', selesai: sudahMulai },
    { label: 'Unggah bukti', selesai: sudahBukti },
    { label: 'Lapor selesai ke admin', selesai: sudahLapor },
    { label: 'Diverifikasi admin (selesai)', selesai: sudahSelesai },
  ]
})

// Catatan revisi jika admin meminta perbaikan ulang
const catatanRevisi = computed(() => {
  if (laporan.value?.status !== 'dalam_perbaikan') return null
  const riwayat = [...(laporan.value?.riwayat || [])].reverse()
  const rRevisi = riwayat.find((r) => r.status_sebelumnya === 'menunggu_verifikasi_akhir' && r.status_baru === 'dalam_perbaikan')
  return rRevisi?.catatan || null
})

async function muat() {
  catatan.value = ''
  berkasBukti.value = null
  await laporanStore.ambilDetailLaporan(props.id)
}

watch(() => props.id, muat, { immediate: true })

async function jalankan(nama, aksi, pesanSukses) {
  proses.value = nama
  try {
    await aksi()
    toast.sukses(pesanSukses)
    catatan.value = ''
  } catch (error) {
    toast.gagal(pesanGalat(error))
  } finally {
    proses.value = ''
  }
}

function mulaiPerbaikan() {
  return jalankan(
    'mulai',
    () => laporanStore.verifikasiLaporan(props.id, 'dalam_perbaikan', { catatan: catatan.value }),
    'Perbaikan dimulai. Pelapor akan menerima pemberitahuan.'
  )
}

function unggahBukti() {
  return jalankan(
    'bukti',
    async () => {
      await laporanStore.unggahBukti(props.id, berkasBukti.value)
      berkasBukti.value = null
    },
    'Bukti perbaikan berhasil diunggah'
  )
}

function tandaiSelesai() {
  return jalankan(
    'selesai',
    () => laporanStore.verifikasiLaporan(props.id, 'menunggu_verifikasi_akhir', { catatan: catatan.value }),
    'Laporan penyelesaian tugas dikirim ke admin untuk diverifikasi.'
  )
}
</script>

<template>
  <div class="space-y-5">
    <RouterLink to="/petugas" class="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700 hover:underline">
      <IkonSvg nama="arrow-left" :ukuran="16" /> Kembali ke daftar tugas
    </RouterLink>

    <div v-if="laporanStore.isLoadingDetail && !laporan" class="grid gap-6 lg:grid-cols-5">
      <div class="skeleton h-96 lg:col-span-3" />
      <div class="skeleton h-72 lg:col-span-2" />
    </div>

    <div v-else-if="!laporan" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Tugas tidak ditemukan" :deskripsi="laporanStore.errorMessage || 'Tugas ini tidak tersedia atau bukan milik Anda.'">
        <RouterLink to="/petugas" class="btn btn-outline">Ke daftar tugas</RouterLink>
      </EmptyState>
    </div>

    <div v-else class="grid items-start gap-6 lg:grid-cols-5">
      <section class="card p-5 sm:p-6 lg:col-span-3">
        <h2 class="mb-4 text-xl font-extrabold text-ink">{{ laporan.jenis_kerusakan }}</h2>
        <DetailLaporan :laporan="laporan" />
      </section>

      <aside class="order-first space-y-4 lg:sticky lg:top-24 lg:order-none lg:col-span-2">
        <section class="card p-5">
          <h3 class="mb-4 text-sm font-extrabold text-ink">Progres pengerjaan</h3>
          <ol class="space-y-3">
            <li v-for="(item, indeks) in tahap" :key="item.label" class="flex items-center gap-3">
              <span
                class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-extrabold"
                :class="item.selesai ? 'bg-emerald-500 text-white' : 'bg-brand-100 text-brand-700'"
              >
                <IkonSvg v-if="item.selesai" nama="check" :ukuran="15" :tebal="3" />
                <span v-else>{{ indeks + 1 }}</span>
              </span>
              <span class="text-sm font-semibold" :class="item.selesai ? 'text-ink' : 'text-ink-500'">{{ item.label }}</span>
            </li>
          </ol>

          <a
            :href="linkGoogleMaps(laporan.lokasi_lat, laporan.lokasi_lng)"
            target="_blank"
            rel="noopener"
            class="btn btn-outline mt-5 w-full"
          >
            <IkonSvg nama="navigation" :ukuran="16" /> Buka navigasi ke lokasi
          </a>
        </section>

        <section v-if="laporan.status === 'ditugaskan'" class="card p-5">
          <h3 class="text-sm font-extrabold text-ink">Mulai perbaikan</h3>
          <p class="mb-3 mt-1 text-sm text-ink-500">Tekan tombol setelah Anda tiba di lokasi dan siap mengerjakan.</p>
          <label for="catatan-mulai" class="label">Catatan (opsional)</label>
          <textarea id="catatan-mulai" v-model="catatan" rows="2" class="input" placeholder="Misalnya: tim 3 orang menuju lokasi" />
          <button class="btn btn-primary mt-4 w-full" :disabled="proses === 'mulai'" @click="mulaiPerbaikan">
            <IkonSvg nama="tool" :ukuran="17" /> {{ proses === 'mulai' ? 'Memproses…' : 'Mulai perbaikan' }}
          </button>
        </section>

        <section v-else-if="laporan.status === 'dalam_perbaikan'" class="card space-y-4 p-5">
          <!-- Peringatan jika ada catatan revisi dari admin -->
          <div v-if="catatanRevisi" class="flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-900">
            <IkonSvg nama="alert-triangle" :ukuran="18" class="mt-0.5 text-rose-600 shrink-0" />
            <div>
              <p class="font-bold">Permintaan Perbaikan Ulang (Revisi) dari Admin</p>
              <p class="mt-1 font-semibold text-rose-800">{{ catatanRevisi }}</p>
              <p class="mt-1 text-rose-600">Harap lakukan perbaikan sesuai arahan di atas, lalu unggah foto bukti yang baru.</p>
            </div>
          </div>

          <div>
            <h3 class="text-sm font-extrabold text-ink">1. Unggah foto bukti perbaikan</h3>
            <p class="mb-3 mt-1 text-sm text-ink-500">Foto kondisi jalan setelah diperbaiki sebagai bukti pengerjaan.</p>

            <p v-if="laporan.bukti_url" class="mb-3 flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700">
              <IkonSvg nama="check-circle" :ukuran="16" /> Bukti sudah diunggah. Anda dapat menggantinya bila perlu.
            </p>

            <BerkasUpload v-model="berkasBukti" id-input="bukti-perbaikan" petunjuk="Ambil atau pilih foto hasil perbaikan" />
            <button v-if="berkasBukti" class="btn btn-primary mt-3 w-full" :disabled="proses === 'bukti'" @click="unggahBukti">
              <IkonSvg nama="upload" :ukuran="17" /> {{ proses === 'bukti' ? 'Mengunggah…' : 'Unggah bukti' }}
            </button>
          </div>

          <div class="border-t border-line pt-4">
            <h3 class="text-sm font-extrabold text-ink">2. Lapor Selesai ke Admin</h3>
            <p class="mb-2 mt-0.5 text-xs text-ink-500">Kirim hasil perbaikan untuk diverifikasi oleh admin sebelum status dinyatakan selesai.</p>
            <label for="catatan-selesai" class="label mt-2">Catatan pengerjaan lapangan (opsional)</label>
            <textarea id="catatan-selesai" v-model="catatan" rows="2" class="input" placeholder="Misalnya: lubang ditambal dengan hotmix, panjang 2 meter, marka jalan telah dipasang" />
            <button class="btn btn-gold mt-3 w-full" :disabled="!laporan.bukti_url || proses === 'selesai'" @click="tandaiSelesai">
              <IkonSvg nama="send" :ukuran="17" /> {{ proses === 'selesai' ? 'Mengirim…' : 'Kirim Laporan Penyelesaian ke Admin' }}
            </button>
            <p v-if="!laporan.bukti_url" class="field-hint">Tombol aktif setelah foto bukti perbaikan diunggah.</p>
          </div>
        </section>

        <!-- Status Menunggu Verifikasi Akhir Admin -->
        <section v-else-if="laporan.status === 'menunggu_verifikasi_akhir'" class="card space-y-3 p-5 border-amber-200 bg-amber-50/50">
          <div class="flex items-start gap-3">
            <IkonSvg nama="clock" :ukuran="22" class="mt-0.5 text-amber-600 shrink-0" />
            <div>
              <h3 class="text-sm font-extrabold text-amber-900">Menunggu Verifikasi Admin</h3>
              <p class="mt-1 text-xs text-amber-800 leading-relaxed">
                Anda telah mengirimkan laporan penyelesaian dan foto bukti. Saat ini sedang menunggu Admin memeriksa dan memverifikasi hasil pengerjaan.
              </p>
            </div>
          </div>
          <div class="rounded-lg bg-white/80 p-3 text-xs text-ink-600 border border-amber-200">
            <p class="font-bold text-ink">Status saat ini:</p>
            <p class="mt-0.5 text-ink-500">Jika admin menyetujui, status akan menjadi <strong>Selesai</strong>. Jika admin meminta perbaikan ulang, Anda akan menerima catatan instruksi revisi.</p>
          </div>
        </section>

        <section v-else class="card flex items-start gap-3 p-5 border-emerald-200 bg-emerald-50/30">
          <IkonSvg nama="check-circle" :ukuran="22" class="mt-0.5 text-emerald-600 shrink-0" />
          <div>
            <h3 class="text-sm font-extrabold text-emerald-900">Tugas Telah Diverifikasi & Selesai</h3>
            <p class="mt-1 text-xs text-emerald-800">Perbaikan telah diverifikasi oleh admin. Terima kasih atas kerja keras Anda di lapangan!</p>
          </div>
        </section>
      </aside>
    </div>
  </div>
</template>

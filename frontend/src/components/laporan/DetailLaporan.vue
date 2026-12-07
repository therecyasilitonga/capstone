<script setup>
import { computed, ref } from 'vue'
import { formatTanggalWaktu } from '@/utils/formatTanggal'
import { urlFile, linkGoogleMaps } from '@/utils/berkas'
import { STATUS_META } from '@/utils/konstanta'
import IkonSvg from '@/components/common/IkonSvg.vue'
import StarRating from '@/components/common/StarRating.vue'
import StatusBadge from './StatusBadge.vue'
import PrioritasBadge from './PrioritasBadge.vue'
import TimelineStatus from './TimelineStatus.vue'
import PetaLaporan from './PetaLaporan.vue'

const props = defineProps({
  laporan: { type: Object, required: true },
  tampilPelapor: { type: Boolean, default: true },
})

const fotoBesar = ref(null)

const titikPeta = computed(() => [props.laporan])
const pusat = computed(() => ({ lat: Number(props.laporan.lokasi_lat), lng: Number(props.laporan.lokasi_lng) }))
const catatanTolak = computed(() => {
  if (props.laporan.status !== 'ditolak') return null
  const entri = [...(props.laporan.riwayat || [])].reverse().find((item) => item.status_baru === 'ditolak')
  return entri?.catatan || null
})

// Melacak tahapan perkembangan proses perbaikan
const riwayat = computed(() => props.laporan.riwayat || [])
const dalamProsesPengerjaan = computed(() =>
  ['ditugaskan', 'dalam_perbaikan', 'menunggu_verifikasi_akhir', 'selesai', 'diarsipkan'].includes(props.laporan.status)
)

const tahapPerbaikan = computed(() => {
  const status = props.laporan.status
  const sudahDitugaskan = dalamProsesPengerjaan.value
  const sudahMulai = ['dalam_perbaikan', 'menunggu_verifikasi_akhir', 'selesai', 'diarsipkan'].includes(status)
  const sudahBukti = !!props.laporan.bukti_url || ['menunggu_verifikasi_akhir', 'selesai', 'diarsipkan'].includes(status)
  const sudahVerifikasi = ['selesai', 'diarsipkan'].includes(status)
  const butuhVerifikasi = status === 'menunggu_verifikasi_akhir'

  const rMulai = [...riwayat.value].reverse().find((r) => r.status_baru === 'dalam_perbaikan')
  const rLapor = [...riwayat.value].reverse().find((r) => r.status_baru === 'menunggu_verifikasi_akhir')
  const rSelesai = [...riwayat.value].reverse().find((r) => r.status_baru === 'selesai')

  return [
    {
      judul: '1. Penugasan',
      sub: props.laporan.petugas?.nama ? `Petugas: ${props.laporan.petugas.nama}` : 'Belum ditugaskan',
      selesai: sudahDitugaskan,
      aktif: status === 'ditugaskan',
    },
    {
      judul: '2. Pengerjaan',
      sub: sudahMulai ? (rMulai?.catatan || 'Sedang dikerjakan di lokasi') : 'Menunggu petugas mulai',
      selesai: sudahMulai,
      aktif: status === 'dalam_perbaikan',
    },
    {
      judul: '3. Bukti Selesai',
      sub: sudahBukti ? (rLapor?.catatan || 'Foto bukti telah diunggah') : 'Menunggu bukti foto',
      selesai: sudahBukti,
      aktif: status === 'menunggu_verifikasi_akhir',
    },
    {
      judul: '4. Verifikasi Admin',
      sub: sudahVerifikasi
        ? (rSelesai?.catatan || 'Perbaikan disetujui & selesai')
        : (butuhVerifikasi ? 'Menunggu verifikasi admin' : 'Menunggu tahap 3'),
      selesai: sudahVerifikasi,
      aktif: butuhVerifikasi,
    },
  ]
})
</script>

<template>
  <div class="space-y-6">
    <div class="flex flex-wrap items-center gap-2">
      <StatusBadge :status="laporan.status" />
      <PrioritasBadge :prioritas="laporan.prioritas" />
      <span class="text-sm font-semibold text-ink-500 tabular-nums">#{{ laporan.id }}</span>
    </div>

    <p class="text-sm text-ink-500">{{ STATUS_META[laporan.status]?.ringkas }}</p>

    <div v-if="catatanTolak" class="flex gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4">
      <IkonSvg nama="alert-triangle" :ukuran="18" class="mt-0.5 text-rose-600" />
      <div>
        <p class="text-sm font-bold text-rose-800">Alasan penolakan</p>
        <p class="text-sm text-rose-700">{{ catatanTolak }}</p>
      </div>
    </div>

    <!-- Perkembangan Proses Perbaikan (untuk Laporan yang Ditugaskan / Dikerjakan) -->
    <section v-if="dalamProsesPengerjaan" class="rounded-xl border border-line bg-canvas/70 p-4 space-y-3.5">
      <div class="flex items-center justify-between">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-ink-500">
          Perkembangan Proses Perbaikan
        </h3>
        <span
          v-if="laporan.status === 'menunggu_verifikasi_akhir'"
          class="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 animate-pulse"
        >
          <IkonSvg nama="clock" :ukuran="13" /> Menunggu Verifikasi Admin
        </span>
      </div>

      <!-- Stepper 4 Tahap Progres -->
      <div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <div
          v-for="(item, idx) in tahapPerbaikan"
          :key="idx"
          class="rounded-lg p-2.5 border transition-all"
          :class="[
            item.aktif
              ? 'border-brand-500 bg-brand-50/50 shadow-sm ring-1 ring-brand-500'
              : item.selesai
              ? 'border-emerald-200 bg-emerald-50/40 text-emerald-900'
              : 'border-line/60 bg-white/60 opacity-60'
          ]"
        >
          <div class="flex items-center gap-1.5 mb-1">
            <span
              class="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
              :class="item.selesai ? 'bg-emerald-600 text-white' : item.aktif ? 'bg-brand-600 text-white' : 'bg-slate-200 text-slate-600'"
            >
              <IkonSvg v-if="item.selesai" nama="check" :ukuran="12" :tebal="3" />
              <span v-else>{{ idx + 1 }}</span>
            </span>
            <p class="text-xs font-bold truncate text-ink">{{ item.judul }}</p>
          </div>
          <p class="text-[11px] text-ink-500 line-clamp-2 leading-tight">{{ item.sub }}</p>
        </div>
      </div>

      <!-- Alert khusus jika sedang menunggu verifikasi perbaikan dari admin -->
      <div
        v-if="laporan.status === 'menunggu_verifikasi_akhir'"
        class="flex gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900"
      >
        <IkonSvg nama="alert-triangle" :ukuran="16" class="mt-0.5 shrink-0 text-amber-600" />
        <div>
          <p class="font-bold">Pengerjaan Selesai — Membutuhkan Verifikasi Admin</p>
          <p class="mt-0.5 text-amber-800">
            Petugas telah mengunggah bukti pengerjaan. Admin perlu meninjau dan memastikan hasil perbaikan sebelum status dinyatakan selesai.
          </p>
        </div>
      </div>
    </section>

    <!-- Komparasi Foto Sebelum & Sesudah -->
    <section>
      <div class="mb-2 flex items-center justify-between">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-ink-500">
          Foto Kerusakan & Bukti Perbaikan
        </h3>
        <span v-if="laporan.bukti_url" class="text-xs font-semibold text-emerald-700">
          ✓ Bukti tersedia
        </span>
      </div>

      <div class="grid gap-3" :class="laporan.bukti_url || dalamProsesPengerjaan ? 'sm:grid-cols-2' : ''">
        <!-- Foto Awal dari Pelapor -->
        <figure class="space-y-1.5">
          <div class="flex items-center justify-between text-xs font-bold text-ink-600 px-0.5">
            <span>Kondisi Awal (Pelapor)</span>
            <span class="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">Sebelum</span>
          </div>
          <button
            v-if="laporan.foto_url"
            type="button"
            class="block w-full overflow-hidden rounded-xl border border-line hover:opacity-95 transition-opacity"
            @click="fotoBesar = urlFile(laporan.foto_url)"
          >
            <img :src="urlFile(laporan.foto_url)" alt="Foto kerusakan awal" class="aspect-video max-h-60 w-full object-cover" />
          </button>
          <div v-else class="flex aspect-video max-h-60 w-full flex-col items-center justify-center rounded-xl border border-dashed border-line bg-canvas text-ink-400">
            <IkonSvg nama="image" :ukuran="28" />
            <span class="mt-1 text-xs">Pelapor tidak melampirkan foto</span>
          </div>
        </figure>

        <!-- Foto Bukti Hasil Perbaikan Petugas -->
        <figure v-if="laporan.bukti_url || dalamProsesPengerjaan" class="space-y-1.5">
          <div class="flex items-center justify-between text-xs font-bold text-emerald-700 px-0.5">
            <span>Hasil Perbaikan (Petugas)</span>
            <span v-if="laporan.bukti_url" class="rounded bg-emerald-100 px-1.5 py-0.5 text-[11px] text-emerald-800">Sesudah</span>
            <span v-else class="rounded bg-orange-100 px-1.5 py-0.5 text-[11px] text-orange-800">Proses</span>
          </div>

          <button
            v-if="laporan.bukti_url"
            type="button"
            class="block w-full overflow-hidden rounded-xl border border-emerald-300 shadow-sm hover:opacity-95 transition-opacity"
            @click="fotoBesar = urlFile(laporan.bukti_url)"
          >
            <img :src="urlFile(laporan.bukti_url)" alt="Bukti perbaikan petugas" class="aspect-video max-h-60 w-full object-cover" />
          </button>
          <div
            v-else
            class="flex aspect-video max-h-60 w-full flex-col items-center justify-center rounded-xl border border-dashed border-amber-300 bg-amber-50/50 text-amber-700 p-4 text-center"
          >
            <IkonSvg nama="tool" :ukuran="26" class="text-amber-500 mb-1" />
            <span class="text-xs font-bold">Sedang Dalam Pengerjaan</span>
            <span class="mt-0.5 text-[11px] text-ink-500">Foto bukti belum diunggah oleh petugas lapangan</span>
          </div>
        </figure>
      </div>
    </section>

    <section>
      <h3 class="mb-1 text-sm font-extrabold text-ink">Deskripsi</h3>
      <p class="whitespace-pre-line text-sm leading-relaxed text-ink-600">{{ laporan.deskripsi }}</p>
    </section>

    <dl class="grid grid-cols-2 gap-x-4 gap-y-4 rounded-xl bg-canvas p-4 text-sm">
      <div>
        <dt class="text-xs font-semibold text-ink-500">Jenis kerusakan</dt>
        <dd class="mt-0.5 font-semibold text-ink">{{ laporan.jenis_kerusakan || '-' }}</dd>
      </div>
      <div>
        <dt class="text-xs font-semibold text-ink-500">Kecamatan</dt>
        <dd class="mt-0.5 font-semibold text-ink">{{ laporan.kecamatan || 'Belum diisi' }}</dd>
      </div>
      <div>
        <dt class="text-xs font-semibold text-ink-500">Dilaporkan</dt>
        <dd class="mt-0.5 font-semibold text-ink">{{ formatTanggalWaktu(laporan.created_at) }}</dd>
      </div>
      <div v-if="tampilPelapor">
        <dt class="text-xs font-semibold text-ink-500">Pelapor</dt>
        <dd class="mt-0.5 font-semibold text-ink">{{ laporan.pelapor?.nama || '-' }}</dd>
      </div>
      <div>
        <dt class="text-xs font-semibold text-ink-500">Petugas</dt>
        <dd class="mt-0.5 font-semibold text-ink">{{ laporan.petugas?.nama || 'Belum ditugaskan' }}</dd>
      </div>
      <div>
        <dt class="text-xs font-semibold text-ink-500">Koordinat</dt>
        <dd class="mt-0.5 font-semibold text-ink tabular-nums">{{ Number(laporan.lokasi_lat).toFixed(6) }}, {{ Number(laporan.lokasi_lng).toFixed(6) }}</dd>
      </div>
    </dl>

    <section>
      <div class="mb-2 flex items-center justify-between">
        <h3 class="text-sm font-extrabold text-ink">Lokasi</h3>
        <a
          :href="linkGoogleMaps(laporan.lokasi_lat, laporan.lokasi_lng)"
          target="_blank"
          rel="noopener"
          class="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
        >
          Buka di Google Maps <IkonSvg nama="external-link" :ukuran="13" />
        </a>
      </div>
      <PetaLaporan tinggi="h-52" :titik-awal="pusat" :daftar-titik="titikPeta" :zoom-awal="16" />
    </section>

    <section v-if="laporan.rating" class="rounded-xl border border-gold-200 bg-gold-50 p-4">
      <p class="text-sm font-extrabold text-gold-800">Penilaian pelapor</p>
      <StarRating :model-value="laporan.rating" readonly :ukuran="20" />
      <p v-if="laporan.ulasan" class="mt-1 text-sm text-ink-600">"{{ laporan.ulasan }}"</p>
    </section>

    <slot />

    <section>
      <h3 class="mb-3 text-sm font-extrabold text-ink">Riwayat status</h3>
      <TimelineStatus :riwayat="laporan.riwayat || []" />
    </section>

    <Teleport to="body">
      <div
        v-if="fotoBesar"
        class="fixed inset-0 z-[2500] flex items-center justify-center bg-black/80 p-4"
        @click="fotoBesar = null"
      >
        <img :src="fotoBesar" alt="Foto diperbesar" class="max-h-full max-w-full rounded-lg" />
        <button class="absolute right-4 top-4 rounded-full bg-white/15 p-2 text-white hover:bg-white/25" aria-label="Tutup">
          <IkonSvg nama="x" :ukuran="22" />
        </button>
      </div>
    </Teleport>
  </div>
</template>

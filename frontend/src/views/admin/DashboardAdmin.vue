<script setup>
import { ref, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import laporanService from '@/services/laporanService'
import authService from '@/services/authService'
import { useLaporanStore } from '@/store/laporanStore'
import { STATUS_META, STATUS_AKTIF } from '@/utils/konstanta'
import { formatAngka } from '@/utils/formatTanggal'
import { pesanGalat } from '@/utils/berkas'
import StatCard from '@/components/common/StatCard.vue'
import PanelCard from '@/components/common/PanelCard.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'
import PetaLaporan from '@/components/laporan/PetaLaporan.vue'
import ChartStatistik from '@/components/dashboard/ChartStatistik.vue'
import ChartDonat from '@/components/dashboard/ChartDonat.vue'
import ChartTren from '@/components/dashboard/ChartTren.vue'
import TabelRekap from '@/components/dashboard/TabelRekap.vue'

const laporanStore = useLaporanStore()
const router = useRouter()

const rekap = ref(null)
const memuat = ref(true)
const galat = ref('')
const emailBelumTerhubung = ref(false)

async function muat() {
  memuat.value = true
  galat.value = ''
  try {
    const [respons, emailRes] = await Promise.all([
      laporanService.getRekapStatistik(),
      laporanStore.ambilSemuaLaporan(),
      authService.getStatusEmail().catch(() => null),
    ]).then(([r, , e]) => [r, e])
    rekap.value = respons.data.data
    emailBelumTerhubung.value = emailRes?.data?.data?.terhubung === false
    laporanStore.muatAntrean()
  } catch (error) {
    galat.value = pesanGalat(error, 'Data dashboard gagal dimuat')
  } finally {
    memuat.value = false
  }
}

onMounted(muat)

const ringkasan = computed(() => rekap.value?.ringkasan || {})
const masukBulanIni = computed(() => rekap.value?.tren?.at(-1)?.masuk ?? 0)
const tingkatSelesai = computed(() =>
  ringkasan.value.total ? Math.round((ringkasan.value.selesai / ringkasan.value.total) * 100) : 0
)

const dataStatus = computed(() => rekap.value?.per_status || [])
const totalStatus = computed(() => dataStatus.value.reduce((jumlah, item) => jumlah + item.jumlah, 0))

const kecamatanTeratas = computed(() => (rekap.value?.tabel || []).slice(0, 8))
const kategori = computed(() => rekap.value?.per_kategori || [])

const titikAktif = computed(() => laporanStore.daftarLaporan.filter((item) => STATUS_AKTIF.includes(item.status)))

const tindakan = computed(() => [
  {
    jumlah: ringkasan.value.menunggu_verifikasi_perbaikan || 0,
    teks: 'hasil perbaikan petugas menunggu verifikasi akhir',
    ikon: 'check-circle',
    nada: 'bg-amber-100 text-amber-800 ring-1 ring-amber-300',
    to: { path: '/admin/verifikasi', query: { tab: 'perbaikan' } },
  },
  { jumlah: ringkasan.value.menunggu, teks: 'laporan baru menunggu verifikasi', ikon: 'clipboard-check', nada: 'bg-gold-100 text-gold-800', to: '/admin/verifikasi' },
  { jumlah: ringkasan.value.belum_ditugaskan, teks: 'laporan valid belum ditugaskan', ikon: 'send', nada: 'bg-sky-100 text-sky-700', to: '/admin/penugasan' },
  {
    jumlah: ringkasan.value.prioritas_tinggi_aktif,
    teks: 'laporan prioritas tinggi masih aktif',
    ikon: 'alert-triangle',
    nada: 'bg-rose-100 text-rose-700',
    to: { path: '/admin/laporan', query: { prioritas: 'tinggi' } },
  },
])
const adaTindakan = computed(() => tindakan.value.some((item) => item.jumlah > 0))

function bukaDariPeta(titik) {
  router.push({ path: '/admin/laporan', query: { buka: titik.id } })
}
</script>

<template>
  <div class="space-y-6">
    <div v-if="galat" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Dashboard belum bisa dimuat" :deskripsi="galat">
        <button class="btn btn-primary" @click="muat">Coba lagi</button>
      </EmptyState>
    </div>

    <template v-else>
      <RouterLink
        v-if="emailBelumTerhubung"
        to="/admin/profil"
        class="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 transition-colors hover:bg-amber-100"
      >
        <IkonSvg nama="mail" :ukuran="18" class="shrink-0 text-amber-700" />
        <span class="flex-1">
          <strong>Notifikasi Email Belum Terhubung:</strong> Lengkapi konfigurasi Brevo (SMTP Key atau API Key) di halaman Profil Admin agar pelapor otomatis menerima email saat verifikasi & perbaikan.
        </span>
        <span class="text-xs font-bold text-amber-800 underline shrink-0">Hubungkan sekarang</span>
      </RouterLink>

      <div class="flex justify-end">
        <button class="btn btn-outline btn-sm" :disabled="memuat" @click="muat">
          <IkonSvg nama="refresh" :ukuran="15" :class="memuat ? 'animate-spin' : ''" /> Muat ulang data
        </button>
      </div>

      <section class="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total laporan" :nilai="formatAngka(ringkasan.total)" ikon="file-text" nada="brand" :hint="`${masukBulanIni} masuk bulan ini`" :memuat="memuat && !rekap" />
        <StatCard label="Menunggu verifikasi" :nilai="formatAngka(ringkasan.menunggu)" ikon="clipboard-check" nada="gold" hint="Perlu diperiksa admin" to="/admin/verifikasi" :memuat="memuat && !rekap" />
        <StatCard label="Sedang diproses" :nilai="formatAngka(ringkasan.diproses)" ikon="tool" nada="orange" hint="Dari valid hingga perbaikan" to="/admin/penugasan" :memuat="memuat && !rekap" />
        <StatCard label="Selesai diperbaiki" :nilai="formatAngka(ringkasan.selesai)" ikon="check-circle" nada="emerald" :hint="ringkasan.selesai ? `Rata-rata ${ringkasan.rata_rata_hari} hari` : 'Belum ada yang selesai'" :memuat="memuat && !rekap" />
      </section>

      <div class="grid gap-6 xl:grid-cols-3">
        <PanelCard judul="Tren 6 bulan terakhir" deskripsi="Laporan yang masuk dibandingkan dengan yang selesai diperbaiki" class="xl:col-span-2">
          <div class="h-72">
            <div v-if="memuat && !rekap" class="skeleton h-full" />
            <ChartTren v-else :tren="rekap?.tren || []" />
          </div>
        </PanelCard>

        <PanelCard judul="Komposisi status" deskripsi="Posisi seluruh laporan saat ini">
          <div v-if="memuat && !rekap" class="skeleton h-64" />
          <EmptyState v-else-if="!totalStatus" ikon="file-text" judul="Belum ada laporan" />
          <div v-else>
            <div class="relative mx-auto h-44 w-44">
              <ChartDonat
                :labels="dataStatus.map((item) => STATUS_META[item.status]?.label || item.status)"
                :data="dataStatus.map((item) => item.jumlah)"
                :warna="dataStatus.map((item) => STATUS_META[item.status]?.warna || '#94A3B8')"
              />
              <div class="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span class="text-2xl font-extrabold text-ink tabular-nums">{{ formatAngka(totalStatus) }}</span>
                <span class="text-xs text-ink-500">laporan</span>
              </div>
            </div>
            <ul class="mt-4 space-y-2">
              <li v-for="item in dataStatus" :key="item.status" class="flex items-center gap-2 text-sm">
                <span class="h-2.5 w-2.5 rounded-full" :style="{ background: STATUS_META[item.status]?.warna }" />
                <span class="flex-1 text-ink-600">{{ STATUS_META[item.status]?.label || item.status }}</span>
                <span class="font-bold text-ink tabular-nums">{{ item.jumlah }}</span>
              </li>
            </ul>
          </div>
        </PanelCard>
      </div>

      <div class="grid gap-6 xl:grid-cols-3">
        <PanelCard judul="Peta sebaran laporan aktif" deskripsi="Klik penanda untuk membuka detail laporan" class="xl:col-span-2">
          <div v-if="memuat && !laporanStore.daftarLaporan.length" class="skeleton h-96" />
          <PetaLaporan
            v-else
            tinggi="h-96"
            :daftar-titik="titikAktif"
            sesuaikan-batas
            legenda
            @klik-titik="bukaDariPeta"
          />
        </PanelCard>

        <div class="space-y-6">
          <PanelCard judul="Perlu tindakan" deskripsi="Antrean kerja admin hari ini">
            <div v-if="memuat && !rekap" class="skeleton h-32" />
            <ul v-else-if="adaTindakan" class="space-y-2.5">
              <li v-for="item in tindakan.filter((t) => t.jumlah > 0)" :key="item.teks">
                <RouterLink :to="item.to" class="flex items-center gap-3 rounded-xl border border-line p-3 transition-colors hover:border-brand-200 hover:bg-brand-50/50">
                  <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg" :class="item.nada">
                    <IkonSvg :nama="item.ikon" :ukuran="18" />
                  </span>
                  <span class="flex-1 text-sm text-ink-600">
                    <strong class="text-base font-extrabold text-ink tabular-nums">{{ item.jumlah }}</strong> {{ item.teks }}
                  </span>
                  <IkonSvg nama="chevron-right" :ukuran="16" class="text-ink-400" />
                </RouterLink>
              </li>
            </ul>
            <div v-else class="flex items-center gap-3 rounded-xl bg-emerald-50 p-4 text-sm font-semibold text-emerald-700">
              <IkonSvg nama="check-circle" :ukuran="20" /> Semua laporan sudah ditangani. Tidak ada antrean.
            </div>
          </PanelCard>

          <PanelCard judul="Indikator layanan">
            <dl class="space-y-3.5 text-sm">
              <div>
                <div class="mb-1 flex justify-between">
                  <dt class="text-ink-500">Tingkat penyelesaian</dt>
                  <dd class="font-extrabold text-ink tabular-nums">{{ tingkatSelesai }}%</dd>
                </div>
                <div class="h-2 overflow-hidden rounded-full bg-brand-100">
                  <div class="h-full rounded-full bg-emerald-500" :style="{ width: `${tingkatSelesai}%` }" />
                </div>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-500">Rata-rata waktu penyelesaian</dt>
                <dd class="font-extrabold text-ink tabular-nums">{{ ringkasan.selesai ? `${ringkasan.rata_rata_hari} hari` : '-' }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-500">Kepuasan pelapor</dt>
                <dd class="inline-flex items-center gap-1 font-extrabold text-ink tabular-nums">
                  <template v-if="ringkasan.jumlah_rating">
                    <IkonSvg nama="star" :ukuran="15" class="fill-gold-500 text-gold-600" />
                    {{ ringkasan.rata_rata_rating }}<span class="text-xs font-medium text-ink-500">/5 ({{ ringkasan.jumlah_rating }})</span>
                  </template>
                  <template v-else>-</template>
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-ink-500">Laporan ditolak</dt>
                <dd class="font-extrabold text-ink tabular-nums">{{ ringkasan.ditolak ?? 0 }}</dd>
              </div>
            </dl>
          </PanelCard>
        </div>
      </div>

      <div class="grid gap-6 xl:grid-cols-2">
        <PanelCard judul="Laporan per kecamatan" deskripsi="Delapan kecamatan dengan laporan terbanyak">
          <div class="h-80">
            <div v-if="memuat && !rekap" class="skeleton h-full" />
            <EmptyState v-else-if="!kecamatanTeratas.length" ikon="map" judul="Belum ada data" />
            <ChartStatistik v-else horizontal :labels="kecamatanTeratas.map((item) => item.kecamatan)" :data="kecamatanTeratas.map((item) => item.jumlah_laporan)" />
          </div>
        </PanelCard>

        <PanelCard judul="Laporan per jenis kerusakan" deskripsi="Jenis kerusakan yang paling sering dilaporkan">
          <div class="h-80">
            <div v-if="memuat && !rekap" class="skeleton h-full" />
            <EmptyState v-else-if="!kategori.length" ikon="file-text" judul="Belum ada data" />
            <ChartStatistik v-else :labels="kategori.map((item) => item.kategori)" :data="kategori.map((item) => item.jumlah)" warna="#ffc412" />
          </div>
        </PanelCard>
      </div>

      <div class="grid gap-6 xl:grid-cols-5">
        <PanelCard judul="Rekap per kecamatan" deskripsi="Jumlah laporan, penyelesaian, dan rata-rata waktu perbaikan" tanpa-padding class="xl:col-span-3">
          <div v-if="memuat && !rekap" class="skeleton m-5 h-48" />
          <TabelRekap v-else :data="rekap?.tabel || []" />
        </PanelCard>

        <PanelCard judul="Kinerja petugas lapangan" deskripsi="Beban tugas dan hasil pengerjaan" tanpa-padding class="xl:col-span-2">
          <div v-if="memuat && !rekap" class="skeleton m-5 h-48" />
          <div v-else-if="rekap?.per_petugas?.length" class="overflow-x-auto">
            <table class="tabel">
              <thead>
                <tr>
                  <th>Petugas</th>
                  <th class="text-right">Aktif</th>
                  <th class="text-right">Selesai</th>
                  <th class="text-right">Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="petugas in rekap.per_petugas" :key="petugas.id">
                  <td class="font-semibold text-ink">{{ petugas.nama }}</td>
                  <td class="text-right tabular-nums">{{ petugas.aktif }}</td>
                  <td class="text-right tabular-nums">{{ petugas.selesai }}</td>
                  <td class="text-right text-ink-600 tabular-nums">{{ petugas.selesai ? `${petugas.rata_rata_hari} hari` : '-' }}</td>
                </tr>
              </tbody>
            </table>
          </div>
          <EmptyState v-else ikon="users" judul="Belum ada akun petugas" deskripsi="Tambahkan akun petugas lapangan agar laporan dapat ditugaskan.">
            <RouterLink to="/admin/pengguna" class="btn btn-primary">Kelola pengguna</RouterLink>
          </EmptyState>
        </PanelCard>
      </div>
    </template>
  </div>
</template>

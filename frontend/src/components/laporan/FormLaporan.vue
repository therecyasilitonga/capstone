<script setup>
import { ref, computed } from 'vue'
import { useForm, useField } from 'vee-validate'
import { skemaLaporan } from '@/utils/validasiForm'
import { JENIS_KERUSAKAN, KECAMATAN_PEKANBARU, TITIK_PUSAT_PEKANBARU } from '@/utils/konstanta'
import petaService from '@/services/petaService'
import PetaLaporan from './PetaLaporan.vue'
import BerkasUpload from './BerkasUpload.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'

defineProps({
  sedangKirim: { type: Boolean, default: false },
})
const emit = defineEmits(['kirim'])

const { handleSubmit } = useForm({
  validationSchema: skemaLaporan,
  initialValues: { jenis_kerusakan: '', deskripsi: '', kecamatan: '' },
})

const { value: jenis, errorMessage: galatJenis } = useField('jenis_kerusakan')
const { value: deskripsi, errorMessage: galatDeskripsi } = useField('deskripsi')
const { value: kecamatan } = useField('kecamatan')
const { value: lat, errorMessage: galatLokasi } = useField('lokasi_lat')
const { value: lng } = useField('lokasi_lng')

const foto = ref(null)
const alamat = ref('')
const mencariAlamat = ref(false)
const kecamatanManual = ref(false)

const titikTerpilih = computed(() =>
  Number.isFinite(Number(lat.value)) && lat.value !== undefined && lat.value !== ''
    ? { lat: Number(lat.value), lng: Number(lng.value) }
    : null
)

async function saatLokasiDipilih({ lat: lintang, lng: bujur }) {
  lat.value = Number(lintang.toFixed(6))
  lng.value = Number(bujur.toFixed(6))
  alamat.value = ''
  mencariAlamat.value = true
  const hasil = await petaService.cariAlamatDariKoordinat(lintang, bujur)
  mencariAlamat.value = false
  if (!hasil) return
  alamat.value = hasil.alamat || ''
  // kecamatan hasil deteksi tidak boleh menimpa pilihan yang sudah dibuat sendiri oleh pelapor
  if (hasil.kecamatan && !kecamatanManual.value) kecamatan.value = hasil.kecamatan
}

const onSubmit = handleSubmit((nilai) => {
  const formData = new FormData()
  formData.append('jenis_kerusakan', nilai.jenis_kerusakan)
  formData.append('deskripsi', nilai.deskripsi.trim())
  formData.append('lokasi_lat', nilai.lokasi_lat)
  formData.append('lokasi_lng', nilai.lokasi_lng)
  if (nilai.kecamatan) formData.append('kecamatan', nilai.kecamatan)
  if (foto.value) formData.append('foto', foto.value)
  emit('kirim', formData)
})
</script>

<template>
  <form class="grid gap-6 lg:grid-cols-5" novalidate @submit.prevent="onSubmit">
    <div class="space-y-6 lg:col-span-3">
      <section class="card p-5 sm:p-6">
        <h2 class="text-base font-extrabold text-ink">1. Jenis kerusakan</h2>
        <p class="mb-4 text-sm text-ink-500">Pilih yang paling sesuai dengan kondisi di lapangan.</p>

        <div class="grid gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Jenis kerusakan">
          <label
            v-for="item in JENIS_KERUSAKAN"
            :key="item.nama"
            class="flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors"
            :class="jenis === item.nama ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-100' : 'border-line bg-white hover:border-brand-200'"
          >
            <input v-model="jenis" type="radio" name="jenis" :value="item.nama" class="mt-1 accent-brand-800" />
            <span>
              <span class="block text-sm font-bold text-ink">{{ item.nama }}</span>
              <span class="block text-xs text-ink-500">{{ item.keterangan }}</span>
            </span>
          </label>
        </div>
        <p v-if="galatJenis" class="field-error">{{ galatJenis }}</p>
      </section>

      <section class="card p-5 sm:p-6">
        <h2 class="text-base font-extrabold text-ink">2. Deskripsi dan foto</h2>
        <p class="mb-4 text-sm text-ink-500">Foto yang jelas membantu admin memverifikasi laporan lebih cepat.</p>

        <label for="deskripsi" class="label">Deskripsi kerusakan</label>
        <textarea
          id="deskripsi"
          v-model="deskripsi"
          rows="4"
          class="input"
          :class="galatDeskripsi ? 'input-error' : ''"
          placeholder="Contoh: Lubang sedalam kurang lebih 15 cm di lajur kiri, dekat pertigaan, berbahaya bagi pengendara motor."
        />
        <div class="mt-1 flex justify-between">
          <p v-if="galatDeskripsi" class="field-error !mt-0">{{ galatDeskripsi }}</p>
          <span v-else />
          <span class="text-xs text-ink-400 tabular-nums">{{ (deskripsi || '').length }}/1000</span>
        </div>

        <p class="label mt-4">Foto kerusakan <span class="font-normal text-ink-500">(disarankan)</span></p>
        <BerkasUpload v-model="foto" id-input="foto-laporan" />
      </section>
    </div>

    <div class="space-y-6 lg:col-span-2">
      <section class="card p-5 sm:p-6">
        <h2 class="text-base font-extrabold text-ink">3. Lokasi kerusakan</h2>
        <p class="mb-4 text-sm text-ink-500">Tandai titik tepat di peta agar petugas mudah menemukannya.</p>

        <PetaLaporan
          mode="pilih"
          tinggi="h-80"
          :titik-awal="TITIK_PUSAT_PEKANBARU"
          :titik-terpilih="titikTerpilih"
          :zoom-awal="13"
          tombol-lokasi-saya
          @pilih-lokasi="saatLokasiDipilih"
        />

        <div v-if="titikTerpilih" class="mt-3 rounded-xl bg-brand-50 px-3.5 py-3 text-sm">
          <p class="flex items-center gap-1.5 font-semibold text-brand-800">
            <IkonSvg nama="map-pin" :ukuran="15" /> Titik lokasi tersimpan
          </p>
          <p class="mt-0.5 text-xs text-ink-600 tabular-nums">{{ titikTerpilih.lat }}, {{ titikTerpilih.lng }}</p>
          <p v-if="mencariAlamat" class="mt-1 text-xs text-ink-500">Mencari nama jalan…</p>
          <p v-else-if="alamat" class="mt-1 text-xs text-ink-600">{{ alamat }}</p>
        </div>
        <p v-if="galatLokasi && !titikTerpilih" class="field-error">{{ galatLokasi }}</p>

        <label for="kecamatan" class="label mt-4">Kecamatan</label>
        <select id="kecamatan" v-model="kecamatan" class="input" @change="kecamatanManual = true">
          <option value="">Pilih kecamatan (opsional)</option>
          <option v-for="nama in KECAMATAN_PEKANBARU" :key="nama" :value="nama">{{ nama }}</option>
        </select>
        <p class="field-hint">Terisi otomatis bila terdeteksi dari titik peta, dan tetap bisa Anda ubah.</p>
      </section>

      <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="sedangKirim">
        <IkonSvg v-if="!sedangKirim" nama="send" :ukuran="18" />
        {{ sedangKirim ? 'Mengirim laporan…' : 'Kirim laporan' }}
      </button>
    </div>
  </form>
</template>

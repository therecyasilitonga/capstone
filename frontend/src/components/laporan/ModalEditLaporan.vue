<script setup>
import { ref, watch, computed } from 'vue'
import { JENIS_KERUSAKAN, KECAMATAN_PEKANBARU, TITIK_PUSAT_PEKANBARU } from '@/utils/konstanta'
import { useLaporanStore } from '@/store/laporanStore'
import { useToast } from '@/composables/useToast'
import { pesanGalat, urlFile } from '@/utils/berkas'
import petaService from '@/services/petaService'
import ModalComponent from '@/components/common/ModalComponent.vue'
import PetaLaporan from '@/components/laporan/PetaLaporan.vue'
import BerkasUpload from '@/components/laporan/BerkasUpload.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'

const props = defineProps({
  tampil: { type: Boolean, default: false },
  laporan: { type: Object, default: null },
})

const emit = defineEmits(['tutup', 'tersimpan'])

const laporanStore = useLaporanStore()
const toast = useToast()

const jenis = ref('')
const deskripsi = ref('')
const kecamatan = ref('')
const lat = ref(null)
const lng = ref(null)
const fotoBaru = ref(null)

const sedangSimpan = ref(false)
const pesanError = ref('')
const mencariAlamat = ref(false)
const alamatDeteksi = ref('')

const titikTerpilih = computed(() => {
  if (lat.value !== null && lng.value !== null && Number.isFinite(lat.value)) {
    return { lat: Number(lat.value), lng: Number(lng.value) }
  }
  return null
})

watch(
  () => props.laporan,
  (lap) => {
    if (lap) {
      jenis.value = lap.jenis_kerusakan || ''
      deskripsi.value = lap.deskripsi || ''
      kecamatan.value = lap.kecamatan || ''
      lat.value = lap.lokasi_lat ? Number(lap.lokasi_lat) : null
      lng.value = lap.lokasi_lng ? Number(lap.lokasi_lng) : null
      fotoBaru.value = null
      pesanError.value = ''
      alamatDeteksi.value = ''
    }
  },
  { immediate: true }
)

async function saatLokasiDipilih({ lat: lintang, lng: bujur }) {
  lat.value = Number(lintang.toFixed(6))
  lng.value = Number(bujur.toFixed(6))
  mencariAlamat.value = true
  alamatDeteksi.value = ''
  const hasil = await petaService.cariAlamatDariKoordinat(lintang, bujur)
  mencariAlamat.value = false
  if (hasil) {
    alamatDeteksi.value = hasil.alamat || ''
    if (hasil.kecamatan && !kecamatan.value) {
      kecamatan.value = hasil.kecamatan
    }
  }
}

async function simpan() {
  pesanError.value = ''

  if (!jenis.value) {
    pesanError.value = 'Pilih jenis kerusakan'
    return
  }

  if (!deskripsi.value || deskripsi.value.trim().length < 10) {
    pesanError.value = 'Deskripsi minimal 10 karakter'
    return
  }

  if (lat.value === null || lng.value === null) {
    pesanError.value = 'Tentukan titik lokasi pada peta'
    return
  }

  sedangSimpan.value = true
  try {
    const formData = new FormData()
    formData.append('jenis_kerusakan', jenis.value)
    formData.append('deskripsi', deskripsi.value.trim())
    formData.append('kecamatan', kecamatan.value || '')
    formData.append('lokasi_lat', lat.value)
    formData.append('lokasi_lng', lng.value)
    if (fotoBaru.value) {
      formData.append('foto', fotoBaru.value)
    }

    const hasil = await laporanStore.perbaruiLaporan(props.laporan.id, formData)
    toast.sukses('Laporan berhasil diperbarui')
    emit('tersimpan', hasil)
    emit('tutup')
  } catch (error) {
    pesanError.value = pesanGalat(error, 'Gagal memperbarui laporan')
    toast.gagal(pesanError.value)
  } finally {
    sedangSimpan.value = false
  }
}
</script>

<template>
  <ModalComponent :tampil="tampil" judul="Edit Laporan Kerusakan" ukuran="lg" @tutup="emit('tutup')">
    <div v-if="pesanError" class="mb-4 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">
      <IkonSvg nama="alert-triangle" :ukuran="18" class="text-rose-600" />
      {{ pesanError }}
    </div>

    <form class="space-y-5" @submit.prevent="simpan">
      <!-- 1. Jenis Kerusakan -->
      <div>
        <label class="label">Jenis Kerusakan</label>
        <div class="grid gap-2 sm:grid-cols-2">
          <label
            v-for="item in JENIS_KERUSAKAN"
            :key="item.nama"
            class="flex cursor-pointer items-start gap-2.5 rounded-xl border p-3 text-sm transition-colors"
            :class="jenis === item.nama ? 'border-brand-600 bg-brand-50 font-bold text-brand-900 ring-1 ring-brand-300' : 'border-line hover:border-brand-200'"
          >
            <input v-model="jenis" type="radio" name="jenis_edit" :value="item.nama" class="mt-0.5 accent-brand-800" />
            <div>
              <p class="leading-tight">{{ item.nama }}</p>
              <p class="text-xs font-normal text-ink-500">{{ item.keterangan }}</p>
            </div>
          </label>
        </div>
      </div>

      <!-- 2. Deskripsi -->
      <div>
        <label for="deskripsi-edit" class="label">Deskripsi Kerusakan</label>
        <textarea
          id="deskripsi-edit"
          v-model="deskripsi"
          rows="3"
          class="input"
          placeholder="Jelaskan kondisi kerusakan sedetail mungkin..."
          required
        ></textarea>
        <p class="mt-1 text-right text-xs text-ink-400 tabular-nums">{{ (deskripsi || '').length }}/1000</p>
      </div>

      <!-- 3. Foto -->
      <div>
        <label class="label">Foto Kerusakan</label>
        <div v-if="laporan?.foto_url && !fotoBaru" class="mb-3 flex items-center gap-3 rounded-xl border border-line bg-canvas p-2.5">
          <img :src="urlFile(laporan.foto_url)" alt="Foto saat ini" class="h-14 w-14 rounded-lg object-cover border" />
          <div class="min-w-0 flex-1 text-xs">
            <p class="font-semibold text-ink">Foto saat ini tersimpan</p>
            <p class="text-ink-500">Unggah foto baru di bawah jika ingin mengganti.</p>
          </div>
        </div>
        <BerkasUpload v-model="fotoBaru" id-input="foto-edit" petunjuk="Klik atau tarik foto baru untuk mengganti foto lama" />
      </div>

      <!-- 4. Lokasi & Peta -->
      <div>
        <label class="label">Lokasi Kerusakan (Klik peta untuk mengubah titik)</label>
        <PetaLaporan
          mode="pilih"
          tinggi="h-56"
          :titik-awal="titikTerpilih || TITIK_PUSAT_PEKANBARU"
          :titik-terpilih="titikTerpilih"
          :zoom-awal="15"
          tombol-lokasi-saya
          @pilih-lokasi="saatLokasiDipilih"
        />

        <div v-if="titikTerpilih" class="mt-2.5 rounded-xl bg-brand-50 p-2.5 text-xs">
          <p class="flex items-center gap-1 font-semibold text-brand-800">
            <IkonSvg nama="map-pin" :ukuran="14" /> Titik koordinat: {{ titikTerpilih.lat }}, {{ titikTerpilih.lng }}
          </p>
          <p v-if="mencariAlamat" class="mt-0.5 text-ink-500">Mencari alamat jalan…</p>
          <p v-else-if="alamatDeteksi" class="mt-0.5 text-ink-600">{{ alamatDeteksi }}</p>
        </div>

        <label for="kecamatan-edit" class="label mt-3">Kecamatan</label>
        <select id="kecamatan-edit" v-model="kecamatan" class="input">
          <option value="">Pilih kecamatan</option>
          <option v-for="nama in KECAMATAN_PEKANBARU" :key="nama" :value="nama">{{ nama }}</option>
        </select>
      </div>
    </form>

    <template #footer>
      <button type="button" class="btn btn-outline" :disabled="sedangSimpan" @click="emit('tutup')">
        Batal
      </button>
      <button type="button" class="btn btn-primary" :disabled="sedangSimpan" @click="simpan">
        <IkonSvg v-if="!sedangSimpan" nama="check" :ukuran="16" />
        <span v-if="sedangSimpan" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2"></span>
        {{ sedangSimpan ? 'Menyimpan…' : 'Simpan Perubahan' }}
      </button>
    </template>
  </ModalComponent>
</template>

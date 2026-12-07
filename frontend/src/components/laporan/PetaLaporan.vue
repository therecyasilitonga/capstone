<script setup>
import { ref, computed, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import L from 'leaflet'
import { LMap, LTileLayer, LMarker, LTooltip } from '@vue-leaflet/vue-leaflet'
import { STATUS_META, PRIORITAS_META, TITIK_PUSAT_PEKANBARU } from '@/utils/konstanta'
import IkonSvg from '@/components/common/IkonSvg.vue'

const props = defineProps({
  mode: { type: String, default: 'lihat' }, // 'lihat' atau 'pilih'
  titikAwal: { type: Object, default: () => ({ ...TITIK_PUSAT_PEKANBARU }) },
  titikTerpilih: { type: Object, default: null },
  daftarTitik: { type: Array, default: () => [] },
  warnaBerdasarkan: { type: String, default: 'status' }, // 'status' atau 'prioritas'
  tinggi: { type: String, default: 'h-72' },
  zoomAwal: { type: Number, default: 13 },
  fokus: { type: Object, default: null }, // { lat, lng, id } untuk memindahkan tampilan
  sesuaikanBatas: { type: Boolean, default: false },
  legenda: { type: Boolean, default: false },
  tombolLokasiSaya: { type: Boolean, default: false },
})

const emit = defineEmits(['pilih-lokasi', 'klik-titik'])

const peta = ref(null)
const pembungkus = ref(null)
const pusat = ref([props.titikAwal.lat, props.titikAwal.lng])
const zoom = ref(props.zoomAwal)
const penanda = ref(props.titikTerpilih ? { ...props.titikTerpilih } : null)
const mencariLokasi = ref(false)
const galatLokasi = ref('')

// Ikon dibuat dari SVG sendiri karena ikon bawaan Leaflet tidak ikut ter-bundle oleh Vite
const cacheIkon = new Map()
function ikon(warna, besar = false) {
  const kunci = `${warna}-${besar}`
  if (!cacheIkon.has(kunci)) {
    const skala = besar ? 1.25 : 1
    cacheIkon.set(
      kunci,
      L.divIcon({
        className: 'pin-wrap',
        html: `<svg width="${30 * skala}" height="${40 * skala}" viewBox="0 0 30 40" xmlns="http://www.w3.org/2000/svg"><path d="M15 39C15 39 28 25.5 28 14.5C28 7 22.2 1 15 1C7.8 1 2 7 2 14.5C2 25.5 15 39 15 39Z" fill="${warna}" stroke="white" stroke-width="2"/><circle cx="15" cy="14.5" r="5" fill="white"/></svg>`,
        iconSize: [30 * skala, 40 * skala],
        iconAnchor: [15 * skala, 38 * skala],
        tooltipAnchor: [14 * skala, -24 * skala],
      })
    )
  }
  return cacheIkon.get(kunci)
}

function warnaTitik(titik) {
  if (props.warnaBerdasarkan === 'prioritas') return PRIORITAS_META[titik.prioritas]?.warna || '#64748B'
  return STATUS_META[titik.status]?.warna || '#64748B'
}

// Koordinat dari database kadang berupa string (kolom DECIMAL), jadi dinormalkan menjadi angka
const titikValid = computed(() =>
  props.daftarTitik
    .map((titik) => ({ ...titik, lokasi_lat: Number(titik.lokasi_lat), lokasi_lng: Number(titik.lokasi_lng) }))
    .filter((titik) => Number.isFinite(titik.lokasi_lat) && Number.isFinite(titik.lokasi_lng))
)

const itemLegenda = computed(() => {
  const sumber = props.warnaBerdasarkan === 'prioritas' ? PRIORITAS_META : STATUS_META
  const dipakai = new Set(titikValid.value.map((titik) => (props.warnaBerdasarkan === 'prioritas' ? titik.prioritas : titik.status)))
  return Object.entries(sumber)
    .filter(([kunci]) => dipakai.has(kunci))
    .map(([kunci, meta]) => ({ kunci, label: meta.singkat || meta.label, warna: meta.warna }))
})

function objekPeta() {
  return peta.value?.leafletObject
}

function sesuaikan() {
  const map = objekPeta()
  if (!map || !props.sesuaikanBatas || titikValid.value.length === 0) return
  const batas = L.latLngBounds(titikValid.value.map((titik) => [titik.lokasi_lat, titik.lokasi_lng]))
  map.fitBounds(batas, { padding: [40, 40], maxZoom: 15 })
}

function klikPeta(event) {
  if (props.mode !== 'pilih') return
  const { lat, lng } = event.latlng
  penanda.value = { lat, lng }
  emit('pilih-lokasi', { lat, lng })
}

function selesaiGeser(event) {
  const { lat, lng } = event.target.getLatLng()
  penanda.value = { lat, lng }
  emit('pilih-lokasi', { lat, lng })
}

function gunakanLokasiSaya() {
  galatLokasi.value = ''
  if (!navigator.geolocation) {
    galatLokasi.value = 'Peramban Anda tidak mendukung pencarian lokasi'
    return
  }
  mencariLokasi.value = true
  navigator.geolocation.getCurrentPosition(
    (posisi) => {
      mencariLokasi.value = false
      const { latitude: lat, longitude: lng } = posisi.coords
      penanda.value = { lat, lng }
      pusat.value = [lat, lng]
      zoom.value = 17
      emit('pilih-lokasi', { lat, lng })
    },
    () => {
      mencariLokasi.value = false
      galatLokasi.value = 'Lokasi tidak dapat diakses. Izinkan akses lokasi atau tandai titik langsung di peta.'
    },
    { enableHighAccuracy: true, timeout: 10000 }
  )
}

function siapkan(map) {
  // ukuran kontainer sering belum final saat peta dibuat (misalnya di dalam panel geser)
  setTimeout(() => {
    map.invalidateSize()
    sesuaikan()
  }, 280)
}

watch(() => props.fokus, (nilai) => {
  const map = objekPeta()
  if (nilai && map) map.flyTo([nilai.lat, nilai.lng], Math.max(map.getZoom(), 16), { duration: 0.6 })
})

watch(() => props.titikTerpilih, (nilai) => {
  penanda.value = nilai ? { ...nilai } : null
  if (nilai) pusat.value = [nilai.lat, nilai.lng]
})

watch(() => props.titikAwal, (nilai) => {
  pusat.value = [nilai.lat, nilai.lng]
})

watch(() => props.daftarTitik, () => nextTick(sesuaikan))

let pengamat = null
onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && pembungkus.value) {
    pengamat = new ResizeObserver(() => objekPeta()?.invalidateSize())
    pengamat.observe(pembungkus.value)
  }
})
onBeforeUnmount(() => pengamat?.disconnect())
</script>

<template>
  <div>
    <div ref="pembungkus" class="relative isolate overflow-hidden rounded-xl border border-line" :class="tinggi">
      <LMap
        ref="peta"
        :zoom="zoom"
        :center="pusat"
        :options="{ zoomControl: true }"
        class="h-full w-full"
        @ready="siapkan"
        @click="klikPeta"
      >
        <LTileLayer
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          attribution="&copy; kontributor OpenStreetMap"
          layer-type="base"
          name="OpenStreetMap"
        />

        <LMarker
          v-if="mode === 'pilih' && penanda"
          :lat-lng="[penanda.lat, penanda.lng]"
          :icon="ikon('#E11D48', true)"
          :draggable="true"
          @moveend="selesaiGeser"
        />

        <LMarker
          v-for="titik in titikValid"
          :key="titik.id"
          :lat-lng="[titik.lokasi_lat, titik.lokasi_lng]"
          :icon="ikon(warnaTitik(titik), fokus?.id === titik.id)"
          @click="emit('klik-titik', titik)"
        >
          <LTooltip>
            <span class="font-semibold">#{{ titik.id }} {{ titik.jenis_kerusakan }}</span>
          </LTooltip>
        </LMarker>
      </LMap>

      <div
        v-if="legenda && itemLegenda.length"
        class="absolute bottom-3 left-3 z-[1000] rounded-xl border border-line bg-white/95 px-3 py-2 shadow-card"
      >
        <ul class="space-y-1">
          <li v-for="item in itemLegenda" :key="item.kunci" class="flex items-center gap-2 text-xs font-medium text-ink-600">
            <span class="h-2.5 w-2.5 rounded-full" :style="{ background: item.warna }" />
            {{ item.label }}
          </li>
        </ul>
      </div>

      <button
        v-if="mode === 'pilih' && tombolLokasiSaya"
        type="button"
        class="btn btn-primary btn-sm absolute right-3 top-3 z-[1000] shadow-card"
        :disabled="mencariLokasi"
        @click="gunakanLokasiSaya"
      >
        <IkonSvg nama="locate" :ukuran="15" />
        {{ mencariLokasi ? 'Mencari…' : 'Gunakan lokasi saya' }}
      </button>
    </div>

    <p v-if="galatLokasi" class="field-error">{{ galatLokasi }}</p>
    <p v-else-if="mode === 'pilih'" class="field-hint">
      Klik peta untuk menandai titik kerusakan. Penanda dapat digeser untuk menyesuaikan posisi.
    </p>
  </div>
</template>

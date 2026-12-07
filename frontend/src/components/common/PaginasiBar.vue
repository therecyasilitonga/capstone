<script setup>
import { computed } from 'vue'
import IkonSvg from './IkonSvg.vue'

const props = defineProps({
  total: { type: Number, required: true },
  perHalaman: { type: Number, default: 10 },
  halaman: { type: Number, default: 1 },
})
const emit = defineEmits(['update:halaman'])

const jumlahHalaman = computed(() => Math.max(1, Math.ceil(props.total / props.perHalaman)))
const awal = computed(() => (props.total === 0 ? 0 : (props.halaman - 1) * props.perHalaman + 1))
const akhir = computed(() => Math.min(props.halaman * props.perHalaman, props.total))

const daftarHalaman = computed(() => {
  const total = jumlahHalaman.value
  const mulai = Math.max(1, Math.min(props.halaman - 2, total - 4))
  const selesai = Math.min(total, mulai + 4)
  const hasil = []
  for (let i = mulai; i <= selesai; i += 1) hasil.push(i)
  return hasil
})

function pindah(nilai) {
  if (nilai >= 1 && nilai <= jumlahHalaman.value && nilai !== props.halaman) emit('update:halaman', nilai)
}
</script>

<template>
  <div v-if="total > 0" class="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 sm:flex-row">
    <p class="text-sm text-ink-500">
      Menampilkan <span class="font-semibold text-ink tabular-nums">{{ awal }}–{{ akhir }}</span> dari
      <span class="font-semibold text-ink tabular-nums">{{ total }}</span> laporan
    </p>
    <div v-if="jumlahHalaman > 1" class="flex items-center gap-1">
      <button class="btn btn-ghost btn-sm !px-2" :disabled="halaman === 1" aria-label="Halaman sebelumnya" @click="pindah(halaman - 1)">
        <IkonSvg nama="chevron-left" :ukuran="16" />
      </button>
      <button
        v-for="nomor in daftarHalaman"
        :key="nomor"
        class="btn btn-sm min-w-8 !px-2 tabular-nums"
        :class="nomor === halaman ? 'btn-primary' : 'btn-ghost'"
        :aria-current="nomor === halaman ? 'page' : undefined"
        @click="pindah(nomor)"
      >
        {{ nomor }}
      </button>
      <button class="btn btn-ghost btn-sm !px-2" :disabled="halaman === jumlahHalaman" aria-label="Halaman berikutnya" @click="pindah(halaman + 1)">
        <IkonSvg nama="chevron-right" :ukuran="16" />
      </button>
    </div>
  </div>
</template>

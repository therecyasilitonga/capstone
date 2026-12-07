<script setup>
import { formatRelatif } from '@/utils/formatTanggal'
import { urlFile } from '@/utils/berkas'
import IkonSvg from '@/components/common/IkonSvg.vue'
import StatusBadge from './StatusBadge.vue'
import PrioritasBadge from './PrioritasBadge.vue'

defineProps({
  laporan: { type: Object, required: true },
  tampilPelapor: { type: Boolean, default: false },
  tampilPrioritas: { type: Boolean, default: true },
})
const emit = defineEmits(['klik'])
</script>

<template>
  <div
    class="card flex cursor-pointer gap-4 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/30"
    role="button"
    tabindex="0"
    @click="emit('klik', laporan)"
    @keydown.enter="emit('klik', laporan)"
  >
    <div class="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-brand-50">
      <img v-if="laporan.foto_url" :src="urlFile(laporan.foto_url)" alt="" class="h-full w-full object-cover" loading="lazy" />
      <div v-else class="flex h-full w-full items-center justify-center text-brand-300">
        <IkonSvg nama="image" :ukuran="26" />
      </div>
    </div>

    <div class="min-w-0 flex-1">
      <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <h3 class="truncate text-sm font-extrabold text-ink">{{ laporan.jenis_kerusakan || 'Tanpa kategori' }}</h3>
        <StatusBadge :status="laporan.status" />
      </div>
      <p class="mt-1 line-clamp-2 text-sm text-ink-600">{{ laporan.deskripsi }}</p>
      <div class="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-500">
        <span class="font-semibold tabular-nums">#{{ laporan.id }}</span>
        <span class="inline-flex items-center gap-1">
          <IkonSvg nama="map-pin" :ukuran="13" />
          {{ laporan.kecamatan || 'Kecamatan belum diisi' }}
        </span>
        <span>{{ formatRelatif(laporan.created_at) }}</span>
        <span v-if="tampilPelapor && laporan.pelapor">oleh {{ laporan.pelapor.nama }}</span>
        <PrioritasBadge v-if="tampilPrioritas && laporan.prioritas === 'tinggi'" prioritas="tinggi" />
      </div>
    </div>
  </div>
</template>

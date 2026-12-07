<script setup>
import { computed } from 'vue'
import { STATUS_META, ROLE_META } from '@/utils/konstanta'
import { formatTanggalWaktu } from '@/utils/formatTanggal'

const props = defineProps({
  riwayat: { type: Array, default: () => [] },
})

// Kejadian terbaru ditampilkan paling atas
const urut = computed(() => [...props.riwayat].reverse())
</script>

<template>
  <ol v-if="urut.length" class="relative space-y-5 border-l-2 border-brand-100 pl-6">
    <li v-for="(item, indeks) in urut" :key="item.id" class="relative">
      <span
        class="absolute -left-[31px] top-0.5 flex h-4 w-4 items-center justify-center rounded-full ring-4 ring-white"
        :class="STATUS_META[item.status_baru]?.titik || 'bg-slate-400'"
      />
      <p class="text-sm font-bold text-ink">
        {{ STATUS_META[item.status_baru]?.label || item.status_baru }}
        <span v-if="indeks === 0" class="ml-1 rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-bold text-brand-800">Terkini</span>
      </p>
      <p class="text-xs text-ink-500">
        {{ formatTanggalWaktu(item.created_at) }}
        <template v-if="item.pengubah">
          · {{ item.pengubah.nama }} ({{ ROLE_META[item.pengubah.role]?.singkat }})
        </template>
      </p>
      <p v-if="item.catatan" class="mt-1.5 rounded-lg bg-canvas px-3 py-2 text-sm text-ink-600">{{ item.catatan }}</p>
    </li>
  </ol>
  <p v-else class="text-sm text-ink-500">Belum ada riwayat perubahan status.</p>
</template>

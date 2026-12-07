<script setup>
import { computed } from 'vue'
import EmptyState from '@/components/common/EmptyState.vue'

const props = defineProps({
  data: { type: Array, default: () => [] },
})

const baris = computed(() =>
  props.data.map((item) => ({
    ...item,
    persen: item.jumlah_laporan ? Math.round((item.jumlah_selesai / item.jumlah_laporan) * 100) : 0,
  }))
)
</script>

<template>
  <div class="overflow-x-auto">
    <table v-if="baris.length" class="tabel">
      <thead>
        <tr>
          <th>Kecamatan</th>
          <th class="text-right">Laporan</th>
          <th class="text-right">Selesai</th>
          <th class="min-w-36">Tingkat penyelesaian</th>
          <th class="text-right">Rata-rata</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="item in baris" :key="item.kecamatan">
          <td class="font-semibold text-ink">{{ item.kecamatan }}</td>
          <td class="text-right tabular-nums">{{ item.jumlah_laporan }}</td>
          <td class="text-right tabular-nums">{{ item.jumlah_selesai }}</td>
          <td>
            <div class="flex items-center gap-2">
              <div class="h-2 flex-1 overflow-hidden rounded-full bg-brand-100">
                <div class="h-full rounded-full bg-emerald-500" :style="{ width: `${item.persen}%` }" />
              </div>
              <span class="w-9 text-right text-xs font-semibold text-ink-600 tabular-nums">{{ item.persen }}%</span>
            </div>
          </td>
          <td class="text-right text-ink-600 tabular-nums">
            {{ item.jumlah_selesai ? `${item.rata_rata_hari} hari` : '-' }}
          </td>
        </tr>
      </tbody>
    </table>
    <EmptyState v-else ikon="file-text" judul="Belum ada data laporan" deskripsi="Rekap akan muncul setelah ada laporan masuk." />
  </div>
</template>

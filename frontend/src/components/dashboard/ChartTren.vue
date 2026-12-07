<script setup>
import { computed } from 'vue'
import { Line } from 'vue-chartjs'
import { WARNA_GRID, WARNA_MEREK } from './chartSetup'
import { formatBulanTahun } from '@/utils/formatTanggal'

const props = defineProps({
  tren: { type: Array, default: () => [] },
})

const chartData = computed(() => ({
  labels: props.tren.map((item) => formatBulanTahun(item.bulan)),
  datasets: [
    {
      label: 'Laporan masuk',
      data: props.tren.map((item) => item.masuk),
      borderColor: WARNA_MEREK,
      backgroundColor: 'rgba(48, 29, 110, 0.08)',
      fill: true,
      tension: 0.35,
      pointRadius: 4,
      pointBackgroundColor: WARNA_MEREK,
      borderWidth: 2.5,
    },
    {
      label: 'Selesai diperbaiki',
      data: props.tren.map((item) => item.selesai),
      borderColor: '#16a34a',
      backgroundColor: 'transparent',
      tension: 0.35,
      pointRadius: 4,
      pointBackgroundColor: '#16a34a',
      borderWidth: 2.5,
    },
  ],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, boxWidth: 8, padding: 18 } } },
  scales: {
    y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: WARNA_GRID }, border: { display: false } },
    x: { grid: { display: false }, border: { display: false } },
  },
}
</script>

<template>
  <Line :data="chartData" :options="chartOptions" />
</template>

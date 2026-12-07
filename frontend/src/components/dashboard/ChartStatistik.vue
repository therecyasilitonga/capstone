<script setup>
import { computed } from 'vue'
import { Bar } from 'vue-chartjs'
import { WARNA_GRID, WARNA_MEREK } from './chartSetup'

const props = defineProps({
  labels: { type: Array, default: () => [] },
  data: { type: Array, default: () => [] },
  judul: { type: String, default: 'Jumlah laporan' },
  horizontal: { type: Boolean, default: false },
  warna: { type: [String, Array], default: WARNA_MEREK },
})

// computed agar grafik ikut diperbarui saat data dari API selesai dimuat
const chartData = computed(() => ({
  labels: props.labels,
  datasets: [
    {
      label: props.judul,
      data: props.data,
      backgroundColor: props.warna,
      borderRadius: 6,
      maxBarThickness: props.horizontal ? 18 : 36,
    },
  ],
}))

const chartOptions = computed(() => ({
  indexAxis: props.horizontal ? 'y' : 'x',
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false } },
  scales: {
    [props.horizontal ? 'x' : 'y']: {
      beginAtZero: true,
      ticks: { precision: 0 },
      grid: { color: WARNA_GRID },
      border: { display: false },
    },
    [props.horizontal ? 'y' : 'x']: { grid: { display: false }, border: { display: false } },
  },
}))
</script>

<template>
  <Bar :data="chartData" :options="chartOptions" />
</template>

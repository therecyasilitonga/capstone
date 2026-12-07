<script setup>
import { computed } from 'vue'
import { Doughnut } from 'vue-chartjs'
import './chartSetup'

const props = defineProps({
  labels: { type: Array, default: () => [] },
  data: { type: Array, default: () => [] },
  warna: { type: Array, default: () => [] },
})

const chartData = computed(() => ({
  labels: props.labels,
  datasets: [{ data: props.data, backgroundColor: props.warna, borderColor: '#ffffff', borderWidth: 3, hoverOffset: 4 }],
}))

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: '68%',
  plugins: { legend: { display: false } },
}
</script>

<template>
  <Doughnut :data="chartData" :options="chartOptions" />
</template>

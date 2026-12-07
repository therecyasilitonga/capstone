<script setup>
import { ref } from 'vue'

const props = defineProps({
  modelValue: { type: Number, default: 0 },
  readonly: { type: Boolean, default: false },
  ukuran: { type: Number, default: 22 },
})
const emit = defineEmits(['update:modelValue'])

const sorot = ref(0)
const LABEL = ['', 'Sangat kurang', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']

function pilih(nilai) {
  if (!props.readonly) emit('update:modelValue', nilai)
}
</script>

<template>
  <div class="inline-flex items-center gap-0.5" :aria-label="`Penilaian ${modelValue} dari 5`">
    <button
      v-for="n in 5"
      :key="n"
      type="button"
      class="rounded p-0.5 transition-transform"
      :class="readonly ? 'cursor-default' : 'hover:scale-110'"
      :disabled="readonly"
      :aria-label="`${n} bintang: ${LABEL[n]}`"
      @mouseenter="!readonly && (sorot = n)"
      @mouseleave="sorot = 0"
      @click="pilih(n)"
    >
      <svg :width="ukuran" :height="ukuran" viewBox="0 0 24 24" stroke-width="1.6" stroke-linejoin="round"
        :fill="n <= (sorot || modelValue) ? '#FFC412' : 'none'"
        :stroke="n <= (sorot || modelValue) ? '#D9A200' : '#B7ABE3'">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
      </svg>
    </button>
  </div>
</template>

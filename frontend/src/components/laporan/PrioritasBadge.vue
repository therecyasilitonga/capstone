<script setup>
import { computed } from 'vue'
import { PRIORITAS_META } from '@/utils/konstanta'

const props = defineProps({
  prioritas: { type: String, required: true },
})

const meta = computed(() => PRIORITAS_META[props.prioritas] || PRIORITAS_META.sedang)
</script>

<template>
  <span
    class="inline-flex items-center whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset"
    :class="meta.badge"
  >
    {{ meta.label }}
  </span>
</template>

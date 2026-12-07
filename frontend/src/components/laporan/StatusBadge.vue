<script setup>
import { computed } from 'vue'
import { STATUS_META } from '@/utils/konstanta'

const props = defineProps({
  status: { type: String, required: true },
})

const meta = computed(
  () => STATUS_META[props.status] || { label: props.status, badge: 'bg-slate-100 text-slate-700 ring-slate-200', titik: 'bg-slate-400' }
)
</script>

<template>
  <span
    class="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset"
    :class="meta.badge"
  >
    <span class="h-1.5 w-1.5 rounded-full" :class="meta.titik" />
    {{ meta.label }}
  </span>
</template>

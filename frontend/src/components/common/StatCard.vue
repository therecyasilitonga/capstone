<script setup>
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import IkonSvg from './IkonSvg.vue'

const props = defineProps({
  label: { type: String, required: true },
  nilai: { type: [Number, String], default: 0 },
  ikon: { type: String, default: 'file-text' },
  nada: { type: String, default: 'brand' },
  hint: { type: String, default: '' },
  to: { type: [String, Object], default: null },
  memuat: { type: Boolean, default: false },
})

const NADA = {
  brand: 'bg-brand-100 text-brand-800',
  gold: 'bg-gold-100 text-gold-800',
  sky: 'bg-sky-100 text-sky-700',
  emerald: 'bg-emerald-100 text-emerald-700',
  rose: 'bg-rose-100 text-rose-700',
  violet: 'bg-violet-100 text-violet-700',
  orange: 'bg-orange-100 text-orange-700',
  slate: 'bg-slate-100 text-slate-600',
}
const kelasIkon = computed(() => NADA[props.nada] || NADA.brand)
const komponen = computed(() => (props.to ? RouterLink : 'div'))
</script>

<template>
  <component
    :is="komponen"
    :to="to || undefined"
    class="card flex items-start gap-4 p-5"
    :class="to ? 'transition-colors hover:border-brand-200 hover:bg-brand-50/40' : ''"
  >
    <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl" :class="kelasIkon">
      <IkonSvg :nama="ikon" :ukuran="22" />
    </div>
    <div class="min-w-0 flex-1">
      <p class="text-sm font-medium text-ink-500">{{ label }}</p>
      <div v-if="memuat" class="skeleton mt-2 h-8 w-16" />
      <p v-else class="mt-0.5 text-3xl font-extrabold leading-tight text-ink tabular-nums">{{ nilai }}</p>
      <p v-if="hint && !memuat" class="mt-1 text-xs leading-snug text-ink-500">{{ hint }}</p>
    </div>
  </component>
</template>

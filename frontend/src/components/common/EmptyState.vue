<script setup>
import IkonSvg from './IkonSvg.vue'

defineProps({
  ikon: { type: String, default: 'inbox' },
  judul: { type: String, required: true },
  deskripsi: { type: String, default: '' },
  nada: { type: String, default: 'brand' },
})
</script>

<template>
  <div class="flex flex-col items-center px-6 py-12 text-center">
    <div
      class="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl"
      :class="nada === 'rose' ? 'bg-rose-50 text-rose-600' : 'bg-brand-50 text-brand-600'"
    >
      <IkonSvg :nama="ikon" :ukuran="26" />
    </div>
    <h3 class="text-base font-extrabold text-ink">{{ judul }}</h3>
    <p v-if="deskripsi" class="mt-1 max-w-sm text-sm text-ink-500">{{ deskripsi }}</p>
    <div v-if="$slots.default" class="mt-5 flex flex-wrap justify-center gap-2">
      <slot />
    </div>
  </div>
</template>

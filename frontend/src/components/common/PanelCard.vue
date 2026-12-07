<script setup>
defineProps({
  judul: { type: String, required: true },
  deskripsi: { type: String, default: '' },
  tanpaPadding: { type: Boolean, default: false },
})
</script>

<template>
  <section class="card flex min-w-0 flex-col">
    <header class="flex items-start justify-between gap-3 px-5 pb-3 pt-5">
      <div class="min-w-0">
        <h3 class="text-base font-extrabold text-ink">{{ judul }}</h3>
        <p v-if="deskripsi" class="mt-0.5 text-sm text-ink-500">{{ deskripsi }}</p>
      </div>
      <div v-if="$slots.aksi" class="shrink-0"><slot name="aksi" /></div>
    </header>
    <div class="flex-1" :class="tanpaPadding ? '' : 'px-5 pb-5'">
      <slot />
    </div>
  </section>
</template>

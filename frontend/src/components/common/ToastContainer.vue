<script setup>
import { useUiStore } from '@/store/uiStore'
import IkonSvg from './IkonSvg.vue'

const uiStore = useUiStore()

const GAYA = {
  sukses: { ikon: 'check-circle', kelas: 'text-emerald-600' },
  gagal: { ikon: 'alert-triangle', kelas: 'text-rose-600' },
  info: { ikon: 'info', kelas: 'text-brand-600' },
}
</script>

<template>
  <Teleport to="body">
    <div
      class="pointer-events-none fixed inset-x-4 bottom-4 z-[3000] flex flex-col items-center gap-2 sm:inset-x-auto sm:right-6 sm:items-end"
      aria-live="polite"
    >
      <TransitionGroup
        enter-active-class="transition duration-200 ease-out"
        enter-from-class="translate-y-2 opacity-0"
        leave-active-class="transition duration-150 ease-in"
        leave-to-class="opacity-0"
      >
        <div
          v-for="toast in uiStore.toasts"
          :key="toast.id"
          class="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-white px-4 py-3 shadow-pop"
          role="status"
        >
          <IkonSvg :nama="GAYA[toast.tipe].ikon" :ukuran="20" :class="GAYA[toast.tipe].kelas" class="mt-0.5" />
          <p class="flex-1 text-sm font-medium text-ink">{{ toast.pesan }}</p>
          <button class="-mr-1 rounded p-1 text-ink-400 hover:text-ink" aria-label="Tutup" @click="uiStore.hapusToast(toast.id)">
            <IkonSvg nama="x" :ukuran="14" />
          </button>
        </div>
      </TransitionGroup>
    </div>
  </Teleport>
</template>

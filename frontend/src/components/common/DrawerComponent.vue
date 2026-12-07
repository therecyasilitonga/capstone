<script setup>
import { watch, onMounted, onBeforeUnmount } from 'vue'
import IkonSvg from './IkonSvg.vue'

const props = defineProps({
  tampil: { type: Boolean, default: false },
  judul: { type: String, default: '' },
  subjudul: { type: String, default: '' },
})
const emit = defineEmits(['tutup'])

function tekanTombol(event) {
  if (event.key === 'Escape' && props.tampil) emit('tutup')
}

watch(
  () => props.tampil,
  (nilai) => {
    document.body.style.overflow = nilai ? 'hidden' : ''
  }
)

onMounted(() => window.addEventListener('keydown', tekanTombol))
onBeforeUnmount(() => {
  window.removeEventListener('keydown', tekanTombol)
  document.body.style.overflow = ''
})
</script>

<template>
  <Teleport to="body">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-150 ease-in"
      leave-to-class="opacity-0"
    >
      <div v-if="tampil" class="fixed inset-0 z-[1500] bg-brand-950/50" @click="emit('tutup')" />
    </Transition>

    <Transition
      enter-active-class="transition duration-250 ease-out"
      enter-from-class="translate-x-full"
      leave-active-class="transition duration-200 ease-in"
      leave-to-class="translate-x-full"
    >
      <aside
        v-if="tampil"
        role="dialog"
        aria-modal="true"
        :aria-label="judul"
        class="fixed inset-y-0 right-0 z-[1600] flex w-full max-w-2xl flex-col bg-white shadow-drawer"
      >
        <header class="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
          <div class="min-w-0">
            <h2 class="truncate text-lg font-extrabold text-ink">{{ judul }}</h2>
            <p v-if="subjudul" class="truncate text-sm text-ink-500">{{ subjudul }}</p>
          </div>
          <button class="-mr-2 shrink-0 rounded-lg p-2 text-ink-500 hover:bg-brand-50" aria-label="Tutup panel" @click="emit('tutup')">
            <IkonSvg nama="x" :ukuran="20" />
          </button>
        </header>

        <div class="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          <slot />
        </div>

        <footer v-if="$slots.footer" class="border-t border-line bg-canvas/60 px-5 py-4 sm:px-6">
          <slot name="footer" />
        </footer>
      </aside>
    </Transition>
  </Teleport>
</template>

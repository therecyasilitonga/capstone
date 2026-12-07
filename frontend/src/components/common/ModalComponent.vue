<script setup>
import { watch, onMounted, onBeforeUnmount } from 'vue'
import IkonSvg from './IkonSvg.vue'

const props = defineProps({
  tampil: { type: Boolean, default: false },
  judul: { type: String, default: '' },
  ukuran: { type: String, default: 'md' },
})
const emit = defineEmits(['tutup'])

const lebar = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }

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
      enter-active-class="transition duration-150 ease-out"
      enter-from-class="opacity-0"
      leave-active-class="transition duration-100 ease-in"
      leave-to-class="opacity-0"
    >
      <div
        v-if="tampil"
        class="fixed inset-0 z-[2000] flex items-end justify-center bg-brand-950/55 p-0 sm:items-center sm:p-4"
        @click.self="emit('tutup')"
      >
        <div
          role="dialog"
          aria-modal="true"
          :aria-label="judul"
          class="flex max-h-[92vh] w-full flex-col rounded-t-2xl bg-white shadow-pop sm:rounded-2xl"
          :class="lebar[ukuran]"
        >
          <div class="flex items-center justify-between gap-4 border-b border-line px-6 py-4">
            <h2 class="text-base font-extrabold text-ink">{{ judul }}</h2>
            <button class="-mr-2 rounded-lg p-2 text-ink-500 hover:bg-brand-50" aria-label="Tutup" @click="emit('tutup')">
              <IkonSvg nama="x" :ukuran="18" />
            </button>
          </div>
          <div class="overflow-y-auto px-6 py-5">
            <slot />
          </div>
          <div v-if="$slots.footer" class="flex flex-wrap justify-end gap-2 border-t border-line bg-canvas/60 px-6 py-4 sm:rounded-b-2xl">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

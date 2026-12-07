<script setup>
import { ref, watch, onBeforeUnmount } from 'vue'
import { BATAS_UKURAN_FOTO_MB } from '@/utils/konstanta'
import IkonSvg from '@/components/common/IkonSvg.vue'

const props = defineProps({
  modelValue: { type: Object, default: null },
  petunjuk: { type: String, default: 'Tarik foto ke sini atau klik untuk memilih' },
  idInput: { type: String, default: 'berkas-upload' },
})
const emit = defineEmits(['update:modelValue'])

const pratinjau = ref(null)
const galat = ref('')
const sedangTarik = ref(false)

function bersihkanPratinjau() {
  if (pratinjau.value) URL.revokeObjectURL(pratinjau.value)
  pratinjau.value = null
}

function terima(berkas) {
  galat.value = ''
  if (!berkas) return
  if (!/^image\/(jpeg|png|webp)$/.test(berkas.type)) {
    galat.value = 'Format foto harus JPG, PNG, atau WebP'
    return
  }
  if (berkas.size > BATAS_UKURAN_FOTO_MB * 1024 * 1024) {
    galat.value = `Ukuran foto maksimal ${BATAS_UKURAN_FOTO_MB} MB`
    return
  }
  emit('update:modelValue', berkas)
}

function saatDipilih(event) {
  terima(event.target.files[0])
  event.target.value = ''
}

function saatDilepas(event) {
  sedangTarik.value = false
  terima(event.dataTransfer?.files?.[0])
}

function hapus() {
  galat.value = ''
  emit('update:modelValue', null)
}

watch(
  () => props.modelValue,
  (berkas) => {
    bersihkanPratinjau()
    if (berkas) pratinjau.value = URL.createObjectURL(berkas)
  },
  { immediate: true }
)

onBeforeUnmount(bersihkanPratinjau)
</script>

<template>
  <div>
    <div v-if="modelValue && pratinjau" class="relative overflow-hidden rounded-xl border border-line">
      <img :src="pratinjau" alt="Pratinjau foto" class="max-h-64 w-full bg-canvas object-contain" />
      <div class="flex items-center justify-between gap-2 border-t border-line bg-white px-3 py-2">
        <p class="truncate text-xs text-ink-500">{{ modelValue.name }} · {{ (modelValue.size / 1024).toFixed(0) }} KB</p>
        <div class="flex shrink-0 gap-1">
          <label :for="idInput" class="btn btn-outline btn-sm cursor-pointer">Ganti</label>
          <button type="button" class="btn btn-danger-outline btn-sm" @click="hapus">Hapus</button>
        </div>
      </div>
    </div>

    <label
      v-else
      :for="idInput"
      class="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors"
      :class="sedangTarik ? 'border-brand-500 bg-brand-50' : 'border-brand-200 bg-brand-50/40 hover:border-brand-400 hover:bg-brand-50'"
      @dragover.prevent="sedangTarik = true"
      @dragleave.prevent="sedangTarik = false"
      @drop.prevent="saatDilepas"
    >
      <span class="mb-2 flex h-11 w-11 items-center justify-center rounded-full bg-white text-brand-700 shadow-card">
        <IkonSvg nama="camera" :ukuran="22" />
      </span>
      <span class="text-sm font-semibold text-ink">{{ petunjuk }}</span>
      <span class="mt-0.5 text-xs text-ink-500">JPG, PNG, atau WebP, maksimal {{ BATAS_UKURAN_FOTO_MB }} MB</span>
    </label>

    <input :id="idInput" type="file" accept="image/jpeg,image/png,image/webp" class="sr-only" @change="saatDipilih" />
    <p v-if="galat" class="field-error">{{ galat }}</p>
  </div>
</template>

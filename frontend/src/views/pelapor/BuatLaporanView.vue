<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useLaporanStore } from '@/store/laporanStore'
import { useToast } from '@/composables/useToast'
import { pesanGalat } from '@/utils/berkas'
import FormLaporan from '@/components/laporan/FormLaporan.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'

const laporanStore = useLaporanStore()
const router = useRouter()
const toast = useToast()

const sedangKirim = ref(false)
const pesanError = ref('')

async function kirimLaporan(formData) {
  sedangKirim.value = true
  pesanError.value = ''
  try {
    const laporan = await laporanStore.buatLaporanBaru(formData)
    toast.sukses(`Laporan #${laporan.id} berhasil dikirim dan menunggu verifikasi admin`)
    router.push({ name: 'riwayat-laporan', query: { buka: laporan.id } })
  } catch (error) {
    pesanError.value = pesanGalat(error, 'Laporan gagal dikirim')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  } finally {
    sedangKirim.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <div v-if="pesanError" class="flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
      <IkonSvg nama="alert-triangle" :ukuran="18" class="mt-0.5" />
      {{ pesanError }}
    </div>

    <FormLaporan :sedang-kirim="sedangKirim" @kirim="kirimLaporan" />
  </div>
</template>

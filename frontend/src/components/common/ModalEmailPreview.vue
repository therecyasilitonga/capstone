<script setup>
import ModalComponent from './ModalComponent.vue'
import IkonSvg from './IkonSvg.vue'
import { formatTanggalWaktu } from '@/utils/formatTanggal'

defineProps({
  tampil: { type: Boolean, default: false },
  email: { type: Object, default: null },
})

defineEmits(['tutup'])
</script>

<template>
  <ModalComponent
    :tampil="tampil"
    :judul="email?.judul || 'Pratinjau Email Notifikasi'"
    ukuran="lg"
    @tutup="$emit('tutup')"
  >
    <div v-if="email" class="space-y-3">
      <div class="rounded-xl border border-line bg-canvas p-3.5 text-xs space-y-1.5">
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="font-bold text-ink">Detail Pengiriman Email</span>
          <span
            class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
            :class="email.mode_kirim === 'simulasi' ? 'bg-sky-100 text-sky-800' : 'bg-emerald-100 text-emerald-800'"
          >
            <IkonSvg nama="mail" :ukuran="12" />
            {{ email.mode_kirim === 'simulasi' ? 'Simulasi Email (Kotak Masuk Web)' : 'Terkirim via Server Email' }}
          </span>
        </div>
        <p class="text-ink-600">
          <span class="font-semibold text-ink-500">Dari:</span>
          {{ email.emailFrom || '"Dishub Kota Pekanbaru" <lieteyee@gmail.com>' }}
        </p>
        <p class="text-ink-600">
          <span class="font-semibold text-ink-500">Kepada:</span>
          <strong class="text-ink">{{ email.email_tujuan || '-' }}</strong>
        </p>
        <p v-if="email.created_at" class="text-ink-500">
          <span class="font-semibold">Waktu:</span>
          {{ formatTanggalWaktu(email.created_at) }}
        </p>
      </div>

      <iframe
        v-if="email.html_email"
        :srcdoc="email.html_email"
        title="Isi Email Notifikasi"
        class="h-[480px] w-full rounded-xl border border-line bg-slate-100"
        sandbox=""
      />
      <div v-else class="rounded-xl border border-line bg-white p-4 text-sm whitespace-pre-line text-ink-700">
        {{ email.pesan }}
      </div>
    </div>

    <template #footer>
      <button type="button" class="btn btn-primary btn-sm" @click="$emit('tutup')">Tutup</button>
    </template>
  </ModalComponent>
</template>

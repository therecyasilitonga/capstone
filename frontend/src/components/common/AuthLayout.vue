<script setup>
import IkonSvg from './IkonSvg.vue'

defineProps({
  judul: { type: String, required: true },
  subjudul: { type: String, default: '' },
})

const langkah = [
  { judul: 'Laporkan', teks: 'Foto, lokasi, dan deskripsi kerusakan dikirim lewat formulir.' },
  { judul: 'Diverifikasi', teks: 'Admin memeriksa validitas dan menyaring laporan ganda.' },
  { judul: 'Ditugaskan', teks: 'Petugas lapangan menerima tugas sesuai prioritas.' },
  { judul: 'Diperbaiki', teks: 'Bukti perbaikan diunggah dan Anda dapat memberi penilaian.' },
]
</script>

<template>
  <div class="grid min-h-screen lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
    <aside class="relative hidden overflow-hidden bg-brand-900 text-white lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <img
        src="/logo-besar.png"
        alt=""
        aria-hidden="true"
        class="pointer-events-none absolute -bottom-24 -right-24 w-[34rem] select-none opacity-[0.07]"
      />

      <div class="relative flex items-center gap-4">
        <div class="flex h-16 w-16 items-center justify-center rounded-2xl bg-white">
          <img src="/logo.png" alt="Logo Dinas Perhubungan" class="h-12 w-auto" />
        </div>
        <div>
          <p class="text-xl font-extrabold leading-tight">Dinas Perhubungan</p>
          <p class="text-sm text-brand-300">Kota Pekanbaru</p>
        </div>
      </div>

      <div class="relative max-w-lg">
        <h1 class="text-4xl font-extrabold leading-[1.15] xl:text-[2.6rem]">
          Jalan rusak? Laporkan, kami pantau sampai selesai.
        </h1>
        <p class="mt-4 text-base leading-relaxed text-brand-200">
          Sistem pelaporan kerusakan jalan yang menghubungkan masyarakat, admin, dan petugas lapangan dalam satu alur yang transparan.
        </p>

        <ol class="mt-10 space-y-5">
          <li v-for="(item, indeks) in langkah" :key="item.judul" class="flex gap-4">
            <span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-gold-500 text-sm font-extrabold text-brand-950 tabular-nums">
              {{ indeks + 1 }}
            </span>
            <div>
              <p class="text-sm font-bold">{{ item.judul }}</p>
              <p class="text-sm text-brand-300">{{ item.teks }}</p>
            </div>
          </li>
        </ol>
      </div>

      <p class="relative flex items-center gap-2 text-xs text-brand-300">
        <IkonSvg nama="shield" :ukuran="14" /> Data laporan dikelola oleh Dinas Perhubungan Kota Pekanbaru
      </p>
    </aside>

    <main class="flex items-center justify-center bg-canvas px-5 py-10 sm:px-10">
      <div class="w-full max-w-md">
        <div class="mb-8 flex items-center gap-3 lg:hidden">
          <div class="flex h-12 w-12 items-center justify-center rounded-xl bg-white shadow-card">
            <img src="/logo.png" alt="Logo Dishub" class="h-9 w-auto" />
          </div>
          <div>
            <p class="text-base font-extrabold leading-tight text-ink">Dishub Pekanbaru</p>
            <p class="text-xs text-ink-500">Pelaporan Kerusakan Jalan</p>
          </div>
        </div>

        <h2 class="text-2xl font-extrabold text-ink">{{ judul }}</h2>
        <p v-if="subjudul" class="mt-1 text-sm text-ink-500">{{ subjudul }}</p>

        <div class="mt-7">
          <slot />
        </div>

        <div class="mt-6 text-center text-sm text-ink-500">
          <slot name="bawah" />
        </div>
      </div>
    </main>
  </div>
</template>

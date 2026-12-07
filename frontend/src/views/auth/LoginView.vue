<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useForm, useField } from 'vee-validate'
import { useAuthStore } from '@/store/authStore'
import { skemaLogin } from '@/utils/validasiForm'
import { pesanGalat } from '@/utils/berkas'
import AuthLayout from '@/components/common/AuthLayout.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'

const authStore = useAuthStore()
const router = useRouter()
const route = useRoute()

const { handleSubmit, isSubmitting } = useForm({ validationSchema: skemaLogin })
const { value: email, errorMessage: galatEmail } = useField('email')
const { value: password, errorMessage: galatPassword } = useField('password')

const lihatPassword = ref(false)
const pesanError = ref('')

const onSubmit = handleSubmit(async (nilai) => {
  pesanError.value = ''
  try {
    const user = await authStore.login(nilai)
    const tujuan = route.query.lanjut
    // alihkan ke halaman yang semula dituju hanya bila masih sesuai dengan role pengguna
    const boleh = typeof tujuan === 'string' && tujuan.startsWith(`/${user.role}`)
    router.replace(boleh ? tujuan : authStore.halamanUtama)
  } catch (error) {
    pesanError.value = pesanGalat(error, 'Login gagal, silakan coba lagi')
  }
})
</script>

<template>
  <AuthLayout judul="Selamat datang kembali" subjudul="Masuk untuk membuat, memantau, atau menangani laporan.">
    <div
      v-if="route.query.sesi === 'berakhir' && !pesanError"
      class="mb-5 flex gap-2.5 rounded-xl border border-gold-300 bg-gold-50 px-4 py-3 text-sm text-gold-800"
    >
      <IkonSvg nama="info" :ukuran="18" class="mt-0.5" />
      Sesi Anda telah berakhir. Silakan masuk kembali.
    </div>

    <div v-if="pesanError" class="mb-5 flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
      <IkonSvg nama="alert-triangle" :ukuran="18" class="mt-0.5" />
      {{ pesanError }}
    </div>

    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <div>
        <label for="email" class="label">Username atau Email</label>
        <div class="relative">
          <IkonSvg nama="user" :ukuran="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input id="email" v-model="email" type="text" autocomplete="username" class="input !pl-10" :class="galatEmail ? 'input-error' : ''" placeholder="username atau nama@email.com" />
        </div>
        <p v-if="galatEmail" class="field-error">{{ galatEmail }}</p>
      </div>

      <div>
        <label for="password" class="label">Password</label>
        <div class="relative">
          <IkonSvg nama="lock" :ukuran="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            id="password"
            v-model="password"
            :type="lihatPassword ? 'text' : 'password'"
            autocomplete="current-password"
            class="input !px-10"
            :class="galatPassword ? 'input-error' : ''"
            placeholder="Masukkan password"
          />
          <button
            type="button"
            class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-400 hover:text-ink"
            :aria-label="lihatPassword ? 'Sembunyikan password' : 'Tampilkan password'"
            @click="lihatPassword = !lihatPassword"
          >
            <IkonSvg :nama="lihatPassword ? 'eye-off' : 'eye'" :ukuran="17" />
          </button>
        </div>
        <p v-if="galatPassword" class="field-error">{{ galatPassword }}</p>
      </div>

      <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="isSubmitting">
        {{ isSubmitting ? 'Memproses…' : 'Masuk' }}
      </button>
    </form>

    <template #bawah>
      Belum punya akun?
      <RouterLink to="/register" class="font-bold text-brand-700 hover:underline">Daftar sebagai pelapor</RouterLink>
    </template>
  </AuthLayout>
</template>

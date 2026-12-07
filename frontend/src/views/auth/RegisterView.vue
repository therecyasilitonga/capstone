<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { useForm, useField } from 'vee-validate'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/composables/useToast'
import { skemaRegister } from '@/utils/validasiForm'
import { pesanGalat } from '@/utils/berkas'
import AuthLayout from '@/components/common/AuthLayout.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'

const authStore = useAuthStore()
const router = useRouter()
const toast = useToast()

const { handleSubmit, isSubmitting } = useForm({ validationSchema: skemaRegister })
const { value: nama, errorMessage: galatNama } = useField('nama')
const { value: email, errorMessage: galatEmail } = useField('email')
const { value: password, errorMessage: galatPassword } = useField('password')
const { value: konfirmasi, errorMessage: galatKonfirmasi } = useField('konfirmasiPassword')

const lihatPassword = ref(false)
const pesanError = ref('')

const onSubmit = handleSubmit(async (nilai) => {
  pesanError.value = ''
  try {
    await authStore.register({ nama: nilai.nama, email: nilai.email, password: nilai.password })
    toast.sukses('Pendaftaran berhasil, silakan masuk dengan akun Anda')
    router.push({ name: 'login' })
  } catch (error) {
    pesanError.value = pesanGalat(error, 'Pendaftaran gagal, silakan coba lagi')
  }
})
</script>

<template>
  <AuthLayout judul="Buat akun pelapor" subjudul="Daftar gratis untuk mulai melaporkan kerusakan jalan di sekitar Anda.">
    <div v-if="pesanError" class="mb-5 flex gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">
      <IkonSvg nama="alert-triangle" :ukuran="18" class="mt-0.5" />
      {{ pesanError }}
    </div>

    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <div>
        <label for="nama" class="label">Nama lengkap</label>
        <input id="nama" v-model="nama" type="text" autocomplete="name" class="input" :class="galatNama ? 'input-error' : ''" placeholder="Nama sesuai identitas" />
        <p v-if="galatNama" class="field-error">{{ galatNama }}</p>
      </div>

      <div>
        <label for="email" class="label">Email</label>
        <input id="email" v-model="email" type="email" autocomplete="email" class="input" :class="galatEmail ? 'input-error' : ''" placeholder="nama@email.com" />
        <p v-if="galatEmail" class="field-error">{{ galatEmail }}</p>
      </div>

      <div class="grid gap-4 sm:grid-cols-2">
        <div>
          <label for="password" class="label">Password</label>
          <input id="password" v-model="password" :type="lihatPassword ? 'text' : 'password'" autocomplete="new-password" class="input" :class="galatPassword ? 'input-error' : ''" placeholder="Minimal 6 karakter" />
          <p v-if="galatPassword" class="field-error">{{ galatPassword }}</p>
        </div>
        <div>
          <label for="konfirmasi" class="label">Ulangi password</label>
          <input id="konfirmasi" v-model="konfirmasi" :type="lihatPassword ? 'text' : 'password'" autocomplete="new-password" class="input" :class="galatKonfirmasi ? 'input-error' : ''" placeholder="Ketik ulang" />
          <p v-if="galatKonfirmasi" class="field-error">{{ galatKonfirmasi }}</p>
        </div>
      </div>

      <label class="flex cursor-pointer items-center gap-2 text-sm text-ink-600">
        <input v-model="lihatPassword" type="checkbox" class="accent-brand-800" /> Tampilkan password
      </label>

      <button type="submit" class="btn btn-primary btn-lg w-full" :disabled="isSubmitting">
        {{ isSubmitting ? 'Mendaftarkan…' : 'Daftar' }}
      </button>
    </form>

    <template #bawah>
      Sudah punya akun?
      <RouterLink to="/login" class="font-bold text-brand-700 hover:underline">Masuk di sini</RouterLink>
    </template>
  </AuthLayout>
</template>

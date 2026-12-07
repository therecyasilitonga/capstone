<script setup>
import { ref, computed, onMounted } from 'vue'
import { useForm, useField } from 'vee-validate'
import userService from '@/services/userService'
import { useAuthStore } from '@/store/authStore'
import { useToast } from '@/composables/useToast'
import { ROLE_META } from '@/utils/konstanta'
import { skemaPengguna } from '@/utils/validasiForm'
import { formatTanggalSingkat } from '@/utils/formatTanggal'
import { pesanGalat, inisial } from '@/utils/berkas'
import EmptyState from '@/components/common/EmptyState.vue'
import ModalComponent from '@/components/common/ModalComponent.vue'
import IkonSvg from '@/components/common/IkonSvg.vue'

const authStore = useAuthStore()
const toast = useToast()

const daftarPengguna = ref([])
const memuat = ref(true)
const galat = ref('')
const kataKunci = ref('')
const filterRole = ref('')

const modalTambah = ref(false)
const galatForm = ref('')
const perubahan = ref(null) // { pengguna, roleBaru }
const menyimpan = ref(false)

const { handleSubmit, isSubmitting, resetForm } = useForm({
  validationSchema: skemaPengguna,
  initialValues: { nama: '', email: '', password: '', role: 'petugas' },
})
const { value: nama, errorMessage: galatNama } = useField('nama')
const { value: email, errorMessage: galatEmail } = useField('email')
const { value: password, errorMessage: galatPassword } = useField('password')
const { value: role, errorMessage: galatRole } = useField('role')

async function muat() {
  memuat.value = true
  galat.value = ''
  try {
    const respons = await userService.getAll()
    daftarPengguna.value = respons.data.data
  } catch (error) {
    galat.value = pesanGalat(error, 'Daftar pengguna gagal dimuat')
  } finally {
    memuat.value = false
  }
}

onMounted(muat)

const hasil = computed(() => {
  const kata = kataKunci.value.trim().toLowerCase()
  return daftarPengguna.value.filter((item) => {
    if (filterRole.value && item.role !== filterRole.value) return false
    return !kata || `${item.nama} ${item.email}`.toLowerCase().includes(kata)
  })
})

function hitung(peran) {
  return daftarPengguna.value.filter((item) => item.role === peran).length
}

function bukaTambah() {
  resetForm()
  galatForm.value = ''
  modalTambah.value = true
}

const simpanPengguna = handleSubmit(async (nilai) => {
  galatForm.value = ''
  try {
    const respons = await userService.create(nilai)
    daftarPengguna.value.unshift(respons.data.data)
    modalTambah.value = false
    toast.sukses(`Akun ${respons.data.data.nama} berhasil dibuat sebagai ${ROLE_META[respons.data.data.role].singkat}`)
  } catch (error) {
    galatForm.value = pesanGalat(error)
  }
})

function mintaUbahRole(pengguna, roleBaru) {
  if (roleBaru === pengguna.role) return
  perubahan.value = { pengguna, roleBaru }
}

async function konfirmasiUbahRole() {
  const { pengguna, roleBaru } = perubahan.value
  menyimpan.value = true
  try {
    await userService.updateRole(pengguna.id, roleBaru)
    pengguna.role = roleBaru
    toast.sukses(`Role ${pengguna.nama} diubah menjadi ${ROLE_META[roleBaru].label}`)
    perubahan.value = null
  } catch (error) {
    toast.gagal(pesanGalat(error))
  } finally {
    menyimpan.value = false
  }
}
</script>

<template>
  <div class="space-y-5">
    <div class="grid gap-4 sm:grid-cols-3">
      <div v-for="(meta, kunci) in ROLE_META" :key="kunci" class="card flex items-center gap-3 p-4">
        <span class="flex h-10 w-10 items-center justify-center rounded-xl" :class="meta.badge">
          <IkonSvg :nama="kunci === 'admin' ? 'shield' : kunci === 'petugas' ? 'tool' : 'user'" :ukuran="20" />
        </span>
        <div>
          <p class="text-2xl font-extrabold leading-none text-ink tabular-nums">{{ memuat ? '–' : hitung(kunci) }}</p>
          <p class="mt-1 text-xs font-medium text-ink-500">{{ meta.label }}</p>
        </div>
      </div>
    </div>

    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div class="flex flex-col gap-2 sm:flex-row">
        <div class="relative sm:w-72">
          <IkonSvg nama="search" :ukuran="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input v-model="kataKunci" type="search" class="input !pl-9" placeholder="Cari nama atau email" aria-label="Cari pengguna" />
        </div>
        <select v-model="filterRole" class="input sm:w-48" aria-label="Filter role">
          <option value="">Semua role</option>
          <option v-for="(meta, kunci) in ROLE_META" :key="kunci" :value="kunci">{{ meta.label }}</option>
        </select>
      </div>
      <button class="btn btn-primary" @click="bukaTambah"><IkonSvg nama="user-plus" :ukuran="17" /> Tambah pengguna</button>
    </div>

    <div v-if="memuat" class="card space-y-3 p-5">
      <div v-for="n in 5" :key="n" class="skeleton h-12" />
    </div>

    <div v-else-if="galat" class="card">
      <EmptyState ikon="alert-triangle" nada="rose" judul="Data belum bisa dimuat" :deskripsi="galat">
        <button class="btn btn-outline" @click="muat">Coba lagi</button>
      </EmptyState>
    </div>

    <div v-else-if="hasil.length" class="card overflow-hidden">
      <div class="overflow-x-auto">
        <table class="tabel">
          <thead>
            <tr>
              <th>Pengguna</th>
              <th>Role saat ini</th>
              <th>Terdaftar</th>
              <th>Ubah role</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="item in hasil" :key="item.id">
              <td>
                <div class="flex items-center gap-3">
                  <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-100 text-xs font-extrabold text-brand-800">{{ inisial(item.nama) }}</span>
                  <div class="min-w-0">
                    <p class="truncate font-bold text-ink">
                      {{ item.nama }}
                      <span v-if="item.id === authStore.user?.id" class="ml-1 rounded-full bg-gold-100 px-2 py-0.5 text-[11px] font-bold text-gold-800">Anda</span>
                    </p>
                    <p class="truncate text-xs text-ink-500">{{ item.email }}</p>
                  </div>
                </div>
              </td>
              <td>
                <span class="rounded-full px-2.5 py-1 text-xs font-bold" :class="ROLE_META[item.role]?.badge">{{ ROLE_META[item.role]?.label }}</span>
              </td>
              <td class="whitespace-nowrap text-ink-500">{{ formatTanggalSingkat(item.created_at) }}</td>
              <td>
                <select
                  class="input !h-9 w-44"
                  :value="item.role"
                  :disabled="item.id === authStore.user?.id"
                  :title="item.id === authStore.user?.id ? 'Role akun sendiri tidak dapat diubah' : ''"
                  :aria-label="`Ubah role ${item.nama}`"
                  @change="mintaUbahRole(item, $event.target.value); $event.target.value = item.role"
                >
                  <option v-for="(meta, kunci) in ROLE_META" :key="kunci" :value="kunci">{{ meta.label }}</option>
                </select>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div v-else class="card">
      <EmptyState ikon="users" judul="Pengguna tidak ditemukan" deskripsi="Ubah kata kunci atau filter role." />
    </div>

    <ModalComponent :tampil="modalTambah" judul="Tambah pengguna" @tutup="modalTambah = false">
      <p class="mb-4 text-sm text-ink-500">Gunakan form ini untuk membuat akun petugas lapangan atau admin tambahan.</p>
      <div v-if="galatForm" class="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700" role="alert">{{ galatForm }}</div>
      <form id="form-pengguna" class="space-y-4" novalidate @submit.prevent="simpanPengguna">
        <div>
          <label for="u-nama" class="label">Nama lengkap</label>
          <input id="u-nama" v-model="nama" type="text" class="input" :class="galatNama ? 'input-error' : ''" />
          <p v-if="galatNama" class="field-error">{{ galatNama }}</p>
        </div>
        <div>
          <label for="u-email" class="label">Email</label>
          <input id="u-email" v-model="email" type="email" class="input" :class="galatEmail ? 'input-error' : ''" />
          <p v-if="galatEmail" class="field-error">{{ galatEmail }}</p>
        </div>
        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="u-password" class="label">Password awal</label>
            <input id="u-password" v-model="password" type="text" autocomplete="off" class="input" :class="galatPassword ? 'input-error' : ''" placeholder="Minimal 6 karakter" />
            <p v-if="galatPassword" class="field-error">{{ galatPassword }}</p>
          </div>
          <div>
            <label for="u-role" class="label">Role</label>
            <select id="u-role" v-model="role" class="input" :class="galatRole ? 'input-error' : ''">
              <option v-for="(meta, kunci) in ROLE_META" :key="kunci" :value="kunci">{{ meta.label }}</option>
            </select>
            <p v-if="galatRole" class="field-error">{{ galatRole }}</p>
          </div>
        </div>
      </form>
      <template #footer>
        <button class="btn btn-outline" @click="modalTambah = false">Batal</button>
        <button type="submit" form="form-pengguna" class="btn btn-primary" :disabled="isSubmitting">{{ isSubmitting ? 'Menyimpan…' : 'Simpan akun' }}</button>
      </template>
    </ModalComponent>

    <ModalComponent :tampil="!!perubahan" judul="Ubah role pengguna?" ukuran="sm" @tutup="perubahan = null">
      <p v-if="perubahan" class="text-sm text-ink-600">
        Role <strong>{{ perubahan.pengguna.nama }}</strong> akan diubah dari
        <strong>{{ ROLE_META[perubahan.pengguna.role].label }}</strong> menjadi
        <strong>{{ ROLE_META[perubahan.roleBaru].label }}</strong>. Pengguna akan mendapat hak akses baru saat login berikutnya.
      </p>
      <template #footer>
        <button class="btn btn-outline" @click="perubahan = null">Batal</button>
        <button class="btn btn-primary" :disabled="menyimpan" @click="konfirmasiUbahRole">{{ menyimpan ? 'Menyimpan…' : 'Ya, ubah role' }}</button>
      </template>
    </ModalComponent>
  </div>
</template>

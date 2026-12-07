<script setup>
import { ref, computed, onMounted } from 'vue'
import { useAuthStore } from '@/store/authStore'
import { useNotifikasiStore } from '@/store/notifikasiStore'
import { useToast } from '@/composables/useToast'
import authService from '@/services/authService'
import { ROLE_META } from '@/utils/konstanta'
import { inisial, pesanGalat } from '@/utils/berkas'
import { formatTanggalWaktu, formatRelatif } from '@/utils/formatTanggal'
import IkonSvg from '@/components/common/IkonSvg.vue'
import ModalEmailPreview from '@/components/common/ModalEmailPreview.vue'

const authStore = useAuthStore()
const notifikasiStore = useNotifikasiStore()
const toast = useToast()

const nama = ref(authStore.user?.nama || '')
const email = ref(authStore.user?.email || '')
const passwordBaru = ref('')
const konfirmasiPassword = ref('')
const lihatPassword = ref(false)

const sedangMenyimpan = ref(false)
const pesanSukses = ref('')
const pesanError = ref('')

// Status & pengaturan notifikasi email
const statusEmail = ref(null)
const memuatStatusEmail = ref(false)
const providerEmail = ref('simulasi')
const configEmailUser = ref('')
const configEmailPass = ref('')
const configEmailFrom = ref('lieteyee@gmail.com')
const configBrevoApiKey = ref('')
const configEmailHost = ref('')
const configEmailPort = ref(587)
const sedangSimpanEmail = ref(false)
const emailUjiTujuan = ref('lieteyee@gmail.com')
const sedangKirimUji = ref(false)
const emailPratinjau = ref(null)

const daftarEmailMasuk = computed(() =>
  notifikasiStore.daftar.filter((item) => item.html_email)
)

const roleInfo = computed(() => ROLE_META[authStore.role] || {})

async function muatStatusEmail() {
  memuatStatusEmail.value = true
  try {
    const res = await authService.getStatusEmail()
    statusEmail.value = res.data?.data || null
    if (statusEmail.value?.provider) {
      providerEmail.value = statusEmail.value.provider
    }
    if (statusEmail.value?.emailPengirim && !configEmailUser.value) {
      configEmailUser.value = statusEmail.value.emailPengirim
    }
    if (statusEmail.value?.emailFrom) {
      configEmailFrom.value = statusEmail.value.emailFrom
    }
    if (statusEmail.value?.host && !configEmailHost.value) {
      configEmailHost.value = statusEmail.value.host
    }
  } catch {
    statusEmail.value = null
  } finally {
    memuatStatusEmail.value = false
  }
}

onMounted(muatStatusEmail)

async function simpanConfigSmtp() {
  if (providerEmail.value === 'brevo_api') {
    if (!configBrevoApiKey.value.trim()) {
      toast.gagal('Brevo API Key (xkeysib-...) wajib diisi')
      return
    }
  } else if (providerEmail.value !== 'simulasi' && (!configEmailUser.value.trim() || !configEmailPass.value.trim())) {
    toast.gagal(
      providerEmail.value === 'brevo'
        ? 'SMTP Login Brevo dan SMTP Key wajib diisi'
        : 'Email/Username dan Password SMTP wajib diisi'
    )
    return
  }

  sedangSimpanEmail.value = true
  try {
    const res = await authService.simpanKonfigurasiEmail({
      provider: providerEmail.value,
      email_user: configEmailUser.value.trim(),
      email_pass: configEmailPass.value.trim(),
      email_from: configEmailFrom.value.trim(),
      email_host: configEmailHost.value.trim(),
      email_port: Number(configEmailPort.value) || 587,
      brevo_api_key: configBrevoApiKey.value.trim(),
    })
    toast.sukses(res.data?.message || 'Pengaturan email berhasil disimpan!')
    configEmailPass.value = ''
    configBrevoApiKey.value = ''
    await muatStatusEmail()
  } catch (error) {
    toast.gagal(pesanGalat(error, 'Gagal menyimpan pengaturan email'))
  } finally {
    sedangSimpanEmail.value = false
  }
}

async function kirimUjiEmail() {
  const tujuan = (authStore.role === 'admin' ? emailUjiTujuan.value : authStore.user?.email || '').trim()
  if (!tujuan) {
    toast.gagal('Masukkan alamat email tujuan uji coba')
    return
  }
  sedangKirimUji.value = true
  try {
    const res = await authService.testKirimEmail(tujuan)
    const d = res.data?.data
    toast.sukses(res.data?.message || `Email uji coba berhasil diproses ke ${tujuan}`)
    await notifikasiStore.muatNotifikasi({ senyap: true })
    if (d?.html) {
      emailPratinjau.value = {
        judul: d.subjek || 'Email Uji Coba Notifikasi',
        emailFrom: d.emailFrom,
        email_tujuan: d.emailTujuan || tujuan,
        mode_kirim: d.mode || 'simulasi',
        html_email: d.html,
        created_at: new Date().toISOString(),
      }
    }
  } catch (error) {
    toast.gagal(pesanGalat(error, 'Gagal mengirim email uji coba'))
  } finally {
    sedangKirimUji.value = false
  }
}

async function simpanProfil() {
  pesanSukses.value = ''
  pesanError.value = ''

  const namaBersih = nama.value.trim()
  const emailBersih = email.value.trim()

  if (!namaBersih) {
    pesanError.value = 'Nama tidak boleh kosong'
    return
  }

  if (!emailBersih) {
    pesanError.value = 'Email tidak boleh kosong'
    return
  }

  if (passwordBaru.value) {
    if (passwordBaru.value.length < 6) {
      pesanError.value = 'Password baru minimal 6 karakter'
      return
    }
    if (passwordBaru.value !== konfirmasiPassword.value) {
      pesanError.value = 'Konfirmasi password tidak cocok'
      return
    }
  }

  sedangMenyimpan.value = true
  try {
    const payload = {
      nama: namaBersih,
      email: emailBersih,
    }
    if (passwordBaru.value) {
      payload.password = passwordBaru.value
    }

    await authStore.updateProfile(payload)
    passwordBaru.value = ''
    konfirmasiPassword.value = ''
    pesanSukses.value = 'Profil Anda berhasil diperbarui!'
    toast.sukses('Profil berhasil diperbarui')
  } catch (error) {
    pesanError.value = pesanGalat(error, 'Gagal memperbarui profil')
    toast.gagal(pesanError.value)
  } finally {
    sedangMenyimpan.value = false
  }
}
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6">
    <!-- Header Profil -->
    <div class="card overflow-hidden">
      <div class="h-28 bg-gradient-to-r from-brand-900 via-brand-800 to-brand-700 px-6 pt-6"></div>
      <div class="relative px-6 pb-6 pt-0 sm:flex sm:items-end sm:justify-between">
        <div class="flex items-center gap-4">
          <div class="-mt-12 flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl border-4 border-white bg-gold-500 text-2xl font-black text-brand-950 shadow-md">
            {{ inisial(authStore.user?.nama) }}
          </div>
          <div class="pt-2">
            <h2 class="text-xl font-extrabold text-ink">{{ authStore.user?.nama }}</h2>
            <p class="text-sm text-ink-500">{{ authStore.user?.email }}</p>
          </div>
        </div>
        <div class="mt-4 sm:mt-0">
          <span class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold" :class="roleInfo.badge">
            <IkonSvg nama="shield" :ukuran="14" />
            {{ roleInfo.label || authStore.role }}
          </span>
        </div>
      </div>
    </div>

    <!-- Alert Sukses / Error -->
    <div
      v-if="pesanSukses"
      class="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
      role="status"
    >
      <IkonSvg nama="check-circle" :ukuran="18" class="text-emerald-600" />
      {{ pesanSukses }}
    </div>

    <div
      v-if="pesanError"
      class="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"
      role="alert"
    >
      <IkonSvg nama="alert-triangle" :ukuran="18" class="text-rose-600" />
      {{ pesanError }}
    </div>

    <!-- Form Edit Profil -->
    <div class="card p-6">
      <form class="space-y-6" novalidate @submit.prevent="simpanProfil">
        <div>
          <h3 class="text-base font-extrabold text-ink">Informasi Akun</h3>
          <p class="text-xs text-ink-500">Perbarui nama lengkap dan alamat email yang Anda gunakan.</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="nama" class="label">Nama Lengkap</label>
            <div class="relative">
              <IkonSvg nama="user" :ukuran="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="nama"
                v-model="nama"
                type="text"
                class="input !pl-10"
                placeholder="Nama lengkap"
                required
              />
            </div>
          </div>

          <div>
            <label for="email" class="label">Alamat Email</label>
            <div class="relative">
              <IkonSvg nama="mail" :ukuran="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="email"
                v-model="email"
                type="email"
                class="input !pl-10"
                placeholder="nama@email.com"
                required
              />
            </div>
          </div>
        </div>

        <hr class="border-line" />

        <div>
          <h3 class="text-base font-extrabold text-ink">Keamanan / Ganti Password</h3>
          <p class="text-xs text-ink-500">Kosongkan bagian ini jika Anda tidak ingin mengubah password akun.</p>
        </div>

        <div class="grid gap-4 sm:grid-cols-2">
          <div>
            <label for="password-baru" class="label">Password Baru</label>
            <div class="relative">
              <IkonSvg nama="lock" :ukuran="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="password-baru"
                v-model="passwordBaru"
                :type="lihatPassword ? 'text' : 'password'"
                class="input !px-10"
                placeholder="Minimal 6 karakter"
                autocomplete="new-password"
              />
              <button
                type="button"
                class="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-400 hover:text-ink"
                :aria-label="lihatPassword ? 'Sembunyikan' : 'Lihat'"
                @click="lihatPassword = !lihatPassword"
              >
                <IkonSvg :nama="lihatPassword ? 'eye-off' : 'eye'" :ukuran="17" />
              </button>
            </div>
          </div>

          <div>
            <label for="konfirmasi-password" class="label">Konfirmasi Password Baru</label>
            <div class="relative">
              <IkonSvg nama="lock" :ukuran="17" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
              <input
                id="konfirmasi-password"
                v-model="konfirmasiPassword"
                :type="lihatPassword ? 'text' : 'password'"
                class="input !px-10"
                placeholder="Ulangi password baru"
                autocomplete="new-password"
              />
            </div>
          </div>
        </div>

        <div class="flex items-center justify-end gap-3 pt-3">
          <button
            type="submit"
            class="btn btn-primary"
            :disabled="sedangMenyimpan"
          >
            <IkonSvg v-if="!sedangMenyimpan" nama="check" :ukuran="17" />
            <span v-if="sedangMenyimpan" class="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent mr-2"></span>
            {{ sedangMenyimpan ? 'Menyimpan Perubahan…' : 'Simpan Perubahan' }}
          </button>
        </div>
      </form>
    </div>

    <!-- Status & Pengaturan Notifikasi Email -->
    <div class="card p-6 space-y-4">
      <div class="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 class="text-base font-extrabold text-ink flex items-center gap-2">
            <IkonSvg nama="mail" :ukuran="18" class="text-brand-700" />
            Notifikasi Email Otomatis
          </h3>
          <p class="mt-0.5 text-xs text-ink-500">
            {{
              authStore.role === 'admin'
                ? 'Setiap verifikasi laporan & progres perbaikan otomatis menghasilkan notifikasi email (Mode Simulasi di Kotak Masuk Web, atau Brevo/SMTP).'
                : 'Setiap perkembangan verifikasi dan proses perbaikan laporan Anda dikirim otomatis dan bisa dibaca langsung di Kotak Masuk Email di bawah ini.'
            }}
          </p>
        </div>

        <span
          v-if="!memuatStatusEmail && statusEmail"
          class="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold"
          :class="
            statusEmail.simulasi
              ? 'bg-sky-100 text-sky-800'
              : statusEmail.terhubung
              ? 'bg-emerald-100 text-emerald-800'
              : 'bg-amber-100 text-amber-800'
          "
        >
          <IkonSvg :nama="statusEmail.terhubung ? 'check-circle' : 'alert-triangle'" :ukuran="14" />
          {{ statusEmail.simulasi ? 'Mode Simulasi Aktif' : statusEmail.terhubung ? 'Brevo / SMTP Aktif' : 'Belum Terhubung' }}
        </span>
      </div>

      <!-- Tampilan Pelapor / Petugas -->
      <div v-if="authStore.role !== 'admin'" class="rounded-xl border border-line bg-canvas p-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p class="text-xs font-semibold text-ink-500">Email penerima notifikasi Anda:</p>
          <p class="text-sm font-bold text-ink">{{ authStore.user?.email }}</p>
        </div>
        <button
          type="button"
          class="btn btn-outline btn-sm shrink-0"
          :disabled="sedangKirimUji || !statusEmail?.terhubung"
          @click="kirimUjiEmail"
        >
          <IkonSvg nama="send" :ukuran="15" />
          {{ sedangKirimUji ? 'Memproses…' : 'Uji Coba Simulasi Email' }}
        </button>
      </div>

      <!-- Tampilan Admin: Konfigurasi Mode Simulasi / Brevo / SMTP + Uji Kirim -->
      <div v-else class="space-y-4">
        <div class="flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-sm"
            :class="providerEmail === 'simulasi' ? 'btn-primary' : 'btn-outline'"
            @click="providerEmail = 'simulasi'"
          >
            Simulasi Email (Tanpa Password)
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="providerEmail === 'brevo' ? 'btn-primary' : 'btn-outline'"
            @click="providerEmail = 'brevo'"
          >
            Brevo SMTP
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="providerEmail === 'brevo_api' ? 'btn-primary' : 'btn-outline'"
            @click="providerEmail = 'brevo_api'"
          >
            Brevo API Key
          </button>
          <button
            type="button"
            class="btn btn-sm"
            :class="providerEmail === 'smtp' ? 'btn-primary' : 'btn-outline'"
            @click="providerEmail = 'smtp'"
          >
            SMTP Lain
          </button>
        </div>

        <form class="grid gap-3 sm:grid-cols-2" @submit.prevent="simpanConfigSmtp">
          <template v-if="providerEmail === 'simulasi'">
            <div class="sm:col-span-2 rounded-xl border border-sky-200 bg-sky-50 p-3.5 text-xs text-sky-900">
              <p class="font-bold">Mode Simulasi Aktif Tanpa Akun Eksternal</p>
              <p class="mt-0.5">
                Semua email notifikasi (verifikasi awal, penugasan petugas, proses perbaikan, hingga verifikasi akhir) otomatis dibuat dengan format HTML resmi Dishub Pekanbaru dan tersimpan di <strong>Kotak Masuk Email</strong> masing-masing pelapor.
              </p>
            </div>
            <div class="sm:col-span-2">
              <label for="email-from-simulasi" class="label">Alamat Email Pengirim (Simulasi)</label>
              <input
                id="email-from-simulasi"
                v-model="configEmailFrom"
                type="email"
                class="input"
                placeholder="lieteyee@gmail.com"
              />
            </div>
          </template>

          <template v-else-if="providerEmail === 'brevo_api'">
            <div class="sm:col-span-2">
              <label for="brevo-api-key" class="label">Brevo API Key</label>
              <input
                id="brevo-api-key"
                v-model="configBrevoApiKey"
                type="password"
                class="input"
                placeholder="xkeysib-xxxxxxxxxxxxxxxxxxxx"
                autocomplete="off"
              />
            </div>
            <div class="sm:col-span-2">
              <label for="email-from-api" class="label">Email Pengirim (harus terverifikasi di Senders Brevo)</label>
              <input
                id="email-from-api"
                v-model="configEmailFrom"
                type="email"
                class="input"
                placeholder="therecya07@gmail.com"
              />
            </div>
          </template>

          <template v-else>
            <div v-if="providerEmail === 'smtp'">
              <label for="smtp-host" class="label">Host SMTP</label>
              <input id="smtp-host" v-model="configEmailHost" type="text" class="input" placeholder="smtp.domain.com" />
            </div>
            <div v-if="providerEmail === 'smtp'">
              <label for="smtp-port" class="label">Port SMTP</label>
              <input id="smtp-port" v-model="configEmailPort" type="number" class="input" placeholder="587" />
            </div>
            <div>
              <label for="smtp-user" class="label">
                {{ providerEmail === 'brevo' ? 'SMTP Login Brevo' : 'Username / Email SMTP' }}
              </label>
              <input
                id="smtp-user"
                v-model="configEmailUser"
                type="text"
                class="input"
                :placeholder="providerEmail === 'brevo' ? 'xxxxxx@smtp-brevo.com' : 'user@domain.com'"
              />
            </div>
            <div>
              <label for="smtp-pass" class="label">
                {{ providerEmail === 'brevo' ? 'SMTP Key Brevo' : 'Password SMTP' }}
              </label>
              <input
                id="smtp-pass"
                v-model="configEmailPass"
                type="password"
                class="input"
                :placeholder="providerEmail === 'brevo' ? 'xsmtpsib-xxxxxxxx' : 'Password SMTP'"
                autocomplete="off"
              />
            </div>
            <div class="sm:col-span-2">
              <label for="email-from" class="label">Email Pengirim yang Tampil di Inbox Pelapor</label>
              <input
                id="email-from"
                v-model="configEmailFrom"
                type="email"
                class="input"
                placeholder="therecya07@gmail.com"
              />
            </div>
          </template>

          <div class="sm:col-span-2 flex justify-end">
            <button type="submit" class="btn btn-primary btn-sm" :disabled="sedangSimpanEmail">
              <IkonSvg nama="check" :ukuran="15" />
              {{ sedangSimpanEmail ? 'Menghubungkan…' : 'Simpan & Hubungkan Email' }}
            </button>
          </div>
        </form>

        <div class="border-t border-line pt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <div class="flex-1">
            <label for="uji-email-tujuan" class="label">Uji Kirim Notifikasi ke Email Pelapor</label>
            <input
              id="uji-email-tujuan"
              v-model="emailUjiTujuan"
              type="email"
              class="input"
              placeholder="therecya07@gmail.com"
            />
          </div>
          <button
            type="button"
            class="btn btn-outline btn-sm shrink-0 h-10"
            :disabled="sedangKirimUji || !statusEmail?.terhubung"
            @click="kirimUjiEmail"
          >
            <IkonSvg nama="send" :ukuran="15" />
            {{ sedangKirimUji ? 'Mengirim…' : 'Kirim Email Uji Coba' }}
          </button>
        </div>
      </div>
    </div>

    <!-- Kotak Masuk Email (Simulasi & Riwayat Email) -->
    <div class="card p-6 space-y-4">
      <div class="flex items-center justify-between gap-3">
        <div>
          <h3 class="text-base font-extrabold text-ink flex items-center gap-2">
            <IkonSvg nama="inbox" :ukuran="18" class="text-brand-700" />
            Kotak Masuk Email Notifikasi
          </h3>
          <p class="mt-0.5 text-xs text-ink-500">
            Klik salah satu pesan untuk membuka pratinjau isi email notifikasi verifikasi &amp; proses perbaikan.
          </p>
        </div>
        <span class="rounded-full bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 tabular-nums">
          {{ daftarEmailMasuk.length }} pesan
        </span>
      </div>

      <div v-if="!daftarEmailMasuk.length" class="rounded-xl border border-dashed border-line bg-canvas p-6 text-center text-xs text-ink-500">
        Belum ada email notifikasi. Klik tombol uji coba di atas atau kirim/verifikasi laporan untuk melihat hasil emailnya di sini.
      </div>

      <div v-else class="divide-y divide-line rounded-xl border border-line overflow-hidden">
        <button
          v-for="item in daftarEmailMasuk"
          :key="item.id"
          type="button"
          class="w-full text-left p-3.5 bg-white hover:bg-brand-50/50 transition-colors flex items-start justify-between gap-3"
          @click="emailPratinjau = item"
        >
          <div class="min-w-0 flex-1 space-y-1">
            <p class="text-xs font-extrabold text-ink truncate">{{ item.judul }}</p>
            <p class="text-[11px] text-ink-500">Ke: <strong>{{ item.email_tujuan || authStore.user?.email }}</strong> · {{ formatRelatif(item.created_at) }}</p>
          </div>
          <span class="shrink-0 rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-bold text-brand-700">
            Buka Email
          </span>
        </button>
      </div>
    </div>

    <!-- Informasi Tambahan -->
    <div class="rounded-xl border border-line bg-canvas p-4 text-xs text-ink-500 sm:flex sm:items-center sm:justify-between">
      <span>Peran akun: <strong class="text-ink">{{ roleInfo.label || authStore.role }}</strong></span>
      <span v-if="authStore.user?.created_at" class="mt-1 block sm:mt-0">
        Bergabung sejak: {{ formatTanggalWaktu(authStore.user.created_at) }}
      </span>
    </div>

    <ModalEmailPreview
      :tampil="!!emailPratinjau"
      :email="emailPratinjau"
      @tutup="emailPratinjau = null"
    />
  </div>
</template>

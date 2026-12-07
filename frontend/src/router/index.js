import { createRouter, createWebHistory } from 'vue-router'
import { useAuthStore } from '@/store/authStore'

import AppLayout from '@/components/common/AppLayout.vue'

// Halaman dimuat sesuai kebutuhan (lazy) agar peta dan grafik tidak membebani halaman login
const LoginView = () => import('@/views/auth/LoginView.vue')
const RegisterView = () => import('@/views/auth/RegisterView.vue')
const NotFoundView = () => import('@/views/NotFoundView.vue')

const BerandaPelapor = () => import('@/views/pelapor/BerandaPelapor.vue')
const BuatLaporanView = () => import('@/views/pelapor/BuatLaporanView.vue')
const RiwayatLaporanView = () => import('@/views/pelapor/RiwayatLaporanView.vue')

const DashboardAdmin = () => import('@/views/admin/DashboardAdmin.vue')
const VerifikasiLaporanView = () => import('@/views/admin/VerifikasiLaporanView.vue')
const PenugasanView = () => import('@/views/admin/PenugasanView.vue')
const SemuaLaporanView = () => import('@/views/admin/SemuaLaporanView.vue')
const PetaSebaranView = () => import('@/views/admin/PetaSebaranView.vue')
const KelolaPenggunaView = () => import('@/views/admin/KelolaPenggunaView.vue')

const DaftarTugasView = () => import('@/views/petugas/DaftarTugasView.vue')
const DetailTugasView = () => import('@/views/petugas/DetailTugasView.vue')
const ProfilView = () => import('@/views/ProfilView.vue')

const routes = [
  {
    path: '/',
    redirect: () => {
      const authStore = useAuthStore()
      return authStore.isLoggedIn ? authStore.halamanUtama : '/login'
    },
  },
  { path: '/login', name: 'login', component: LoginView, meta: { public: true, judul: 'Masuk' } },
  { path: '/register', name: 'register', component: RegisterView, meta: { public: true, judul: 'Daftar' } },

  {
    path: '/pelapor',
    component: AppLayout,
    meta: { role: 'pelapor' },
    children: [
      { path: '', name: 'beranda-pelapor', component: BerandaPelapor, meta: { judul: 'Beranda', deskripsi: 'Ringkasan laporan Anda' } },
      { path: 'buat-laporan', name: 'buat-laporan', component: BuatLaporanView, meta: { judul: 'Buat laporan', deskripsi: 'Laporkan kerusakan jalan di sekitar Anda' } },
      { path: 'riwayat', name: 'riwayat-laporan', component: RiwayatLaporanView, meta: { judul: 'Riwayat laporan', deskripsi: 'Pantau perkembangan setiap laporan' } },
      { path: 'profil', name: 'profil-pelapor', component: ProfilView, meta: { judul: 'Profil Saya', deskripsi: 'Kelola informasi akun dan password Anda' } },
    ],
  },

  {
    path: '/admin',
    component: AppLayout,
    meta: { role: 'admin' },
    children: [
      { path: '', name: 'dashboard-admin', component: DashboardAdmin, meta: { judul: 'Dashboard', deskripsi: 'Rekap dan pemantauan laporan kerusakan jalan' } },
      { path: 'verifikasi', name: 'verifikasi-laporan', component: VerifikasiLaporanView, meta: { judul: 'Verifikasi laporan', deskripsi: 'Periksa validitas dan duplikasi laporan masuk' } },
      { path: 'penugasan', name: 'penugasan', component: PenugasanView, meta: { judul: 'Penugasan', deskripsi: 'Tugaskan petugas lapangan untuk laporan yang valid' } },
      { path: 'laporan', name: 'semua-laporan', component: SemuaLaporanView, meta: { judul: 'Semua laporan', deskripsi: 'Pantau seluruh laporan dari awal sampai arsip' } },
      { path: 'peta', name: 'peta-sebaran', component: PetaSebaranView, meta: { judul: 'Peta sebaran', deskripsi: 'Sebaran titik kerusakan jalan di Kota Pekanbaru' } },
      { path: 'pengguna', name: 'kelola-pengguna', component: KelolaPenggunaView, meta: { judul: 'Kelola pengguna', deskripsi: 'Atur akun dan hak akses pengguna' } },
      { path: 'profil', name: 'profil-admin', component: ProfilView, meta: { judul: 'Profil Saya', deskripsi: 'Kelola informasi akun dan password Anda' } },
    ],
  },

  {
    path: '/petugas',
    component: AppLayout,
    meta: { role: 'petugas' },
    children: [
      { path: '', name: 'daftar-tugas', component: DaftarTugasView, meta: { judul: 'Daftar tugas', deskripsi: 'Tugas perbaikan yang ditugaskan kepada Anda' } },
      {
        path: 'tugas/:id',
        name: 'detail-tugas',
        component: DetailTugasView,
        props: true,
        meta: { judul: 'Detail tugas', deskripsi: 'Lokasi, kondisi kerusakan, dan laporan pengerjaan' },
      },
      { path: 'profil', name: 'profil-petugas', component: ProfilView, meta: { judul: 'Profil Saya', deskripsi: 'Kelola informasi akun dan password Anda' } },
    ],
  },

  { path: '/:pathMatch(.*)*', name: 'not-found', component: NotFoundView, meta: { public: true, judul: 'Halaman tidak ditemukan' } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const authStore = useAuthStore()

  // Sesi yang token-nya sudah kedaluwarsa dibersihkan agar tidak terjebak di halaman terkunci
  if (authStore.token && !authStore.isLoggedIn) authStore.logout()

  // Halaman login/daftar tidak perlu ditampilkan lagi kepada pengguna yang sudah masuk
  if ((to.name === 'login' || to.name === 'register') && authStore.isLoggedIn) {
    return authStore.halamanUtama
  }
  if (to.meta.public) return true

  if (!authStore.isLoggedIn) return { name: 'login', query: to.fullPath !== '/' ? { lanjut: to.fullPath } : {} }

  // Peran yang tidak sesuai diarahkan ke beranda perannya sendiri
  const rolePerlu = to.matched.map((rute) => rute.meta.role).find(Boolean)
  if (rolePerlu && rolePerlu !== authStore.role) return authStore.halamanUtama

  return true
})

router.afterEach((to) => {
  document.title = `${to.meta.judul ? `${to.meta.judul} | ` : ''}Pelaporan Kerusakan Jalan - Dishub Pekanbaru`
})

export default router

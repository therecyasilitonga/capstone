/*
 * Uji alur end-to-end terhadap server yang sedang berjalan.
 *
 *   1. jalankan server   : npm run dev
 *   2. buat akun admin   : npm run seed
 *   3. jalankan uji ini  : npm run uji
 *
 * Skrip ini membuat akun dan laporan baru dengan email acak, sehingga aman
 * dijalankan berulang kali. Gunakan database pengembangan, bukan produksi.
 */
const BASE = process.env.API_URL || 'http://localhost:5000/api';
const ADMIN = { email: 'admin@dishubpekanbaru.go.id', password: 'admin123' };
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
  'base64'
);

let lulus = 0;
let gagal = 0;

function cek(kondisi, keterangan) {
  if (kondisi) {
    lulus += 1;
    console.log(`  \u2713 ${keterangan}`);
  } else {
    gagal += 1;
    console.log(`  \u2717 ${keterangan}`);
  }
}

async function api(metode, jalur, { token, json, form } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  let body;
  if (json) {
    headers['Content-Type'] = 'application/json';
    body = JSON.stringify(json);
  } else if (form) {
    body = form;
  }
  const res = await fetch(`${BASE}${jalur}`, { method: metode, headers, body });
  const data = await res.json().catch(() => ({}));
  return { status: res.status, ...data };
}

async function masuk(kredensial) {
  const res = await api('POST', '/auth/login', { json: kredensial });
  return res.data?.token;
}

function formLaporan(lat, lng, jenis = 'Jalan berlubang', denganFoto = true) {
  const form = new FormData();
  form.append('jenis_kerusakan', jenis);
  form.append('deskripsi', 'Lubang cukup dalam di tengah jalan, membahayakan pengendara.');
  form.append('lokasi_lat', String(lat));
  form.append('lokasi_lng', String(lng));
  form.append('kecamatan', 'Sukajadi');
  if (denganFoto) form.append('foto', new Blob([PNG], { type: 'image/png' }), 'foto.png');
  return form;
}

async function jalankan() {
  const unik = Date.now();
  const emailA = `uji.a.${unik}@contoh.id`;
  const emailB = `uji.b.${unik}@contoh.id`;
  const emailPetugas = `uji.p.${unik}@dishub.id`;
  const emailPetugas2 = `uji.q.${unik}@dishub.id`;

  console.log('\nAutentikasi');
  const kesehatan = await api('GET', '/health');
  cek(kesehatan.status === 200, 'server aktif');

  let res = await api('POST', '/auth/register', { json: { nama: 'Warga A', email: emailA, password: 'rahasia1' } });
  cek(res.status === 201 && res.data.role === 'pelapor', 'registrasi pelapor berhasil');
  res = await api('POST', '/auth/register', { json: { nama: 'Warga A', email: emailA, password: 'rahasia1' } });
  cek(res.status === 409, 'email ganda ditolak (409)');
  res = await api('POST', '/auth/register', { json: { nama: 'X', email: 'bukan-email', password: 'rahasia1' } });
  cek(res.status === 400, 'format email salah ditolak (400)');
  res = await api('POST', '/auth/register', { json: { nama: 'X', email: `x${unik}@contoh.id`, password: '123' } });
  cek(res.status === 400, 'password pendek ditolak (400)');
  await api('POST', '/auth/register', { json: { nama: 'Warga B', email: emailB, password: 'rahasia1' } });

  res = await api('POST', '/auth/login', { json: { email: ADMIN.email, password: 'salah' } });
  cek(res.status === 401, 'login password salah ditolak (401)');

  const tokenAdmin = await masuk(ADMIN);
  const tokenA = await masuk({ email: emailA, password: 'rahasia1' });
  const tokenB = await masuk({ email: emailB, password: 'rahasia1' });
  cek(Boolean(tokenAdmin && tokenA && tokenB), 'login admin dan pelapor menghasilkan token');

  console.log('\nKelola pengguna');
  res = await api('POST', '/users', { token: tokenAdmin, json: { nama: 'Petugas Uji', email: emailPetugas, password: 'petugas1', role: 'petugas' } });
  cek(res.status === 201 && res.data.role === 'petugas', 'admin membuat akun petugas');
  const idPetugas = res.data?.id;
  res = await api('POST', '/users', { token: tokenAdmin, json: { nama: 'Petugas Uji 2', email: emailPetugas2, password: 'petugas1', role: 'petugas' } });
  const idPetugas2 = res.data?.id;
  res = await api('POST', '/users', { token: tokenA, json: { nama: 'Z', email: 'z@z.id', password: '123456', role: 'admin' } });
  cek(res.status === 403, 'pelapor tidak boleh membuat akun (403)');
  const tokenPetugas = await masuk({ email: emailPetugas, password: 'petugas1' });
  const tokenPetugas2 = await masuk({ email: emailPetugas2, password: 'petugas1' });

  res = await api('GET', '/auth/profile', { token: tokenAdmin });
  const idAdmin = res.data?.id;
  res = await api('PATCH', `/users/${idAdmin}/role`, { token: tokenAdmin, json: { role: 'pelapor' } });
  cek(res.status === 400, 'admin tidak dapat mengubah role dirinya sendiri');
  res = await api('PATCH', '/users/abc/role', { token: tokenAdmin, json: { role: 'pelapor' } });
  cek(res.status === 400, 'ID non-angka ditolak (400), bukan galat 500');

  console.log('\nPelaporan');
  res = await api('POST', '/laporan', { token: tokenA, form: formLaporan(0.5071, 101.4478) });
  cek(res.status === 201, 'pelapor A mengirim laporan dengan foto');
  const laporanA = res.data;
  cek(laporanA?.status === 'menunggu_verifikasi', 'status awal menunggu_verifikasi');
  cek(laporanA?.prioritas === 'tinggi', 'prioritas otomatis tinggi untuk jalan berlubang');
  cek(laporanA?.jenis_kerusakan === 'Jalan berlubang', 'field jenis_kerusakan terisi');
  cek(/^\/uploads\/laporan\//.test(laporanA?.foto_url || ''), 'foto tersimpan dan foto_url terisi');
  cek(Math.abs(new Date(laporanA?.created_at) - Date.now()) < 60000, 'waktu created_at sesuai waktu sekarang (zona waktu benar)');

  res = await api('POST', '/laporan', { token: tokenA, form: formLaporan(99, 101) });
  cek(res.status === 400, 'koordinat di luar Indonesia ditolak (400)');
  res = await api('POST', '/laporan', { token: tokenAdmin, form: formLaporan(0.5, 101.4) });
  cek(res.status === 403, 'admin tidak boleh membuat laporan (403)');

  res = await api('POST', '/laporan', { token: tokenB, form: formLaporan(0.50715, 101.44785, 'Jalan berlubang', false) });
  const laporanB = res.data;
  cek(res.status === 201, 'pelapor B mengirim laporan berdekatan tanpa foto');

  console.log('\nHak akses');
  res = await api('GET', '/laporan', { token: tokenA });
  cek(res.data?.every((item) => item.id_pelapor === laporanA.id_pelapor), 'pelapor hanya melihat laporan miliknya');
  res = await api('GET', `/laporan?id_pelapor=${laporanB.id_pelapor}`, { token: tokenA });
  cek(res.data?.every((item) => item.id_pelapor === laporanA.id_pelapor), 'parameter id_pelapor tidak bisa dipakai mengintip laporan orang lain');
  res = await api('GET', `/laporan/${laporanA.id}`, { token: tokenB });
  cek(res.status === 403, 'pelapor B tidak boleh membuka laporan A (403)');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenA, json: { status: 'selesai' } });
  cek(res.status === 403, 'pelapor tidak boleh mengubah status (403)');
  res = await api('GET', '/laporan', { token: tokenPetugas });
  cek(res.status === 200 && res.data.length === 0, 'petugas baru belum melihat tugas apa pun');
  res = await api('GET', '/dashboard/rekap', { token: tokenA });
  cek(res.status === 403, 'dashboard hanya untuk admin (403)');
  res = await api('GET', '/laporan');
  cek(res.status === 401, 'tanpa token ditolak (401)');

  console.log('\nVerifikasi admin');
  res = await api('GET', `/laporan/${laporanA.id}`, { token: tokenAdmin });
  cek(res.status === 200 && res.data.riwayat?.length === 1, 'admin membuka detail beserta riwayat');
  cek(res.data?.kemungkinan_duplikat?.some((d) => d.id === laporanB.id), 'laporan B terdeteksi sebagai kemungkinan duplikat');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenAdmin, json: { status: 'selesai' } });
  cek(res.status === 400, 'lompat status menunggu_verifikasi -> selesai ditolak (400)');
  res = await api('PATCH', `/laporan/${laporanB.id}/status`, { token: tokenAdmin, json: { status: 'ditolak' } });
  cek(res.status === 400, 'penolakan tanpa alasan ditolak (400)');
  res = await api('PATCH', `/laporan/${laporanB.id}/status`, { token: tokenAdmin, json: { status: 'ditolak', catatan: `Duplikat dengan laporan #${laporanA.id}` } });
  cek(res.status === 200 && res.data.status === 'ditolak', 'admin menolak laporan duplikat dengan alasan');
  cek(res.data?.jenis_kerusakan === 'Jalan berlubang' && res.data?.pelapor?.nama, 'respons status memuat relasi lengkap');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenAdmin, json: { status: 'valid', prioritas: 'sedang' } });
  cek(res.status === 200 && res.data.status === 'valid' && res.data.prioritas === 'sedang', 'admin memvalidasi dan menyesuaikan prioritas');

  console.log('\nPenugasan');
  res = await api('GET', '/laporan/petugas-tersedia', { token: tokenAdmin });
  cek(res.data?.some((p) => p.id === idPetugas && p.tugas_aktif === 0), 'daftar petugas memuat beban tugas aktif');
  res = await api('PATCH', `/laporan/${laporanB.id}/tugaskan`, { token: tokenAdmin, json: { id_petugas: idPetugas } });
  cek(res.status === 400, 'laporan ditolak tidak dapat ditugaskan (400)');
  res = await api('PATCH', `/laporan/${laporanA.id}/tugaskan`, { token: tokenAdmin, json: { id_petugas: idPetugas2, catatan: 'Prioritaskan sebelum hujan' } });
  cek(res.status === 200 && res.data.status === 'ditugaskan', 'admin menugaskan petugas');
  res = await api('PATCH', `/laporan/${laporanA.id}/tugaskan`, { token: tokenAdmin, json: { id_petugas: idPetugas } });
  cek(res.status === 200 && res.data.id_petugas === idPetugas, 'tugas dapat dialihkan sebelum perbaikan dimulai');

  console.log('\nPengerjaan petugas');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenPetugas2, json: { status: 'dalam_perbaikan' } });
  cek(res.status === 403, 'petugas lain tidak boleh mengerjakan tugas ini (403)');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenPetugas, json: { status: 'selesai' } });
  cek(res.status === 400, 'petugas tidak boleh langsung selesai tanpa mulai perbaikan');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenPetugas, json: { status: 'dalam_perbaikan', catatan: 'Tim menuju lokasi' } });
  cek(res.status === 200 && res.data.status === 'dalam_perbaikan', 'petugas memulai perbaikan');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenPetugas, json: { status: 'selesai' } });
  cek(res.status === 400, 'selesai tanpa bukti ditolak (400)');

  const formBukti = new FormData();
  formBukti.append('bukti', new Blob([PNG], { type: 'image/png' }), 'bukti.png');
  res = await api('POST', `/laporan/${laporanA.id}/bukti`, { token: tokenPetugas2, form: formBukti });
  cek(res.status === 403, 'petugas lain tidak boleh mengunggah bukti (403)');
  const formBukti2 = new FormData();
  formBukti2.append('bukti', new Blob([PNG], { type: 'image/png' }), 'bukti.png');
  res = await api('POST', `/laporan/${laporanA.id}/bukti`, { token: tokenPetugas, form: formBukti2 });
  cek(res.status === 200 && res.data.bukti_url, 'petugas mengunggah bukti perbaikan');
  const urlBukti = res.data?.bukti_url;
  const fileRes = await fetch(`${BASE.replace(/\/api$/, '')}${urlBukti}`);
  cek(fileRes.status === 200, 'file bukti dapat diakses lewat /uploads');
  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenPetugas, json: { status: 'selesai', catatan: 'Lubang sudah ditambal' } });
  cek(res.status === 200 && res.data.status === 'selesai', 'petugas menandai selesai');

  console.log('\nUmpan balik dan arsip');
  res = await api('POST', `/laporan/${laporanA.id}/feedback`, { token: tokenA, json: { rating: 9 } });
  cek(res.status === 400, 'rating di luar 1-5 ditolak');
  res = await api('POST', `/laporan/${laporanA.id}/feedback`, { token: tokenB, json: { rating: 5 } });
  cek(res.status === 403, 'pelapor lain tidak boleh menilai (403)');
  res = await api('POST', `/laporan/${laporanA.id}/feedback`, { token: tokenA, json: { rating: 5, ulasan: 'Cepat dan rapi' } });
  cek(res.status === 200 && res.data.rating === 5, 'pelapor memberi rating dan ulasan');
  res = await api('POST', `/laporan/${laporanA.id}/feedback`, { token: tokenA, json: { rating: 4 } });
  cek(res.status === 409, 'penilaian kedua ditolak (409)');
  res = await api('POST', `/laporan/${laporanB.id}/feedback`, { token: tokenB, json: { rating: 5 } });
  cek(res.status === 400, 'laporan ditolak tidak dapat dinilai (400)');

  res = await api('PATCH', `/laporan/${laporanA.id}/status`, { token: tokenAdmin, json: { status: 'diarsipkan' } });
  cek(res.status === 200 && res.data.status === 'diarsipkan', 'admin mengarsipkan laporan selesai');
  res = await api('GET', `/laporan/${laporanA.id}`, { token: tokenA });
  const statusRiwayat = res.data?.riwayat?.map((r) => r.status_baru).join(' > ');
  cek(
    statusRiwayat === 'menunggu_verifikasi > valid > ditugaskan > ditugaskan > dalam_perbaikan > selesai > diarsipkan',
    `riwayat status lengkap dan berurutan (${statusRiwayat})`
  );
  cek(res.data?.riwayat?.every((r) => r.pengubah?.nama), 'setiap riwayat memuat nama pengubah');

  console.log('\nDashboard');
  res = await api('GET', '/dashboard/rekap', { token: tokenAdmin });
  const d = res.data || {};
  cek(res.status === 200 && Array.isArray(d.labels) && Array.isArray(d.tabel), 'bentuk lama (labels, data, tabel) tetap tersedia');
  cek(d.ringkasan?.total >= 2 && d.ringkasan?.selesai >= 1, 'ringkasan memuat total dan selesai (laporan diarsipkan tetap dihitung selesai)');
  cek(d.tren?.length === 6, 'tren 6 bulan terakhir tersedia');
  cek(Array.isArray(d.per_status) && Array.isArray(d.per_kategori) && Array.isArray(d.per_prioritas), 'rekap per status, kategori, prioritas tersedia');
  cek(d.per_petugas?.some((p) => p.id === idPetugas && p.selesai === 1), 'rekap kinerja petugas akurat');

  console.log(`\nHasil: ${lulus} lulus, ${gagal} gagal`);
  process.exit(gagal > 0 ? 1 : 0);
}

jalankan().catch((error) => {
  console.error('Uji berhenti karena galat:', error.message);
  process.exit(1);
});

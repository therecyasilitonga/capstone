const fs = require('fs');
const path = require('path');
const nodemailer = require('nodemailer');
const Notifikasi = require('../models/notifikasiModel');

let transporter = null;

function deteksiProvider() {
  const mode = (process.env.EMAIL_MODE || '').trim().toLowerCase();
  if (mode === 'simulasi') return 'simulasi';

  if ((process.env.BREVO_API_KEY || '').trim()) return 'brevo_api';

  const user = (process.env.EMAIL_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
  if (!user || !pass) {
    return 'simulasi';
  }

  const host = (process.env.EMAIL_HOST || '').trim().toLowerCase();
  const service = (process.env.EMAIL_SERVICE || '').trim().toLowerCase();
  if (host.includes('brevo.com')) return 'brevo';
  if (service === 'gmail') return 'gmail';
  if (host) return 'smtp';
  if (service) return service;
  return 'simulasi';
}

function parseEmailFrom() {
  const raw = (
    process.env.EMAIL_FROM ||
    `"Dishub Kota Pekanbaru" <${(process.env.EMAIL_USER || 'lieteyee@gmail.com').trim()}>`
  ).trim();
  const match = raw.match(/^(?:"?([^"]*)"?\s*)?<([^>]+)>$/);
  if (match) {
    return {
      raw,
      name: (match[1] || 'Dishub Kota Pekanbaru').trim(),
      email: match[2].trim(),
    };
  }
  return { raw, name: 'Dishub Kota Pekanbaru', email: raw };
}

function buatTransporter() {
  const user = (process.env.EMAIL_USER || '').trim();
  const pass = (process.env.EMAIL_PASS || '').replace(/\s+/g, '');
  const service = (process.env.EMAIL_SERVICE || '').trim();
  const host = (process.env.EMAIL_HOST || '').trim();

  if (!user || !pass) {
    return null;
  }

  if (service && !host) {
    return nodemailer.createTransport({
      service,
      auth: { user, pass },
    });
  }

  if (host) {
    const port = Number(process.env.EMAIL_PORT) || 587;
    const secure = process.env.EMAIL_SECURE === 'true' || port === 465;
    return nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      tls: {
        rejectUnauthorized: process.env.NODE_ENV === 'production',
      },
    });
  }

  return null;
}

function getTransporter() {
  if (!transporter) {
    transporter = buatTransporter();
  }
  return transporter;
}

function resetTransporter() {
  transporter = null;
  return getTransporter();
}

function escapeHtml(teks) {
  return String(teks ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const META_STATUS = {
  menunggu_verifikasi: { label: 'Menunggu Verifikasi', bg: '#fef3c7', text: '#92400e', border: '#fde68a' },
  valid: { label: 'Valid / Terverifikasi Admin', bg: '#dbeafe', text: '#1e40af', border: '#bfdbfe' },
  ditugaskan: { label: 'Ditugaskan ke Petugas', bg: '#e0e7ff', text: '#3730a3', border: '#c7d2fe' },
  dalam_perbaikan: { label: 'Sedang Diperbaiki', bg: '#ffedd5', text: '#9a3412', border: '#fed7aa' },
  bukti_diunggah: { label: 'Bukti Perbaikan Diunggah', bg: '#ecfeff', text: '#155e75', border: '#a5f3fc' },
  menunggu_verifikasi_akhir: { label: 'Menunggu Verifikasi Perbaikan', bg: '#fef3c7', text: '#b45309', border: '#fde68a' },
  selesai: { label: 'Diverifikasi & Selesai', bg: '#dcfce7', text: '#166534', border: '#bbf7d0' },
  ditolak: { label: 'Ditolak', bg: '#fee2e2', text: '#991b1b', border: '#fecaca' },
  diarsipkan: { label: 'Diarsipkan', bg: '#f3f4f6', text: '#374151', border: '#e5e7eb' },
};

function buatTautanLaporan(rincian = {}) {
  const base = (process.env.FRONTEND_URL || 'http://localhost:5173')
    .split(',')[0]
    .trim()
    .replace(/\/$/, '');

  const idNum = Number(rincian.id_laporan);
  if (!Number.isInteger(idNum) || idNum <= 0) return base;

  if (rincian.tujuan_peran === 'petugas') return `${base}/petugas/tugas/${idNum}`;
  if (rincian.tujuan_peran === 'admin') return `${base}/admin/verifikasi`;
  return `${base}/pelapor/riwayat?buka=${idNum}`;
}

function buatTemplateEmailHtml({ judul, pesan, rincian = {}, status = null }) {
  const meta = status && META_STATUS[status] ? META_STATUS[status] : null;
  const urlTautan = buatTautanLaporan(rincian);
  const labelTombol = Number.isInteger(Number(rincian.id_laporan))
    ? 'Lihat Detail Laporan'
    : 'Buka Sistem Pelaporan';

  const paragrafHtml = String(pesan || '')
    .split('\n\n')
    .map(
      (p) =>
        `<p style="margin: 0 0 14px 0; line-height: 1.6; color: #374151; font-size: 15px;">${escapeHtml(p).replace(
          /\n/g,
          '<br/>'
        )}</p>`
    )
    .join('');

  let badgeStatusHtml = '';
  if (meta) {
    badgeStatusHtml = `
      <div style="margin-bottom: 20px;">
        <span style="display: inline-block; padding: 6px 14px; border-radius: 9999px; font-weight: 600; font-size: 13px; background-color: ${meta.bg}; color: ${meta.text}; border: 1px solid ${meta.border};">
          Status: ${escapeHtml(meta.label)}
        </span>
      </div>
    `;
  }

  let rincianTabelHtml = '';
  const baris = [];
  if (rincian.id_laporan) baris.push(['Nomor Tiket', `#${rincian.id_laporan}`]);
  if (rincian.jenis_kerusakan) baris.push(['Jenis Kerusakan', rincian.jenis_kerusakan]);
  if (rincian.kecamatan) baris.push(['Kecamatan', rincian.kecamatan]);
  if (rincian.nama_petugas) baris.push(['Petugas Lapangan', rincian.nama_petugas]);
  if (rincian.koordinat) baris.push(['Koordinat Lokasi', rincian.koordinat]);
  if (rincian.catatan) baris.push(['Catatan', rincian.catatan]);

  if (baris.length > 0) {
    const trs = baris
      .map(
        ([label, nilai]) => `
        <tr>
          <td style="padding: 10px 12px; font-size: 13px; color: #6b7280; font-weight: 500; border-bottom: 1px solid #f3f4f6; width: 38%;">${escapeHtml(
            label
          )}</td>
          <td style="padding: 10px 12px; font-size: 13px; color: #111827; font-weight: 600; border-bottom: 1px solid #f3f4f6;">${escapeHtml(
            nilai
          )}</td>
        </tr>`
      )
      .join('');

    rincianTabelHtml = `
      <table style="width: 100%; border-collapse: collapse; margin-top: 16px; margin-bottom: 24px; background-color: #f9fafb; border-radius: 8px; overflow: hidden; border: 1px solid #e5e7eb;">
        <tbody>
          ${trs}
        </tbody>
      </table>
    `;
  }

  return `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(judul)}</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f1f5f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1e293b;">
  <table role="presentation" style="width: 100%; border-collapse: collapse; background-color: #f1f5f9; padding: 24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" style="max-width: 580px; width: 100%; border-collapse: collapse; background-color: #ffffff; border-radius: 12px; overflow: hidden; box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06); border: 1px solid #e2e8f0;">
          
          <!-- Header -->
          <tr>
            <td style="background: linear-gradient(135deg, #1e3a8a 0%, #2563eb 100%); padding: 28px 32px; text-align: left;">
              <table role="presentation" style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td>
                    <span style="font-size: 12px; text-transform: uppercase; letter-spacing: 1.5px; color: #93c5fd; font-weight: 700; display: block; margin-bottom: 4px;">SISTEM PELAPORAN KERUSAKAN JALAN</span>
                    <h1 style="margin: 0; color: #ffffff; font-size: 20px; font-weight: 700;">Dinas Perhubungan Kota Pekanbaru</h1>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Konten Utama -->
          <tr>
            <td style="padding: 32px;">
              <h2 style="margin: 0 0 16px 0; color: #0f172a; font-size: 18px; font-weight: 700;">${escapeHtml(judul)}</h2>
              
              ${badgeStatusHtml}

              <div style="margin-bottom: 20px;">
                ${paragrafHtml}
              </div>

              ${rincianTabelHtml}

              <!-- Tombol Tautan -->
              <div style="margin-top: 24px; text-align: center;">
                <a href="${escapeHtml(urlTautan)}" style="display: inline-block; background-color: #2563eb; color: #ffffff; text-decoration: none; font-size: 14px; font-weight: 600; padding: 12px 28px; border-radius: 8px; box-shadow: 0 2px 4px rgba(37, 99, 235, 0.2);">
                  ${escapeHtml(labelTombol)}
                </a>
              </div>
            </td>
          </tr>

          <!-- Garis Pemisah -->
          <tr>
            <td style="padding: 0 32px;">
              <div style="border-top: 1px solid #e2e8f0;"></div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding: 24px 32px; background-color: #f8fafc; text-align: center;">
              <p style="margin: 0 0 6px 0; font-size: 12px; color: #64748b;">
                Pemberitahuan otomatis dari <strong>Dinas Perhubungan Kota Pekanbaru</strong>
              </p>
              <p style="margin: 0; font-size: 11px; color: #94a3b8;">
                Email ini dikirim secara otomatis ke alamat email terdaftar Anda. Mohon tidak membalas email ini secara langsung.
              </p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

async function kirimViaBrevoApi({ emailTujuan, subjek, pesan, html }) {
  const apiKey = (process.env.BREVO_API_KEY || '').trim();
  const sender = parseEmailFrom();

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      accept: 'application/json',
      'content-type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      sender: { name: sender.name, email: sender.email },
      to: [{ email: emailTujuan }],
      subject: subjek,
      htmlContent: html,
      textContent: pesan,
    }),
  });

  const body = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(body.message || `Brevo API error (${res.status})`);
  }
  return { messageId: body.messageId || 'brevo-api-ok' };
}

/*
 * Mengirim notifikasi email melalui Mode Simulasi (Kotak Masuk Web), Brevo API,
 * atau SMTP. Fungsi ini tidak pernah melempar galat agar proses utama laporan
 * tidak terganggu.
 */
async function kirimNotifikasiStatus(emailTujuan, subjek, pesan, rincian = {}) {
  const html = buatTemplateEmailHtml({
    judul: subjek,
    pesan,
    rincian,
    status: rincian.status || null,
  });

  const provider = deteksiProvider();

  if (provider === 'simulasi') {
    const messageId = `simulasi-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    console.log(`[SIMULASI EMAIL TERKIRIM] Ke: ${emailTujuan} | Subjek: ${subjek}`);
    return {
      terkirim: true,
      simulasi: true,
      mode: 'simulasi',
      html,
      info: { messageId },
    };
  }

  if (provider === 'brevo_api') {
    try {
      const info = await kirimViaBrevoApi({ emailTujuan, subjek, pesan, html });
      console.log(`[NOTIFIKASI BREVO API TERKIRIM] Ke: ${emailTujuan} | Id: ${info.messageId}`);
      return { terkirim: true, simulasi: false, mode: 'brevo_api', html, info };
    } catch (error) {
      console.error(`[NOTIFIKASI BREVO API GAGAL] Ke: ${emailTujuan} | Galat:`, error.message);
      return { terkirim: false, simulasi: false, mode: 'brevo_api', html, error: error.message };
    }
  }

  const trans = getTransporter();
  if (!trans) {
    const messageId = `simulasi-${Date.now()}`;
    console.log(`[SIMULASI EMAIL TERKIRIM] Ke: ${emailTujuan} | Subjek: ${subjek}`);
    return { terkirim: true, simulasi: true, mode: 'simulasi', html, info: { messageId } };
  }

  const fromAddress = parseEmailFrom().raw;

  try {
    const info = await trans.sendMail({
      from: fromAddress,
      to: emailTujuan,
      subject: subjek,
      text: pesan,
      html,
    });
    console.log(`[NOTIFIKASI EMAIL TERKIRIM] Ke: ${emailTujuan} | Id: ${info.messageId}`);
    return { terkirim: true, simulasi: false, mode: 'smtp', html, info };
  } catch (error) {
    console.error(`[NOTIFIKASI EMAIL GAGAL] Ke: ${emailTujuan} | Galat:`, error.message);
    return { terkirim: false, simulasi: false, mode: 'smtp', html, error: error.message };
  }
}

/*
 * Mencatat notifikasi ke tabel `notifikasi` di database sekaligus mengirimkan
 * (atau mensimulasikan) email ke alamat email pengguna terdaftar.
 */
async function kirimDanCatatNotifikasi({
  id_user,
  emailTujuan,
  id_laporan = null,
  judul,
  pesan,
  status = null,
  rincian = {},
  kirimEmail = true,
}) {
  let hasilEmail = { terkirim: false, mode: 'aplikasi', html: null, alasan: 'Notifikasi aplikasi' };

  if (kirimEmail && emailTujuan) {
    hasilEmail = await kirimNotifikasiStatus(emailTujuan, judul, pesan, {
      ...rincian,
      id_laporan: rincian.id_laporan ?? id_laporan,
      status: rincian.status ?? status,
    });
  }

  if (id_user !== undefined && id_user !== null) {
    try {
      const judulRingkas = String(judul || '').replace(/^\[Dishub Pekanbaru\]\s*/i, '');
      const infoEmail =
        hasilEmail.mode === 'simulasi'
          ? `Simulasi Email ke ${emailTujuan}`
          : hasilEmail.terkirim
          ? `Email terkirim ke ${emailTujuan}`
          : hasilEmail.error || hasilEmail.alasan || 'Notifikasi aplikasi';

      await Notifikasi.create({
        id_user,
        id_laporan: Number.isInteger(Number(id_laporan)) ? Number(id_laporan) : null,
        judul: judulRingkas.slice(0, 255),
        pesan,
        status_laporan: status,
        email_tujuan: emailTujuan || null,
        html_email: hasilEmail.html || null,
        mode_kirim: hasilEmail.mode || 'simulasi',
        preview_url: hasilEmail.previewUrl || null,
        email_terkirim: Boolean(hasilEmail.terkirim),
        info_email: infoEmail,
        sudah_dibaca: false,
      });
    } catch (err) {
      console.error('Gagal menyimpan riwayat notifikasi ke database:', err.message);
    }
  }

  return hasilEmail;
}

async function verifikasiKoneksiEmail() {
  const provider = deteksiProvider();

  if (provider === 'simulasi') {
    return {
      terhubung: true,
      simulasi: true,
      provider: 'simulasi',
      pesan: 'Mode Simulasi Email aktif — setiap notifikasi verifikasi & perbaikan otomatis tercatat dan pratinjau email HTML bisa dibuka langsung di web.',
    };
  }

  if (provider === 'brevo_api') {
    const brevoApiKey = (process.env.BREVO_API_KEY || '').trim();
    try {
      const res = await fetch('https://api.brevo.com/v3/account', {
        headers: { accept: 'application/json', 'api-key': brevoApiKey },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        return {
          terhubung: false,
          simulasi: false,
          provider,
          pesan: `Brevo API gagal: ${body.message || `HTTP ${res.status}`}`,
        };
      }
      return {
        terhubung: true,
        simulasi: false,
        provider,
        pesan: `Koneksi Brevo API berhasil terhubung (${body.email || 'Akun aktif'})!`,
      };
    } catch (error) {
      return {
        terhubung: false,
        simulasi: false,
        provider,
        pesan: `Koneksi ke Brevo API gagal: ${error.message}`,
      };
    }
  }

  const trans = getTransporter();
  if (!trans) {
    return {
      terhubung: true,
      simulasi: true,
      provider: 'simulasi',
      pesan: 'Mode Simulasi Email aktif.',
    };
  }

  try {
    await trans.verify();
    return {
      terhubung: true,
      simulasi: false,
      provider,
      pesan:
        provider === 'brevo'
          ? 'Koneksi ke server Brevo SMTP berhasil terhubung dan aktif!'
          : 'Koneksi ke server email (SMTP) berhasil terhubung dan aktif!',
    };
  } catch (error) {
    return {
      terhubung: false,
      simulasi: false,
      provider,
      pesan: `Koneksi SMTP gagal: ${error.message}`,
      kode: error.code,
    };
  }
}

function perbaruiBarisEnv(isi, kunci, nilai) {
  const regex = new RegExp(`^${kunci}=.*$`, 'm');
  const barisBaru = `${kunci}=${nilai}`;
  if (regex.test(isi)) {
    return isi.replace(regex, barisBaru);
  }
  return `${isi.trimEnd()}\n${barisBaru}\n`;
}

async function simpanKonfigurasiEmail({
  provider = 'simulasi',
  emailUser = '',
  emailPass = '',
  emailFrom = '',
  emailHost = '',
  emailPort = 587,
  emailSecure = false,
  brevoApiKey = '',
}) {
  let emailMode = provider === 'simulasi' ? 'simulasi' : 'aktif';
  let service = '';
  let host = '';
  let port = String(Number(emailPort) || 587);
  let secure = emailSecure ? 'true' : 'false';
  let userBersih = (emailUser || '').trim();
  let passBersih = (emailPass || '').replace(/\s+/g, '');
  let apiKeyBersih = (brevoApiKey || '').trim();

  if (provider === 'simulasi') {
    host = 'smtp-relay.brevo.com';
    apiKeyBersih = '';
    passBersih = '';
  } else if (provider === 'brevo_api') {
    host = 'smtp-relay.brevo.com';
  } else if (provider === 'brevo') {
    host = 'smtp-relay.brevo.com';
    port = '587';
    secure = 'false';
    apiKeyBersih = '';
  } else if (provider === 'gmail') {
    service = 'gmail';
    host = '';
    apiKeyBersih = '';
  } else {
    host = (emailHost || '').trim();
    apiKeyBersih = '';
  }

  const emailDefaultPengirim =
    (emailFrom || '').trim() ||
    (userBersih.includes('@') && !userBersih.endsWith('@smtp-brevo.com')
      ? `"Dishub Kota Pekanbaru" <${userBersih}>`
      : parseEmailFrom().raw);

  process.env.EMAIL_MODE = emailMode;
  process.env.EMAIL_SERVICE = service;
  process.env.EMAIL_HOST = host;
  process.env.EMAIL_PORT = port;
  process.env.EMAIL_SECURE = secure;
  process.env.EMAIL_USER = userBersih;
  process.env.EMAIL_PASS = passBersih;
  process.env.EMAIL_FROM = emailDefaultPengirim;
  process.env.BREVO_API_KEY = apiKeyBersih;

  const envPath = path.join(__dirname, '..', '..', '.env');
  try {
    let isi = fs.existsSync(envPath) ? fs.readFileSync(envPath, 'utf8') : '';
    isi = perbaruiBarisEnv(isi, 'EMAIL_MODE', emailMode);
    isi = perbaruiBarisEnv(isi, 'EMAIL_SERVICE', service);
    isi = perbaruiBarisEnv(isi, 'EMAIL_HOST', host);
    isi = perbaruiBarisEnv(isi, 'EMAIL_PORT', port);
    isi = perbaruiBarisEnv(isi, 'EMAIL_SECURE', secure);
    isi = perbaruiBarisEnv(isi, 'EMAIL_USER', userBersih);
    isi = perbaruiBarisEnv(isi, 'EMAIL_PASS', passBersih);
    isi = perbaruiBarisEnv(isi, 'EMAIL_FROM', emailDefaultPengirim);
    isi = perbaruiBarisEnv(isi, 'BREVO_API_KEY', apiKeyBersih);
    fs.writeFileSync(envPath, isi, 'utf8');
  } catch (err) {
    console.error('Gagal menulis file .env:', err.message);
  }

  resetTransporter();
  return verifikasiKoneksiEmail();
}

function pesanPerubahanStatus(status, catatan, statusSebelumnya = null) {
  let dasar;

  if (status === 'dalam_perbaikan' && statusSebelumnya === 'menunggu_verifikasi_akhir') {
    dasar =
      'Admin Dinas Perhubungan telah memeriksa hasil perbaikan dan meminta petugas lapangan melakukan PERBAIKAN ULANG (revisi) agar kualitas perbaikan di lokasi lebih maksimal.';
  } else if (status === 'selesai' && statusSebelumnya === 'menunggu_verifikasi_akhir') {
    dasar =
      'Hasil perbaikan jalan atas laporan Anda telah DIVERIFIKASI dan DISETUJUI oleh Admin Dinas Perhubungan Kota Pekanbaru. Status laporan kini SELESAI. Silakan buka sistem untuk melihat foto hasil perbaikan serta memberikan penilaian!';
  } else {
    const daftarPesan = {
      menunggu_verifikasi:
        'Laporan Anda telah berhasil terdaftar di sistem dan sedang menunggu verifikasi oleh tim Dinas Perhubungan Kota Pekanbaru.',
      valid:
        'Laporan Anda telah DIVERIFIKASI oleh tim Admin Dinas Perhubungan dan dinyatakan VALID. Laporan Anda akan segera ditugaskan kepada petugas lapangan untuk penanganan.',
      ditolak:
        'Mohon maaf, setelah proses verifikasi oleh Admin, laporan Anda DITOLAK karena tidak memenuhi kriteria verifikasi atau merupakan duplikasi dari laporan lain yang sedang ditangani.',
      ditugaskan:
        'Laporan Anda telah DITUGASKAN kepada petugas lapangan untuk segera ditindaklanjuti dan dilakukan perbaikan di lokasi.',
      dalam_perbaikan:
        'Petugas lapangan Dinas Perhubungan telah tiba dan saat ini sedang mengerjakan proses perbaikan langsung di lokasi yang Anda laporkan.',
      menunggu_verifikasi_akhir:
        'Petugas lapangan telah menyelesaikan pengerjaan perbaikan dan mengunggah foto bukti. Saat ini hasil perbaikan sedang dalam tahap VERIFIKASI AKHIR oleh Admin Dinas Perhubungan sebelum dinyatakan selesai.',
      selesai:
        'Perbaikan atas laporan kerusakan jalan Anda telah SELESAI dilaksanakan dan diverifikasi. Terima kasih banyak atas kepedulian dan partisipasi aktif Anda!',
      diarsipkan:
        'Laporan Anda telah selesai ditindaklanjuti dan kini diarsipkan oleh sistem.',
    };

    dasar = daftarPesan[status] || `Status laporan Anda telah diperbarui menjadi "${status}".`;
  }

  return catatan ? `${dasar}\n\nCatatan petugas/admin: ${catatan}` : dasar;
}

module.exports = {
  kirimNotifikasiStatus,
  kirimDanCatatNotifikasi,
  pesanPerubahanStatus,
  verifikasiKoneksiEmail,
  simpanKonfigurasiEmail,
  deteksiProvider,
  parseEmailFrom,
  buatTemplateEmailHtml,
  resetTransporter,
};

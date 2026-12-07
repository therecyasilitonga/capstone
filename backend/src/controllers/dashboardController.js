const { QueryTypes } = require('sequelize');
const sequelize = require('../config/database');
const { successResponse, errorResponse } = require('../utils/responseFormatter');

/*
 * Waktu selesai sebuah laporan diambil dari tabel riwayat_status (saat status
 * pertama kali menjadi 'selesai'). Dengan cara ini laporan yang sudah diarsipkan
 * tetap dihitung selesai dan lama penyelesaiannya tidak berubah saat diarsipkan.
 */
const DASAR_LAPORAN = `
  FROM laporan l
  LEFT JOIN LATERAL (
    SELECT MIN(r.created_at) AS waktu_selesai
    FROM riwayat_status r
    WHERE r.id_laporan = l.id AND r.status_baru = 'selesai'
  ) s ON TRUE
`;

const SELECT = { type: QueryTypes.SELECT };

function keAngka(nilai) {
  return nilai === null || nilai === undefined ? 0 : Number(nilai);
}

const User = require('../models/userModel');
const Laporan = require('../models/laporanModel');
const KategoriKerusakan = require('../models/kategoriKerusakanModel');
const RiwayatStatus = require('../models/riwayatStatusModel');

async function getRekapStatistikSqlite(req, res) {
  try {
    const semuaLaporan = await Laporan.findAll({
      include: [
        { model: KategoriKerusakan, as: 'kategori', attributes: ['nama_kategori'] },
        { model: RiwayatStatus, as: 'riwayat', attributes: ['status_baru', 'created_at'] },
      ],
    });
    const semuaPetugas = await User.findAll({ where: { role: 'petugas' }, attributes: ['id', 'nama'] });

    const laporanDenganSelesai = semuaLaporan.map((l) => {
      const data = l.toJSON();
      const riwayatSelesai = (data.riwayat || [])
        .filter((r) => r.status_baru === 'selesai')
        .sort((a, b) => new Date(a.created_at) - new Date(b.created_at));
      data.waktu_selesai = riwayatSelesai.length > 0 ? new Date(riwayatSelesai[0].created_at) : null;
      data.hari_selesai = data.waktu_selesai
        ? (data.waktu_selesai - new Date(data.created_at)) / (86400 * 1000)
        : null;
      return data;
    });

    const total = laporanDenganSelesai.length;
    const menunggu = laporanDenganSelesai.filter((l) => l.status === 'menunggu_verifikasi').length;
    const belum_ditugaskan = laporanDenganSelesai.filter((l) => l.status === 'valid').length;
    const dalam_perbaikan = laporanDenganSelesai.filter((l) => l.status === 'dalam_perbaikan').length;
    const menunggu_verifikasi_perbaikan = laporanDenganSelesai.filter((l) => l.status === 'menunggu_verifikasi_akhir').length;
    const diproses = laporanDenganSelesai.filter((l) => ['valid', 'ditugaskan', 'dalam_perbaikan', 'menunggu_verifikasi_akhir'].includes(l.status)).length;
    const selesai = laporanDenganSelesai.filter((l) => l.waktu_selesai !== null).length;
    const ditolak = laporanDenganSelesai.filter((l) => l.status === 'ditolak').length;
    const prioritas_tinggi_aktif = laporanDenganSelesai.filter(
      (l) => l.prioritas === 'tinggi' && ['menunggu_verifikasi', 'valid', 'ditugaskan', 'dalam_perbaikan', 'menunggu_verifikasi_akhir'].includes(l.status)
    ).length;

    const listHari = laporanDenganSelesai.filter((l) => l.hari_selesai !== null).map((l) => l.hari_selesai);
    const rata_rata_hari = listHari.length > 0 ? Math.round((listHari.reduce((a, b) => a + b, 0) / listHari.length) * 10) / 10 : 0;

    const listRating = laporanDenganSelesai.filter((l) => l.rating !== null && l.rating !== undefined).map((l) => Number(l.rating));
    const rata_rata_rating = listRating.length > 0 ? Math.round((listRating.reduce((a, b) => a + b, 0) / listRating.length) * 10) / 10 : 0;
    const jumlah_rating = listRating.length;

    const ringkasan = {
      total,
      menunggu,
      belum_ditugaskan,
      dalam_perbaikan,
      menunggu_verifikasi_perbaikan,
      diproses,
      selesai,
      ditolak,
      prioritas_tinggi_aktif,
      rata_rata_hari,
      rata_rata_rating,
      jumlah_rating,
    };

    // per kecamatan
    const kecMap = {};
    for (const l of laporanDenganSelesai) {
      const k = l.kecamatan || 'Belum diketahui';
      if (!kecMap[k]) kecMap[k] = { kecamatan: k, jumlah_laporan: 0, jumlah_selesai: 0, hari: [] };
      kecMap[k].jumlah_laporan += 1;
      if (l.waktu_selesai) {
        kecMap[k].jumlah_selesai += 1;
        if (l.hari_selesai !== null) kecMap[k].hari.push(l.hari_selesai);
      }
    }
    const tabel = Object.values(kecMap)
      .map((k) => ({
        kecamatan: k.kecamatan,
        jumlah_laporan: k.jumlah_laporan,
        jumlah_selesai: k.jumlah_selesai,
        rata_rata_hari: k.hari.length > 0 ? Math.round((k.hari.reduce((a, b) => a + b, 0) / k.hari.length) * 10) / 10 : 0,
      }))
      .sort((a, b) => b.jumlah_laporan - a.jumlah_laporan || a.kecamatan.localeCompare(b.kecamatan));

    // per status
    const statusMap = {};
    for (const l of laporanDenganSelesai) statusMap[l.status] = (statusMap[l.status] || 0) + 1;
    const per_status = Object.entries(statusMap).map(([status, jumlah]) => ({ status, jumlah }));

    // per kategori
    const katMap = {};
    for (const l of laporanDenganSelesai) {
      const k = l.kategori?.nama_kategori || 'Tanpa kategori';
      katMap[k] = (katMap[k] || 0) + 1;
    }
    const per_kategori = Object.entries(katMap)
      .map(([kategori, jumlah]) => ({ kategori, jumlah }))
      .sort((a, b) => b.jumlah - a.jumlah);

    // per prioritas
    const prioMap = {};
    for (const l of laporanDenganSelesai) prioMap[l.prioritas] = (prioMap[l.prioritas] || 0) + 1;
    const per_prioritas = Object.entries(prioMap).map(([prioritas, jumlah]) => ({ prioritas, jumlah }));

    // tren 6 bulan terakhir
    const tren = [];
    const dSekarang = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(dSekarang.getFullYear(), dSekarang.getMonth() - i, 1);
      const thn = d.getFullYear();
      const bln = String(d.getMonth() + 1).padStart(2, '0');
      const blnStr = `${thn}-${bln}`;
      const masuk = laporanDenganSelesai.filter((l) => {
        const t = new Date(l.created_at);
        return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}` === blnStr;
      }).length;
      const selesaiBulan = laporanDenganSelesai.filter((l) => {
        if (!l.waktu_selesai) return false;
        const t = new Date(l.waktu_selesai);
        return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}` === blnStr;
      }).length;
      tren.push({ bulan: blnStr, masuk, selesai: selesaiBulan });
    }

    // per petugas
    const per_petugas = semuaPetugas.map((p) => {
      const lPetugas = laporanDenganSelesai.filter((l) => l.id_petugas === p.id);
      const aktif = lPetugas.filter((l) => ['ditugaskan', 'dalam_perbaikan'].includes(l.status)).length;
      const selesaiPetugas = lPetugas.filter((l) => l.waktu_selesai !== null).length;
      const hariPetugas = lPetugas.filter((l) => l.hari_selesai !== null).map((l) => l.hari_selesai);
      const rata = hariPetugas.length > 0 ? Math.round((hariPetugas.reduce((a, b) => a + b, 0) / hariPetugas.length) * 10) / 10 : 0;
      return { id: p.id, nama: p.nama, aktif, selesai: selesaiPetugas, rata_rata_hari: rata };
    });

    const labels = tabel.map((b) => b.kecamatan);
    const data = tabel.map((b) => b.jumlah_laporan);

    return successResponse(res, 200, 'Rekap statistik berhasil diambil', {
      labels,
      data,
      tabel,
      ringkasan,
      per_status,
      per_kategori,
      per_prioritas,
      tren,
      per_petugas,
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

async function getRekapStatistik(req, res) {
  if (sequelize.getDialect() !== 'postgres') {
    return await getRekapStatistikSqlite(req, res);
  }
  try {
    const [ringkasanBaris] = await sequelize.query(
      `
      SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE l.status = 'menunggu_verifikasi')::int AS menunggu,
        COUNT(*) FILTER (WHERE l.status = 'valid')::int AS belum_ditugaskan,
        COUNT(*) FILTER (WHERE l.status = 'dalam_perbaikan')::int AS dalam_perbaikan,
        COUNT(*) FILTER (WHERE l.status = 'menunggu_verifikasi_akhir')::int AS menunggu_verifikasi_perbaikan,
        COUNT(*) FILTER (WHERE l.status IN ('valid','ditugaskan','dalam_perbaikan','menunggu_verifikasi_akhir'))::int AS diproses,
        COUNT(*) FILTER (WHERE s.waktu_selesai IS NOT NULL)::int AS selesai,
        COUNT(*) FILTER (WHERE l.status = 'ditolak')::int AS ditolak,
        COUNT(*) FILTER (
          WHERE l.prioritas = 'tinggi'
            AND l.status IN ('menunggu_verifikasi','valid','ditugaskan','dalam_perbaikan','menunggu_verifikasi_akhir')
        )::int AS prioritas_tinggi_aktif,
        ROUND(AVG(EXTRACT(EPOCH FROM (s.waktu_selesai - l.created_at)) / 86400)::numeric, 1) AS rata_rata_hari,
        ROUND(AVG(l.rating)::numeric, 1) AS rata_rata_rating,
        COUNT(l.rating)::int AS jumlah_rating
      ${DASAR_LAPORAN}
      `,
      SELECT
    );

    const ringkasan = {
      total: ringkasanBaris.total,
      menunggu: ringkasanBaris.menunggu,
      belum_ditugaskan: ringkasanBaris.belum_ditugaskan,
      dalam_perbaikan: ringkasanBaris.dalam_perbaikan,
      menunggu_verifikasi_perbaikan: ringkasanBaris.menunggu_verifikasi_perbaikan,
      diproses: ringkasanBaris.diproses,
      selesai: ringkasanBaris.selesai,
      ditolak: ringkasanBaris.ditolak,
      prioritas_tinggi_aktif: ringkasanBaris.prioritas_tinggi_aktif,
      rata_rata_hari: keAngka(ringkasanBaris.rata_rata_hari),
      rata_rata_rating: keAngka(ringkasanBaris.rata_rata_rating),
      jumlah_rating: ringkasanBaris.jumlah_rating,
    };

    const hasilKecamatan = await sequelize.query(
      `
      SELECT
        COALESCE(l.kecamatan, 'Belum diketahui') AS kecamatan,
        COUNT(*)::int AS jumlah_laporan,
        COUNT(*) FILTER (WHERE s.waktu_selesai IS NOT NULL)::int AS jumlah_selesai,
        ROUND(AVG(EXTRACT(EPOCH FROM (s.waktu_selesai - l.created_at)) / 86400)::numeric, 1) AS rata_rata_hari
      ${DASAR_LAPORAN}
      GROUP BY COALESCE(l.kecamatan, 'Belum diketahui')
      ORDER BY jumlah_laporan DESC, kecamatan ASC
      `,
      SELECT
    );

    const tabel = hasilKecamatan.map((baris) => ({
      kecamatan: baris.kecamatan,
      jumlah_laporan: baris.jumlah_laporan,
      jumlah_selesai: baris.jumlah_selesai,
      rata_rata_hari: keAngka(baris.rata_rata_hari),
    }));

    const perStatus = await sequelize.query(
      `SELECT status, COUNT(*)::int AS jumlah FROM laporan GROUP BY status ORDER BY jumlah DESC`,
      SELECT
    );

    const perKategori = await sequelize.query(
      `
      SELECT COALESCE(k.nama_kategori, 'Tanpa kategori') AS kategori, COUNT(*)::int AS jumlah
      FROM laporan l
      LEFT JOIN kategori_kerusakan k ON k.id = l.id_kategori
      GROUP BY COALESCE(k.nama_kategori, 'Tanpa kategori')
      ORDER BY jumlah DESC
      `,
      SELECT
    );

    const perPrioritas = await sequelize.query(
      `SELECT prioritas, COUNT(*)::int AS jumlah FROM laporan GROUP BY prioritas`,
      SELECT
    );

    const tren = await sequelize.query(
      `
      SELECT
        to_char(b.bulan, 'YYYY-MM') AS bulan,
        COALESCE(m.jumlah, 0)::int AS masuk,
        COALESCE(f.jumlah, 0)::int AS selesai
      FROM generate_series(
        date_trunc('month', LOCALTIMESTAMP) - INTERVAL '5 months',
        date_trunc('month', LOCALTIMESTAMP),
        INTERVAL '1 month'
      ) AS b(bulan)
      LEFT JOIN (
        SELECT date_trunc('month', created_at) AS bulan, COUNT(*) AS jumlah
        FROM laporan GROUP BY 1
      ) m ON m.bulan = b.bulan
      LEFT JOIN (
        SELECT date_trunc('month', created_at) AS bulan, COUNT(DISTINCT id_laporan) AS jumlah
        FROM riwayat_status WHERE status_baru = 'selesai' GROUP BY 1
      ) f ON f.bulan = b.bulan
      ORDER BY b.bulan
      `,
      SELECT
    );

    const perPetugas = await sequelize.query(
      `
      SELECT
        u.id,
        u.nama,
        COUNT(l.id) FILTER (WHERE l.status IN ('ditugaskan','dalam_perbaikan'))::int AS aktif,
        COUNT(l.id) FILTER (WHERE s.waktu_selesai IS NOT NULL)::int AS selesai,
        ROUND(AVG(EXTRACT(EPOCH FROM (s.waktu_selesai - l.created_at)) / 86400)::numeric, 1) AS rata_rata_hari
      FROM users u
      LEFT JOIN laporan l ON l.id_petugas = u.id
      LEFT JOIN LATERAL (
        SELECT MIN(r.created_at) AS waktu_selesai
        FROM riwayat_status r
        WHERE r.id_laporan = l.id AND r.status_baru = 'selesai'
      ) s ON TRUE
      WHERE u.role = 'petugas'
      GROUP BY u.id, u.nama
      ORDER BY aktif DESC, u.nama ASC
      `,
      SELECT
    );

    const labels = tabel.map((baris) => baris.kecamatan);
    const data = tabel.map((baris) => baris.jumlah_laporan);

    return successResponse(res, 200, 'Rekap statistik berhasil diambil', {
      // bentuk lama (tetap dipertahankan agar kompatibel)
      labels,
      data,
      tabel,
      // tambahan untuk dashboard
      ringkasan,
      per_status: perStatus,
      per_kategori: perKategori,
      per_prioritas: perPrioritas,
      tren,
      per_petugas: perPetugas.map((baris) => ({ ...baris, rata_rata_hari: keAngka(baris.rata_rata_hari) })),
    });
  } catch (error) {
    return errorResponse(res, 500, `Terjadi kesalahan server: ${error.message}`);
  }
}

module.exports = { getRekapStatistik };

export function formatTanggal(tanggal) {
  if (!tanggal) return '-'
  return new Date(tanggal).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function formatTanggalSingkat(tanggal) {
  if (!tanggal) return '-'
  return new Date(tanggal).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatTanggalWaktu(tanggal) {
  if (!tanggal) return '-'
  return new Date(tanggal).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

export function formatHariLengkap(tanggal = new Date()) {
  return new Date(tanggal).toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

// "5 menit lalu", "3 jam lalu", "2 hari lalu", selebihnya tanggal singkat
export function formatRelatif(tanggal) {
  if (!tanggal) return '-'
  const selisihDetik = Math.round((Date.now() - new Date(tanggal).getTime()) / 1000)
  if (selisihDetik < 60) return 'baru saja'
  const menit = Math.floor(selisihDetik / 60)
  if (menit < 60) return `${menit} menit lalu`
  const jam = Math.floor(menit / 60)
  if (jam < 24) return `${jam} jam lalu`
  const hari = Math.floor(jam / 24)
  if (hari < 7) return `${hari} hari lalu`
  return formatTanggalSingkat(tanggal)
}

// "2026-05" -> "Mei 2026"
export function formatBulanTahun(kodeBulan) {
  const [tahun, bulan] = kodeBulan.split('-').map(Number)
  return new Date(tahun, bulan - 1, 1).toLocaleDateString('id-ID', { month: 'short', year: 'numeric' })
}

export function formatAngka(nilai) {
  return Number(nilai || 0).toLocaleString('id-ID')
}

import { PRIORITAS_META } from './konstanta'

// Prioritas tertinggi lebih dulu; pada prioritas sama, laporan yang paling lama menunggu didahulukan
export function urutkanPrioritas(daftar) {
  return [...daftar].sort(
    (a, b) =>
      (PRIORITAS_META[b.prioritas]?.bobot || 0) - (PRIORITAS_META[a.prioritas]?.bobot || 0) ||
      new Date(a.created_at) - new Date(b.created_at)
  )
}

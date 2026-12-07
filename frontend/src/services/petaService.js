import { KECAMATAN_PEKANBARU, ALIAS_KECAMATAN, TITIK_PUSAT_PEKANBARU } from '@/utils/konstanta'

function cocokkanKecamatan(alamat = {}) {
  const kandidat = [
    alamat.city_district,
    alamat.suburb,
    alamat.district,
    alamat.subdistrict,
    alamat.county,
    alamat.village,
    alamat.neighbourhood,
  ].filter(Boolean)

  for (const teks of kandidat) {
    const bersih = teks.toLowerCase().replace(/^kecamatan\s+/, '').trim()
    if (ALIAS_KECAMATAN[bersih]) return ALIAS_KECAMATAN[bersih]
    const ketemu = KECAMATAN_PEKANBARU.find((nama) => nama.toLowerCase() === bersih)
    if (ketemu) return ketemu
  }
  return null
}

export default {
  /*
   * Mencari alamat dan kecamatan dari koordinat lewat Nominatim (OpenStreetMap).
   * Fitur ini hanya pelengkap, jadi bila gagal atau lambat hasilnya null dan
   * pengguna tetap dapat memilih kecamatan secara manual.
   */
  async cariAlamatDariKoordinat(lat, lng) {
    const pengendali = new AbortController()
    const batas = setTimeout(() => pengendali.abort(), 6000)
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&addressdetails=1&accept-language=id`,
        { signal: pengendali.signal }
      )
      if (!response.ok) return null
      const data = await response.json()
      return { alamat: data.display_name || null, kecamatan: cocokkanKecamatan(data.address) }
    } catch {
      return null
    } finally {
      clearTimeout(batas)
    }
  },

  koordinatDefaultPekanbaru() {
    return { ...TITIK_PUSAT_PEKANBARU }
  },
}

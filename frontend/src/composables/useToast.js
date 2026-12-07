import { useUiStore } from '@/store/uiStore'

// Pemakaian: const toast = useToast(); toast.sukses('Laporan terkirim')
export function useToast() {
  const ui = useUiStore()
  return {
    sukses: (pesan) => ui.tambahToast('sukses', pesan),
    gagal: (pesan) => ui.tambahToast('gagal', pesan, 7000),
    info: (pesan) => ui.tambahToast('info', pesan),
  }
}

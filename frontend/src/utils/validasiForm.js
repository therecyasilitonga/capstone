import * as yup from 'yup'

export const skemaLogin = yup.object({
  email: yup.string().trim().required('Username atau email wajib diisi'),
  password: yup.string().min(6, 'Password minimal 6 karakter').required('Password wajib diisi'),
})

export const skemaRegister = yup.object({
  nama: yup.string().trim().required('Nama wajib diisi'),
  email: yup.string().email('Format email tidak valid').required('Email wajib diisi'),
  password: yup.string().min(6, 'Password minimal 6 karakter').required('Password wajib diisi'),
  konfirmasiPassword: yup
    .string()
    .oneOf([yup.ref('password')], 'Konfirmasi password tidak sama')
    .required('Konfirmasi password wajib diisi'),
})

export const skemaLaporan = yup.object({
  jenis_kerusakan: yup.string().required('Jenis kerusakan wajib dipilih'),
  deskripsi: yup
    .string()
    .trim()
    .min(10, 'Deskripsi minimal 10 karakter')
    .max(1000, 'Deskripsi maksimal 1000 karakter')
    .required('Deskripsi wajib diisi'),
  kecamatan: yup.string().nullable(),
  lokasi_lat: yup.number().typeError('Titik lokasi wajib ditandai di peta').required('Titik lokasi wajib ditandai di peta'),
  lokasi_lng: yup.number().typeError('Titik lokasi wajib ditandai di peta').required('Titik lokasi wajib ditandai di peta'),
})

export const skemaPengguna = yup.object({
  nama: yup.string().trim().required('Nama wajib diisi'),
  email: yup.string().email('Format email tidak valid').required('Email wajib diisi'),
  password: yup.string().min(6, 'Password minimal 6 karakter').required('Password wajib diisi'),
  role: yup.string().oneOf(['pelapor', 'admin', 'petugas'], 'Pilih role').required('Role wajib dipilih'),
})

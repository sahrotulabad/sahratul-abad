# SAHRATUL ABAD — starter aplikasi

Starter aplikasi web responsif/PWA untuk Yayasan Pendidikan Sahratul Abad.

## Data awal
- Yayasan: Yayasan Pendidikan Sahratul Abad
- Unit pertama: Diniyah Islamiyah Sahratul Abad
- Alamat: Dusun Repok Pancor, Desa Sigerongan, Kecamatan Lingsar, Kabupaten Lombok Barat
- Peran: admin/pengurus, teacher/guru, guardian/wali santri

## Menjalankan di komputer
1. Pasang Node.js versi LTS.
2. Ekstrak folder proyek.
3. Jalankan `npm install`.
4. Salin `.env.example` menjadi `.env` dan isi URL serta publishable/anon key Supabase.
5. Jalankan `npm run dev`.

## Menyiapkan database dan login
1. Buat proyek di Supabase.
2. Buka SQL Editor dan jalankan isi `supabase/schema.sql`.
3. Di Authentication, buat akun pengguna melalui dashboard Supabase.
4. Tambahkan profil untuk setiap akun pada tabel `profiles` dengan `id` yang sama dengan User ID dari Authentication, `full_name`, `role` (`admin`, `teacher`, atau `guardian`), dan `unit_id` dari tabel `units`.
5. Untuk akun wali, masukkan `guardian_profile_id` pada data santri agar wali hanya dapat melihat data anak yang terhubung.
6. Masukkan URL dan publishable/anon key ke `.env`.

**Penting:** jangan pernah menaruh `service_role` key di aplikasi browser. Gunakan hanya publishable/anon key. Jangan masukkan data santri sungguhan sebelum kebijakan RLS dan akses diuji oleh pengelola teknis.

## Build
`npm run build`

Folder `dist` adalah hasil build untuk hosting statis. Untuk pengalaman instalasi Android seperti aplikasi, siapkan hosting HTTPS dan tambahkan manifest serta service worker sebelum publikasi.

## Status implementasi
- Login email/kata sandi Supabase: disiapkan.
- Role-based navigation: disiapkan.
- Dashboard dan ringkasan unit: disiapkan.
- Skema database dan kebijakan RLS awal: disiapkan.
- Daftar santri/guru/pengumuman: pembacaan dasar dan formulir awal.
- Absensi, akademik, keuangan, donasi, laporan: masih berupa kerangka; perlu diselesaikan dan diuji sebelum dipakai resmi.
- Belum dipublikasikan dan belum terhubung ke proyek Supabase pengguna.

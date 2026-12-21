# E-Surat Tracking

Aplikasi front-end statis untuk surat masuk dan pelacakan status, menggunakan Bootstrap 5, Vanilla JavaScript, Supabase Auth, dan Supabase Database. Dapat di-deploy langsung ke Cloudflare Pages tanpa build step.

## Konfigurasi Supabase

1. Buat project Supabase dan jalankan seluruh isi `schema.sql` melalui SQL Editor.
2. Buat akun petugas melalui **Authentication → Users**. Matikan pendaftaran publik (sign ups) agar hanya akun petugas yang dibuat administrator dapat mengakses halaman pengelolaan.
3. Isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` di `config.js` dengan Project URL dan anon/publishable key. Jangan pernah menaruh `service_role` key di front-end.
4. Deploy folder root repository ke Cloudflare Pages. Tidak diperlukan build command atau output directory khusus.

Halaman pengelolaan (`index.html`, `disposisi.html`, dan `cetak-qr.html`) menggunakan Supabase Auth. `lacak.html` tetap publik melalui RPC `get_public_tracking`; fungsi tersebut hanya mengembalikan informasi pelacakan publik dan tidak membuka catatan internal.

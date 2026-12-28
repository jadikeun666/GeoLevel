# Outdoor Fase 4: catatan serah-terima (2026-12-16)

Sumber kebenaran tetap `docs/outdoor.md` (bagian 21 kontrak, 22 status). Dokumen ini hanya status kerja agar sesi baru bisa lanjut tanpa membaca riwayat.

## Cara kerja (tetap)
Satu sub-langkah per giliran, patch Python idempoten dengan anchor yang dicek unik + backup ke /tmp, verifikasi grep, `npm run build`, commit granular dengan atribusi Claude. Docs di-gitignore: `git add -f`. Jawaban bahasa Indonesia, kode bahasa Inggris. Tempel satu blok perintah per kali; pesan commit multi-baris lebih aman memakai beberapa `-m`.

## Selesai (ter-commit dan ter-push di main)
- 4.2 `public/sw.js` (Service Worker cache-first tile CARTO dan Esri), `tests/js/sw.test.mjs`: commit `1e40df9`.
- 4.3 `tileCache.js`, pendaftaran di `Outdoor/Index.vue`, prop `tileCache`, `OutdoorTileCacheTest.php`: commit `bc6ca62`.
- Dokumentasi: `outdoor.md` bagian 22, sinkronisasi `claude.md`, koreksi `architecture.md` dan `exports.md`.
- Perbaikan: `maxzoom: 18` pada sumber CARTO di `mapStyle.js` (`e2d09d8`); e2e mengabaikan galat fetch `sw.js` di Chromium headless (`f78099c`).
- Suite terakhir: PHPUnit 398, `npm run test:js` 24, e2e 37 (setelah seed ulang).

## Belum selesai
- Konfirmasi manual (A): zoom 19+ tetap bergambar tanpa 403 baru, setelah Ctrl+Shift+R.
- Konfirmasi manual (B): Offline (kotak di Application, Service Workers, TANPA reload) di zoom 15 sampai 16: area yang pernah dilihat tetap bergambar.
- Uji di HP nyata (syarat 21.7). Satu-satunya yang menentukan Fase 4 resmi selesai.
- Verifikasi penutup Fase 3 (`outdoor.md` 20.3): konverter Jakarta -6.2088, 106.8456 harus 48S 704207.169 9313358.339 dan MGRS 48MYU0420713358; alat Ukur; grafik profil track demo.
- Fase 5 (AI) belum dimulai; hanya atas persetujuan user.

## Pelajaran sesi ini (jangan diulang)
- CARTO raster hanya sampai zoom 18; zoom 19+ dijawab 403 tanpa header CORS dan tampak seperti galat CORS. Bukan salah Service Worker.
- Chromium headless Playwright tidak bisa mengambil `sw.js` dari sertifikat self-signed; `ignoreHTTPSErrors` tidak berlaku. Uji SW hanya manual di Chrome.
- e2e berjalan di database dev: seed ulang dulu (`bash ~/run-e2e.sh`), kalau tidak `map.spec.ts` gagal serentak.
- Mode Offline di bilah atas DevTools (throttling) bukan kotak Offline di Service Workers. Reload saat Offline menampilkan halaman "tidak ada internet" browser: sesuai desain (HTML tidak di-cache).
- Skrip deploy yang dipakai: `bash ~/deploy-update.sh`. `~/update-hosts.sh` bisa gagal menulis hosts Windows (`Permission denied`) tetapi tetap mencetak sukses.
- Git: remote kini SSH (`git@github.com:jadikeun666/GeoLevel.git`). Token HTTPS pernah gagal (salah tempel); jangan tempel token ke chat.
- Jangan pakai `| tail` di rantai `&&` yang memuat test; arahkan ke berkas lalu `grep`.
- Sandbox Claude tidak punya `vendor/` atau database: PHPUnit dan e2e hanya dijalankan di WSL pengguna.

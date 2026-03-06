# TikTok Live Coach Desktop

Aplikasi desktop overlay berbasis Electron untuk memantau TikTok LIVE dan memberi coaching sederhana secara real-time.

## Isi project
- `main.js` → proses utama Electron
- `preload.js` → bridge aman antara Electron dan UI
- `renderer.js` → logika UI dan coach
- `index.html` → tampilan aplikasi
- `styles.css` → styling
- `.github/workflows/build.yml` → auto build GitHub Actions

## Cara menjalankan di laptop sendiri

### 1) Install Node.js
Gunakan Node.js versi 20 atau lebih baru.

### 2) Install dependency
```bash
npm install
```

### 3) Jalankan app
```bash
npm start
```

## Cara build installer di laptop sendiri

### Windows
```bash
npm run dist:win
```

### Mac
```bash
npm run dist:mac
```

Hasil build akan masuk ke folder `dist/`.

## Cara upload ke GitHub
1. Buat repository baru di GitHub.
2. Upload semua isi folder project ini.
3. Pastikan file workflow berada di `.github/workflows/build.yml`.
4. Setelah commit atau push, buka tab **Actions**.
5. Tunggu workflow **Build Electron App** selesai.
6. Download artifact:
   - `ttlc-desktop-windows`
   - `ttlc-desktop-mac`

## Catatan penting
- Aplikasi ini membutuhkan username akun yang sedang LIVE.
- Jika TikTok mengubah endpoint atau proteksi LIVE, koneksi bisa gagal walau aplikasi sudah benar.
- Untuk penggunaan produksi, sebaiknya test dulu di akun LIVE internal sebelum dibagikan ke tim.

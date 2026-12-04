# Panduan Praktik & Ujian Kelompok — Docker, Docker Hub, Live Coding & CRUD

Panduan ini disusun agar seluruh anggota kelompok siap saat pengecekan dosen/penguji (Laptop 1, Laptop 2, Live Coding, dan Tanya-Jawab Docker).

---

## 1. Pembagian Peran Kelompok

| Peran | Tugas Utama Saat Pengecekan |
| --- | --- |
| **Orang 1 (Laptop 1)** | Build image, jalankan `docker compose up -d --build`, push image ke Docker Hub, host VS Code Live Share. |
| **Orang 2 (Laptop 2)** | Pull image dari Docker Hub (`docker-compose.hub.yml`), jalankan di Laptop 2, join VS Code Live Share, demo live coding. |
| **Anggota Lain** | Menjawab pertanyaan penguji seputar `Dockerfile`, `docker-compose.yml`, image vs container, volume, network, dan alur CRUD. |

---

## 2. Alur Laptop 1 (Build, Run, & Push ke Docker Hub)

Pastikan **Docker Desktop** sudah menyala, lalu jalankan di folder `school-service-portal`:

```powershell
# 1. Build image dan jalankan web + PostgreSQL
docker compose up -d --build

# 2. Pastikan kedua kontainer berjalan (db = healthy, web = running)
docker compose ps
```

Buka `http://localhost:8080` dan pastikan pojok kanan atas bertuliskan **PostgreSQL Terhubung**.

Lalu upload image ke Docker Hub agar bisa ditarik Laptop 2:

```powershell
# 3. Login ke Docker Hub
docker login

# 4. Beri tag sesuai username Docker Hub kamu (contoh: firgiawann)
docker tag school-service-web:1.0 username_dockerhub/school-service-web:1.0

# 5. Push ke Docker Hub
docker push username_dockerhub/school-service-web:1.0
```

---

## 3. Alur Laptop 2 (Pull Image dari Docker Hub & Jalankan)

Di Laptop 2, clone repositori ini (atau buka folder proyeknya), pastikan **Docker Desktop** menyala, lalu jalankan:

```powershell
# Set username Docker Hub milik Orang 1, lalu jalankan Compose khusus Hub
$env:DOCKERHUB_USER="username_dockerhub"
docker compose -f docker-compose.hub.yml pull
docker compose -f docker-compose.hub.yml up -d

# Verifikasi kontainer berjalan
docker compose -f docker-compose.hub.yml ps
```

Buka `http://localhost:8080` di Laptop 2 — portal dan data PostgreSQL akan langsung berjalan dari image hasil build Laptop 1.

---

## 4. Sinkronisasi Live Coding (Laptop 1 <-> Laptop 2)

Agar ketika kode diedit di Laptop 2 (atau Laptop 1) langsung berubah di kedua laptop:

### Metode Utama: VS Code Live Share + Live Sync (`docker-compose.dev.yml`)
Agar ketika **Orang 2 mengedit `init.sql` atau `src/` lewat Live Share**, hasilnya **otomatis berubah di `localhost:8080` Laptop 1 maupun preview di Laptop 2** tanpa perlu `docker build` ulang:

1. Pasang ekstensi **Live Share** (`ms-vsliveshare.vsliveshare`) di VS Code pada Laptop 1 dan Laptop 2.
2. Di **Laptop 1**, nyalakan Docker dalam **mode Live Sync**:
   ```powershell
   docker compose -f docker-compose.yml -f docker-compose.dev.yml up -d
   ```
3. Di **Laptop 1**: klik **Live Share** di status bar kiri bawah VS Code -> login -> salin link undangan.
4. Di **Laptop 1**: buka tab **Live Share** -> **Shared Servers** -> klik **Share Server** -> masukkan port `8080` (agar Laptop 2 juga bisa membuka preview `localhost:8080`).
5. Di **Laptop 2**: buka **Live Share** -> **Join Collaboration Session** -> tempel link dari Laptop 1.
6. Sekarang, setiap kali **Orang 2** mengedit `init.sql`, `src/server.js`, atau `src/public/index.html` lalu menekan **Ctrl+S**:
   - File di Laptop 1 ikut tersimpan otomatis.
   - `init.sql` otomatis diterapkan ke PostgreSQL (`WATCH_SQL=true`).
   - Browser di Laptop 1 (`http://localhost:8080`) dan preview Shared Server di Laptop 2 otomatis memuat data terbaru dalam ~2 detik.

> **Catatan**: Mode `docker-compose.dev.yml` khusus dipakai saat sesi live coding. Untuk build & push image ke Docker Hub, tetap gunakan `docker compose up -d --build`.

### Metode Cadangan: GitHub Sync (`git push` / `git pull`)
Jika diminta memperbarui repositori GitHub atau setelah selesai live coding:

```powershell
# Di laptop yang mengedit:
git add .
git commit -m "Update live coding"
git push origin main

# Di laptop satunya:
git pull origin main
```

### Melihat Hasil Perubahan Kode di Docker
Setiap kali mengubah `src/server.js` atau `src/public/index.html`, rebuild kontainer `web` saja (cepat, hanya beberapa detik karena cache `node_modules`):

```powershell
docker compose up -d --build web
```

---

## 5. Bank Tanya-Jawab Penguji (Untuk Anggota Lain)

### A. Konsep Dasar
- **Apa bedanya Docker Image dan Docker Container?**
  - **Image** adalah cetakan/template read-only (berisi OS mini, Node.js, dependensi, dan kode).
  - **Container** adalah instance yang sedang berjalan dari image tersebut (bisa dibuat, dihentikan, atau dihapus berkali-kali).
- **Apa fungsi `Dockerfile` vs `docker-compose.yml`?**
  - `Dockerfile` membangun **1 image** aplikasi (`web`).
  - `docker-compose.yml` mengatur **banyak container sekaligus** (`web` + `db` PostgreSQL), termasuk port, environment variable, volume, dan jaringan internalnya.

### B. Pertanyaan Seputar `Dockerfile`
- **Kenapa memakai `FROM node:20-alpine`?**
  - Karena image berbasis Alpine Linux ukurannya sangat kecil dan ringan dibanding image Ubuntu/Debian biasa.
- **Apa itu Multi-Stage Build (`AS builder` lalu `FROM node:20-alpine` lagi)?**
  - Tahap pertama (`builder`) dipakai untuk `npm ci --only=production`, lalu tahap kedua hanya menyalin `node_modules` produksi dan `src/` agar image akhir bersih dan ukurannya minimal.
- **Kenapa ada `USER node`?**
  - Praktik keamanan (*least privilege*) agar aplikasi Node.js tidak berjalan sebagai user `root` di dalam kontainer.
- **Apa fungsi `.dockerignore`?**
  - Mencegah folder besar/sensitif seperti `node_modules` dan `.git` ikut terkirim ke Docker build context saat `docker build`.

### C. Pertanyaan Seputar `docker-compose.yml`
- **Apa arti `ports: "8080:3000"`?**
  - Port `8080` di laptop/host diteruskan ke port `3000` di dalam kontainer `web` (tempat Express berjalan).
- **Bagaimana aplikasi `web` bisa terhubung ke database `db`?**
  - Keduanya berada di network bridge yang sama (`school_internal_network`). Docker menyediakan DNS internal sehingga `DB_HOST=db` otomatis mengarah ke kontainer PostgreSQL.
- **Kenapa data tidak hilang saat `docker compose down`?**
  - Karena PostgreSQL memakai *named volume* `school_db_data:/var/lib/postgresql/data` yang disimpan terpisah dari siklus hidup kontainer.
- **Apa fungsi `depends_on` dengan `condition: service_healthy`?**
  - Memastikan kontainer `web` baru dijalankan setelah PostgreSQL lolos `healthcheck` (`pg_isready -U postgres`).

### D. Pertanyaan Pertanyaan Seputar CRUD & Database
- **Bagaimana alur CRUD di aplikasi ini?**
  - UI web (`src/public/index.html`) bersifat **read-only** (hanya menampilkan jadwal dan pencarian). Operasi CRUD (`SELECT`, `INSERT`, `UPDATE`, `DELETE`) berjalan di backend (`src/server.js` via endpoint `/api/jadwal`) atau langsung melalui SQL di PostgreSQL (`psql`), lalu hasilnya langsung terlihat saat halaman web dimuat ulang.
- **Bagaimana cara uji CRUD langsung lewat SQL di kontainer database?**
  ```powershell
  docker exec -it school_db_service psql -U postgres -d sekolah_db
  ```
  ```sql
  -- CREATE
  INSERT INTO jadwal_praktikum (matapelajaran, ruangan, waktu)
  VALUES ('Keamanan Jaringan', 'Lab SIJA 2', 'Jumat, 08.00 - 10.00');
  -- READ
  SELECT * FROM jadwal_praktikum ORDER BY id;
  -- UPDATE
  UPDATE jadwal_praktikum SET waktu = 'Jumat, 09.00 - 11.00' WHERE matapelajaran = 'Keamanan Jaringan';
  -- DELETE
  DELETE FROM jadwal_praktikum WHERE matapelajaran = 'Keamanan Jaringan';
  ```

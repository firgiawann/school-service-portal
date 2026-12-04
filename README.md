# School Service Portal — Proyek Mini Modul Cloud Computing dengan Docker (Kelompok 1)

Portal informasi dan manajemen jadwal praktikum laboratorium sekolah berbasis **Node.js (Express)** dan **PostgreSQL** yang siap dijalankan dengan **Docker** dan **Docker Compose**.

## Fitur Utama

- **UI Web Read-Only**: Menampilkan daftar jadwal praktikum, pencarian real-time, dan indikator status koneksi database (`PostgreSQL` vs `Mode Cadangan`) tanpa bisa diedit dari browser.
- **REST API CRUD Backend & SQL**: `GET`, `POST`, `PUT`, `DELETE` pada `/api/jadwal` (terhubung ke PostgreSQL), serta `GET /health`.
- **Mode Cadangan In-Memory**: Jika kontainer web dijalankan sendirian tanpa PostgreSQL (`docker run`), seluruh operasi CRUD tetap berfungsi di memori untuk keperluan belajar.
- **Siap Docker & Compose**: Menggunakan multi-stage `Dockerfile` (`node:20-alpine`, user non-root `node`) dan `docker-compose.yml` (web + PostgreSQL 16 + persistent volume).

## Struktur Paket

- `Dockerfile` — multi-stage build (`node:20-alpine`)
- `.dockerignore` & `.gitignore` — mengecualikan `node_modules` dan berkas sensitif
- `package.json` + `package-lock.json` — dependensi `express` dan `pg`
- `src/server.js` — backend Express + koneksi PostgreSQL + CRUD API + graceful shutdown
- `src/public/index.html` — antarmuka web CRUD modern
- `docker-compose.yml` — service `web` (`8080:3000`) + `db` PostgreSQL 16 (`5432`)
- `docker-compose.dev.yml` — mode Live Coding / Live Share (bind mount `./src` & `./init.sql`, `node --watch`, `WATCH_SQL=true`)
- `docker-compose.hub.yml` — konfigurasi Compose untuk Laptop 2 (langsung `pull` dari Docker Hub)
- `init.sql` — inisialisasi tabel `jadwal_praktikum` dan 3 data awal
- `PANDUAN_UJIAN.md` — panduan lengkap praktik kelompok (Laptop 1 & Laptop 2, VS Code Live Share, dan Q&A Docker)

## Cara Menjalankan

### 1. Menjalankan Web Saja (Job Sheet 3 — `docker build` & `docker run`)

```bash
docker build -t school-service-web:1.0 .
docker run -d --name web_praktikum -p 8080:3000 school-service-web:1.0
docker ps
docker logs web_praktikum
```

Buka `http://localhost:8080` di browser. Hapus kontainer uji coba setelah selesai:

```bash
docker rm -f web_praktikum
```

### 2. Menjalankan Web + PostgreSQL Sekaligus (Bab VI — `docker compose`)

```bash
docker compose up -d --build
docker compose ps
```

Buka `http://localhost:8080` di browser. Status di pojok kanan atas akan menampilkan **PostgreSQL Terhubung**.

Untuk menghentikan:

```bash
docker compose down
```

### 3. Menguji Endpoint API CRUD

- `GET /health` — cek status server & koneksi database
- `GET /api/jadwal` — ambil semua jadwal
- `POST /api/jadwal` — tambah jadwal (`{"matapelajaran": "...", "ruangan": "...", "waktu": "..."}`)
- `PUT /api/jadwal/:id` — ubah jadwal berdasarkan ID
- `DELETE /api/jadwal/:id` — hapus jadwal berdasarkan ID

### 4. Push ke Docker Hub (Job Sheet 4)

```bash
docker login
docker tag school-service-web:1.0 username_kalian/school-service-web:1.0
docker push username_kalian/school-service-web:1.0
```

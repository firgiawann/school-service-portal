# School Service Portal — Proyek Mini Modul Cloud Computing dengan Docker (Kelompok 1)

Proyek yang sudah jadi, tinggal dijalankan. Isi paket ini diambil dari modul
Kelompok 1 (Bab IV, Bab VI, dan Job Sheet 2–4): Dockerfile, docker-compose.yml,
dan init.sql disalin persis dari modul; package.json dan src/server.js ditulis
mengikuti spesifikasi modul (Node.js Express, port 3000, PostgreSQL).

## Isi paket

- `Dockerfile` — multi-stage build (node:20-alpine), sesuai Job Sheet 2
- `.dockerignore` — sesuai modul
- `package.json` + `package-lock.json` — dependensi express dan pg
  (package-lock.json wajib ada karena Dockerfile memakai `npm ci`)
- `src/server.js` — aplikasi portal: halaman jadwal, `/health`, `/api/jadwal`
- `docker-compose.yml` — web (8080:3000) + db PostgreSQL 16 (5432), sesuai Bab VI
- `init.sql` — tabel jadwal_praktikum + 3 baris jadwal, sesuai modul

## Cara menjalankan

Ekstrak ZIP ini, lalu di dalam folder `school-service-portal`:

**Job Sheet 3 — build dan jalankan sendiri:**
```
docker build -t school-service-web:1.0 .
docker run -d --name web_praktikum -p 8080:3000 school-service-web:1.0
docker ps
docker logs web_praktikum
curl http://localhost:8080/health
```
Buka http://localhost:8080 di browser, portal jadwal harus muncul.

**Bab VI — web + database sekaligus:**
```
docker compose up -d
docker compose ps
docker compose down
```

**Job Sheet 4 — kirim ke Docker Hub:**
```
docker login
docker tag school-service-web:1.0 username_kalian/school-service-web:1.0
docker push username_kalian/school-service-web:1.0
docker pull username_kalian/school-service-web:1.0
docker run -d --name web_dari_hub -p 8082:3000 username_kalian/school-service-web:1.0
```

## Catatan

- Kalau dijalankan tanpa database (misal hanya `docker run` tanpa compose),
  portal tetap tampil memakai 3 baris jadwal cadangan yang isinya sama dengan
  init.sql. Lewat `docker compose up`, datanya ditarik langsung dari PostgreSQL.
- Server dan berkasnya sudah dites di sini (node --check lolos, `/health`
  menjawab OK, `/api/jadwal` dan halaman utama menampilkan ketiga jadwal).
  Perintah `docker build`, `docker run`, dan `docker compose` BELUM dites di
  sini karena Docker tidak tersedia di komputer ini — jalankan di laptopmu.

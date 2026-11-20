const express = require('express');
const { Pool } = require('pg');

const app = express();
const PORT = process.env.PORT || 3000;

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: process.env.DB_PORT || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'rahasia123',
  database: process.env.DB_NAME || 'sekolah_db',
  connectionTimeoutMillis: 2000
});

// Data cadangan kalau database belum bisa dihubungi (isinya sama dengan init.sql)
const JADWAL_CADANGAN = [
  { id: 1, matapelajaran: 'Administrasi Sistem Jaringan (Docker)', ruangan: 'Lab Komputer SIJA 1', waktu: 'Senin, 07.30 - 10.00' },
  { id: 2, matapelajaran: 'Pemrograman Web Terapan', ruangan: 'Lab Komputer RPL', waktu: 'Selasa, 10.15 - 12.45' },
  { id: 3, matapelajaran: 'Teknologi Layanan Jaringan Awan', ruangan: 'Lab Jaringan TKJ', waktu: 'Kamis, 08.00 - 11.00' }
];

async function ambilJadwal() {
  try {
    const hasil = await pool.query('SELECT id, matapelajaran, ruangan, waktu FROM jadwal_praktikum ORDER BY id');
    if (hasil.rows.length > 0) return { sumber: 'PostgreSQL', jadwal: hasil.rows };
  } catch (e) {
    console.log('Database belum terhubung, memakai data cadangan:', e.message);
  }
  return { sumber: 'cadangan', jadwal: JADWAL_CADANGAN };
}

app.get('/health', (req, res) => res.json({ status: 'OK' }));

app.get('/api/jadwal', async (req, res) => {
  res.json(await ambilJadwal());
});

app.get('/', async (req, res) => {
  const data = await ambilJadwal();
  const baris = data.jadwal.map(j =>
    `<tr><td>${j.matapelajaran}</td><td>${j.ruangan}</td><td>${j.waktu}</td></tr>`
  ).join('');
  res.send(`<!DOCTYPE html>
<html lang="id"><head><meta charset="utf-8"><title>School Service Portal</title>
<style>
body{font-family:Arial,sans-serif;margin:0;background:#f2f6fa;color:#0b2e4f}
header{background:#0b2e4f;color:#fff;padding:22px 32px}
header h1{margin:0;font-size:26px}
header p{margin:4px 0 0;color:#9fc3e8}
main{max-width:900px;margin:28px auto;padding:0 20px}
h2{font-size:20px}
table{width:100%;border-collapse:collapse;background:#fff}
th,td{border:1px solid #c8d8e8;padding:12px 14px;text-align:left}
th{background:#e7f3fd}
footer{background:#0e7c7b;color:#fff;text-align:center;padding:14px;margin-top:32px}
</style></head><body>
<header><h1>School Service Portal</h1><p>SMK SIJA / TKJ</p></header>
<main><h2>Jadwal Praktikum Laboratorium</h2>
<table><tr><th>Mata Pelajaran</th><th>Ruangan</th><th>Waktu</th></tr>${baris}</table></main>
<footer>Data jadwal ditarik langsung dari PostgreSQL di kontainer</footer>
</body></html>`);
});

app.listen(PORT, () => console.log('School Service Portal berjalan di port ' + PORT));

const express = require('express');
const fs = require('fs');
const path = require('path');
const { Pool } = require('pg');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const WATCH_SQL = process.env.WATCH_SQL === 'true';
const INIT_SQL_PATH = path.join(__dirname, '..', 'init.sql');

let dataVersion = Date.now();

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const pool = new Pool({
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT) || 5432,
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'rahasia123',
  database: process.env.DB_NAME || 'sekolah_db',
  connectionTimeoutMillis: 2000
});

// Data cadangan in-memory agar CRUD tetap bisa dipelajari meski dijalankan tanpa kontainer DB
let jadwalCadangan = [
  { id: 1, matapelajaran: 'Administrasi Sistem Jaringan (Docker)', ruangan: 'Lab Komputer SIJA 1', waktu: 'Senin, 07.30 - 10.00' },
  { id: 2, matapelajaran: 'Pemrograman Web Terapan', ruangan: 'Lab Komputer RPL', waktu: 'Selasa, 10.15 - 12.45' },
  { id: 3, matapelajaran: 'Teknologi Layanan Jaringan Awan', ruangan: 'Lab Jaringan TKJ', waktu: 'Kamis, 08.00 - 11.00' }
];
let nextFallbackId = 4;

/**
 * Memastikan tabel jadwal_praktikum tersedia jika terhubung ke PostgreSQL baru.
 */
async function ensureTable() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS jadwal_praktikum (
      id SERIAL PRIMARY KEY,
      matapelajaran VARCHAR(100) NOT NULL,
      ruangan VARCHAR(50) NOT NULL,
      waktu VARCHAR(50) NOT NULL
    );
  `);
}

/**
 * Mengecek apakah PostgreSQL siap menerima query.
 */
async function isDbReady() {
  try {
    await pool.query('SELECT 1');
    return true;
  } catch {
    return false;
  }
}

/**
 * Memvalidasi dan menormalkan payload jadwal dari request body.
 */
function validateJadwalInput(body) {
  const matapelajaran = typeof body?.matapelajaran === 'string' ? body.matapelajaran.trim() : '';
  const ruangan = typeof body?.ruangan === 'string' ? body.ruangan.trim() : '';
  const waktu = typeof body?.waktu === 'string' ? body.waktu.trim() : '';

  if (!matapelajaran || !ruangan || !waktu) {
    return { error: 'Field matapelajaran, ruangan, dan waktu wajib diisi.' };
  }
  if (matapelajaran.length > 100 || ruangan.length > 50 || waktu.length > 50) {
    return { error: 'Panjang teks melebihi batas (matapelajaran <= 100, ruangan/waktu <= 50).' };
  }
  return { data: { matapelajaran, ruangan, waktu } };
}

// Endpoint versi data untuk auto-refresh UI saat Live Coding / Live Share
app.get('/api/version', (req, res) => {
  res.json({ version: dataVersion, watchSql: WATCH_SQL });
});

// Health check endpoint (berguna untuk Docker healthcheck & monitoring)
app.get('/health', async (req, res) => {
  const dbConnected = await isDbReady();
  res.json({
    status: 'OK',
    database: dbConnected ? 'connected' : 'fallback',
    timestamp: new Date().toISOString()
  });
});

// READ: Ambil semua jadwal
app.get('/api/jadwal', async (req, res) => {
  try {
    await ensureTable();
    const hasil = await pool.query(
      'SELECT id, matapelajaran, ruangan, waktu FROM jadwal_praktikum ORDER BY id ASC'
    );
    return res.json({ sumber: 'PostgreSQL', jadwal: hasil.rows });
  } catch (err) {
    console.log('Database belum terhubung, memakai data cadangan:', err.message);
    return res.json({ sumber: 'cadangan', jadwal: jadwalCadangan });
  }
});

// CREATE: Tambah jadwal baru
app.post('/api/jadwal', async (req, res) => {
  const { error, data } = validateJadwalInput(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    await ensureTable();
    const hasil = await pool.query(
      'INSERT INTO jadwal_praktikum (matapelajaran, ruangan, waktu) VALUES ($1, $2, $3) RETURNING id, matapelajaran, ruangan, waktu',
      [data.matapelajaran, data.ruangan, data.waktu]
    );
    dataVersion = Date.now();
    return res.status(201).json({ sumber: 'PostgreSQL', item: hasil.rows[0] });
  } catch (err) {
    console.log('Database belum terhubung, menyimpan ke data cadangan:', err.message);
    const item = { id: nextFallbackId++, ...data };
    jadwalCadangan.push(item);
    dataVersion = Date.now();
    return res.status(201).json({ sumber: 'cadangan', item });
  }
});

// UPDATE: Perbarui jadwal berdasarkan ID
app.put('/api/jadwal/:id', async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID jadwal tidak valid.' });
  }

  const { error, data } = validateJadwalInput(req.body);
  if (error) {
    return res.status(400).json({ error });
  }

  try {
    await ensureTable();
    const hasil = await pool.query(
      'UPDATE jadwal_praktikum SET matapelajaran = $1, ruangan = $2, waktu = $3 WHERE id = $4 RETURNING id, matapelajaran, ruangan, waktu',
      [data.matapelajaran, data.ruangan, data.waktu, id]
    );
    if (hasil.rows.length === 0) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    }
    dataVersion = Date.now();
    return res.json({ sumber: 'PostgreSQL', item: hasil.rows[0] });
  } catch (err) {
    console.log('Database belum terhubung, memperbarui data cadangan:', err.message);
    const index = jadwalCadangan.findIndex((item) => item.id === id);
    if (index === -1) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    }
    jadwalCadangan[index] = { id, ...data };
    dataVersion = Date.now();
    return res.json({ sumber: 'cadangan', item: jadwalCadangan[index] });
  }
});

// DELETE: Hapus jadwal berdasarkan ID
app.delete('/api/jadwal/:id', async (req, res) => {
  const id = Number.parseInt(req.params.id, 10);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'ID jadwal tidak valid.' });
  }

  try {
    await ensureTable();
    const hasil = await pool.query(
      'DELETE FROM jadwal_praktikum WHERE id = $1 RETURNING id',
      [id]
    );
    if (hasil.rows.length === 0) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    }
    dataVersion = Date.now();
    return res.json({ sumber: 'PostgreSQL', deletedId: id });
  } catch (err) {
    console.log('Database belum terhubung, menghapus dari data cadangan:', err.message);
    const before = jadwalCadangan.length;
    jadwalCadangan = jadwalCadangan.filter((item) => item.id !== id);
    if (jadwalCadangan.length === before) {
      return res.status(404).json({ error: 'Jadwal tidak ditemukan.' });
    }
    dataVersion = Date.now();
    return res.json({ sumber: 'cadangan', deletedId: id });
  }
});

/**
 * Mode Live Coding (WATCH_SQL=true): membaca ulang init.sql saat file diubah
 * dan menerapkannya ke PostgreSQL dalam satu transaksi aman.
 */
async function syncInitSql() {
  const client = await pool.connect();
  try {
    const sql = fs.readFileSync(INIT_SQL_PATH, 'utf8');
    await client.query('BEGIN');
    await client.query('DROP TABLE IF EXISTS jadwal_praktikum;');
    await client.query(sql);
    await client.query('COMMIT');
    dataVersion = Date.now();
    console.log('init.sql berubah — database PostgreSQL berhasil disinkronkan ulang.');
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.log('Gagal menerapkan perubahan init.sql (periksa sintaks SQL):', err.message);
  } finally {
    client.release();
  }
}

function startSqlWatcher() {
  if (!WATCH_SQL || !fs.existsSync(INIT_SQL_PATH)) return;
  let debounceTimer = null;
  fs.watch(INIT_SQL_PATH, () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      syncInitSql();
    }, 300);
  });
  console.log('Mode Live Sync aktif: memantau perubahan init.sql');
}

const server = app.listen(PORT, () => {
  console.log(`School Service Portal berjalan di port ${PORT}`);
  startSqlWatcher();
});

// Graceful shutdown agar kontainer Docker berhenti dengan bersih saat `docker stop`
function shutdown(signal) {
  console.log(`Menerima sinyal ${signal}, menutup server...`);
  server.close(async () => {
    try {
      await pool.end();
    } catch {
      // Abaikan error penutupan pool jika DB tidak pernah aktif
    }
    process.exit(0);
  });
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

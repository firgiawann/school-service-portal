CREATE TABLE IF NOT EXISTS jadwal_praktikum (
    id SERIAL PRIMARY KEY,
    matapelajaran VARCHAR(100) NOT NULL,
    ruangan VARCHAR(50) NOT NULL,
    waktu VARCHAR(50) NOT NULL
);

INSERT INTO jadwal_praktikum (matapelajaran, ruangan, waktu) VALUES
('Administrasi Sistem Jaringan (Docker)', 'Lab Komputer SIJA 1', 'Senin, 07.30 - 10.00'),
('Pemrograman Web Terapan', 'Lab Komputer RPL', 'Selasa, 10.15 - 12.45'),
('Teknologi Layanan Jaringan Awan', 'Lab Jaringan TKJ', 'Kamis, 08.00 - 11.00')
ON CONFLICT DO NOTHING;

# =======================================================
# Tahap 1: Pembangunan Dependensi (Builder Stage)
# =======================================================
FROM node:20-alpine AS builder
WORKDIR /app

# Salin manifes dependensi terlebih dahulu demi optimalisasi cache
COPY package*.json ./
RUN npm ci --only=production

# =======================================================
# Tahap 2: Citra Produksi Akhir (Production Stage)
# =======================================================
FROM node:20-alpine
LABEL maintainer="Kelompok 1 Cloud Computing PjBL SMK"
LABEL description="Image Layanan Informasi Sekolah Purwarupa Modul"

WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3000

# Salin dependensi bersih dari builder stage ke image akhir
COPY --from=builder /app/node_modules ./node_modules
COPY package*.json ./
COPY src/ ./src/

# Praktik Keamanan: Hindari menjalankan aplikasi sebagai root user!
USER node

EXPOSE 3000
CMD ["node", "src/server.js"]

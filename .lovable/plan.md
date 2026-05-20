## Tujuan

Setiap tagihan bisa punya 2 tipe:
1. **Sekali bayar** — tagihan jatuh di 1 tanggal saja (perilaku sekarang)
2. **Rentang tanggal** — tagihan berulang setiap hari dari tgl mulai s/d tgl selesai (mis. uang jajan tgl 1–15)

## Perubahan

### 1. Model data (`src/lib/budget.ts`)

Perluas tipe `Bill`:
```
type Bill = {
  id: string;
  name: string;
  amount: number;            // untuk "sekali": total; untuk "rentang": nominal per hari
  kind: "once" | "range";    // default "once" (backward compatible)
  dueDay?: number;           // dipakai jika kind === "once"
  startDay?: number;         // dipakai jika kind === "range" (1–31)
  endDay?: number;           // dipakai jika kind === "range" (1–31)
}
```
- Migrasi otomatis: bill lama tanpa `kind` dianggap `"once"`.
- Fungsi `compute()` diupdate: saat membangun `dayBills`, untuk `kind: "range"` tagihan dimunculkan di setiap tanggal antara `startDay`–`endDay` (di-clamp ke jumlah hari di bulan tsb), dengan `amount` per hari.
- `totalBills` jadi penjumlahan kontribusi nyata di bulan tsb (`amount × jumlah hari aktif` untuk range, `amount` untuk once).

### 2. UI input tagihan (`src/routes/simulasi.tsx`)

Tiap baris tagihan: tambahkan toggle tipe (Sekali / Rentang).
- Mode **Sekali**: field "Tanggal" (1–31) seperti sekarang.
- Mode **Rentang**: dua field "Dari tgl" & "Sampai tgl" (1–31), label amount berubah jadi "Nominal per hari".
- Validasi ringan: `start ≤ end`.
- Sama untuk dialog "Template tagihan".

### 3. Tampilan turunan (otomatis ikut karena pakai `result.rows`)

- **Kalender** (`kalender.tsx`) — hari di rentang akan otomatis berwarna emas + tooltip menampilkan tagihan harian itu.
- **Rincian harian** (`rincian.tsx`) — kolom tagihan menampilkan baris yang sama setiap hari dalam rentang.
- **Grafik** (`grafik.tsx`) — bar tetap emas pada hari yang ada tagihannya.
- **Laporan WA/CSV/Copy** (`budget.ts` → `buildReportWA`, `buildCSV`) — di bagian "TAGIHAN", baris range ditulis: `Jajan — Rp20.000/hari × tgl 1–15 (total Rp300.000)`. Rincian harian tetap menampilkan kontribusi per hari.

### 4. Insight (`compute`)

- `biggestBill` dihitung berdasarkan kontribusi nyata di bulan tsb (untuk range = `amount × jumlahHari`), supaya "tagihan terbesar" tetap akurat.
- `hardestDay`, rasio, talangan, status — otomatis ikut karena dasar perhitungannya `rows`.

## Yang tidak diubah

- Sync `qwerty2026`, localStorage, layout, struktur halaman, sumber pemasukan.
- Format laporan secara umum tetap; hanya baris tagihan range yang dapat notasi tambahan.

## File yang disentuh

- `src/lib/budget.ts` (tipe, migrasi, compute, formatter laporan)
- `src/routes/simulasi.tsx` (form tagihan + template)
- (otomatis terdampak, tidak perlu edit logika) `kalender.tsx`, `rincian.tsx`, `grafik.tsx`, `laporan.tsx`

## Plan

### 1. Hapus "White-label"
- `src/components/app-shell.tsx` baris 59 → `Gibikey Studio`
- `src/components/app-shell.tsx` baris 94 → `💎 Anggaran Keluarga · by Gibikey Studio`
- `src/routes/__root.tsx` baris 50 → hapus kata "White-label" dari meta description

### 2. Sinkron HP ↔ PC dgn kode tetap `qwerty2026`

**Aktifkan Lovable Cloud** (database online).

**Tabel** `sync_snapshots`:
- `code` text PRIMARY KEY
- `data` jsonb
- `updated_at` timestamptz default now()
- RLS aktif, policy: `SELECT` & `INSERT` & `UPDATE` untuk semua (anon) — aman karena akses dibatasi via server function yg hanya menerima kode tertentu

**Server functions** di `src/lib/sync.functions.ts`:
- `pullSync()` → ambil row dgn code `qwerty2026`, return `data` (atau null)
- `pushSync({ data })` → upsert ke code `qwerty2026`

Kode `qwerty2026` di-hardcode di server side sbg konstanta — client tidak bisa override.

**Integrasi `budget-store.tsx`:**
- Saat hydrate: `pullSync()` dulu → kalau ada data cloud & lebih baru dari localStorage, pakai cloud
- Saat `state` / `templates` / `history` berubah → debounce 1.2 detik → `pushSync({ data: {...semua...} })`
- State indikator: `idle | syncing | synced | error`

**UI — tampilkan kode di setiap header:**
- Edit `src/components/sticky-header.tsx` → tambah baris kecil di pojok kanan atas:
  - `🔑 Kode Sinkron: qwerty2026` + tombol Copy
  - Indikator status sinkron (titik + label: "Tersinkron", "Menyimpan…", "Offline")
- Karena `StickyHeader` dipakai di semua route (dashboard, simulasi, grafik, kalender, rincian, riwayat, laporan), kode otomatis muncul di mana-mana

### Catatan
- Sederhana & last-write-wins. Cocok utk 1 user multi-device. Jika edit di 2 device bersamaan, yg simpan terakhir menang.
- localStorage tetap jadi cache offline — kalau Cloud lambat/down, app tetap jalan.
- Kode `qwerty2026` sengaja gampang diingat sesuai permintaan; bisa diganti nanti via konstanta di kode.

### File yg disentuh
- `src/components/app-shell.tsx` (hapus white-label)
- `src/routes/__root.tsx` (hapus white-label)
- `src/components/sticky-header.tsx` (tampilkan kode + status sinkron)
- `src/lib/budget-store.tsx` (integrasi pull/push)
- baru: `src/lib/sync.functions.ts` (server fn)
- migration SQL: tabel `sync_snapshots`

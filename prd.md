# Product Requirements Document (PRD): Sistem POS Toko Plastik

**Status:** Draft | **Target Perangkat:** Web/Tablet/Desktop (Responsive) | **Fokus Utama:** Ringan & Cepat (High Performance)

---

## 1. Ringkasan Eksekutif

Aplikasi Point of Sale (POS) khusus untuk toko plastik yang dirancang sangat ringan, responsif, dan mudah digunakan berbasis web. Sistem ini akan menangani siklus bisnis dari hulu ke hilir: mulai dari pembelian stok dari suplier (termasuk konversi satuan dus ke pcs), pencatatan modal, transaksi kasir (dengan diskon, poin member, dan pembayaran QRIS/Cash), hingga manajemen piutang untuk pelanggan khusus (TOP), serta pelaporan laba/rugi otomatis.

## 2. Objektif & Metrik Keberhasilan

* **Performa:** Waktu muat halaman (load time) di bawah 2 detik; sistem kasir dapat memproses transaksi tanpa *lag* (bisa bekerja optimal di spesifikasi komputer kasir rendah/tablet).
* **Akurasi Laba:** Selisih antara harga modal dan harga jual otomatis terkalkulasi 100% akurat secara *real-time*.
* **Manajemen Pelanggan:** Peningkatan retensi pelanggan melalui sistem Poin Member dan kemudahan pencatatan hutang (TOP).

---

## 3. Fitur Utama & Kebutuhan Fungsional (Functional Requirements)

### 3.1. Manajemen Inventaris (Inventory Management)

Modul untuk mengelola barang masuk, keluar, dan peringatan stok.

* **Konversi Satuan (Unit Splitting):** Kemampuan memecah barang besar (Grosir) ke Eceran.
* *Contoh:* Input 1 Dus "Plastik HD 15" -> dikonversi menjadi 100 pack/pcs di sistem.


* **Penerimaan Barang (Inbound):**
* Mencatat penambahan stok berdasarkan Suplier.
* Mencatat **Harga Modal (Cost/HPP)** per unit saat barang masuk.
* Total nilai pembelian dari suplier otomatis masuk sebagai **Pengeluaran** di modul Keuangan.


* **Low Stock Alerts:** Sistem otomatis memberikan notifikasi (di Dashboard dan modul Inventory) jika stok suatu barang berada di angka **< 5 item**.

### 3.2. Transaksi Kasir (POS - Point of Sale)

Antarmuka kasir yang dirancang minimalis dan responsif untuk kecepatan pelayanan.

* **Diskon Manual:** Field input persentase diskon (%). Sistem otomatis menampilkan nominal potongan (Rp) di layar kasir.
* **Integrasi Member:** Fitur pencarian/input nomor HP pelanggan untuk menarik data member, menghitung penambahan poin, atau menggunakan poin sebagai alat potong harga (Redeem).
* **Metode Pembayaran:**
* **Cash:** Input uang diterima, sistem hitung kembalian.
* **QRIS:** Generate QR atau konfirmasi pembayaran QRIS.
* **TOP / Kasbon:** (Khusus pelanggan terdaftar TOP - lihat bagian 3.7).



### 3.3. Modul Member & Loyalitas

* **Pendaftaran:** Cukup menggunakan Nomor Handphone dan Nama.
* **Perolehan Poin:**
* Syarat: Total belanja >= Rp 100.000.
* Perhitungan: 0.5% dari total belanja dikonversi menjadi Poin (Contoh: Belanja Rp 1.000.000 = Poin setara Rp 5.000).


* **Penggunaan Poin (Redeem):** Kasir dapat menginput nominal poin yang ingin dipakai oleh member untuk mengurangi total belanja.

### 3.4. Manajemen Pelanggan Khusus (TOP / Term of Payment)

Modul untuk mencatat pelanggan yang dipercaya mengambil barang terlebih dahulu (Piutang/Kasbon).

* **TOP Mingguan:** Pelanggan bebas mengambil barang tanpa bayar di depan. Sistem mencatat daftar barang yang diambil dan mengakumulasi total tagihan. Tagihan dicetak dan ditagih setiap siklus 1 minggu.
* **TOP Harian (Pagi ambil, Sore bayar):** Sama seperti mingguan namun batas waktunya hari yang sama. Pada sore hari, kasir dapat menarik "Laporan Tagihan Harian" khusus pelanggan ini untuk proses pelunasan.
* **Riwayat Cicilan/Pelunasan:** Fitur bagi kasir/admin untuk mencatat saat pelanggan TOP melakukan pembayaran (bisa lunas sebagian atau seluruhnya).

### 3.5. Keuangan & Margin Report (Finance Dashboard)

* **Pencatatan Otomatis:**
* *Pemasukan:* Berasal dari transaksi POS (Cash & QRIS) dan pelunasan TOP.
* *Pengeluaran:* Pembelian stok dari suplier, atau pengeluaran operasional manual (listrik, gaji, dll).


* **Margin Report (Laba/Rugi):** Sistem menghitung keuntungan kotor berdasarkan formula: `(Harga Jual - Harga Modal/Suplier) x Quantity Terjual`.
* **Filter Laporan:** Tombol cepat untuk melihat data Harian, Mingguan, Bulanan, dan Tahunan (Pemasukan, Pengeluaran, Laba Bersih).

### 3.6. Manajemen User (Role-Based Access Control)

Sistem membatasi menu berdasarkan role pengguna yang login:

| Fitur / Menu | Superadmin | Kasir |
| --- | --- | --- |
| **POS (Transaksi)** | ✅ Ya | ✅ Ya |
| **Daftar Member & Input Poin** | ✅ Ya | ✅ Ya |
| **Pelunasan Hutang TOP** | ✅ Ya | ✅ Ya |
| **Dashboard Keuangan Utama** | ✅ Ya | ✅ Ya |
| **Master Data (Tambah Barang, Modal)** | ✅ Ya | ✅ Ya |
| **Manajemen Suplier & Pengeluaran** | ✅ Ya | ✅ Ya |
| **Buat/Edit User** | ✅ Ya | ❌ Tidak |

### 3.7. Dashboard Eksekutif

Halaman pertama setelah login yang menyajikan ringkasan bisnis:

1. **Total Pendapatan Hari Ini:** Angka total gross sales.
2. **Total Laba Hari Ini:** Laba bersih dari penjualan.
3. **Alert Stok Menipis:** Daftar barang dengan stok < 5.
4. **Tagihan TOP Belum Lunas (Sore Ini/Minggu Ini):** Peringatan tagihan harian yang harus ditagih sore ini, atau tagihan mingguan yang jatuh tempo.

---

## 4. Kebutuhan Non-Fungsional (Non-Functional Requirements)

* **UI/UX (Responsif):** Layout menggunakan sistem *Grid* agar bisa menyesuaikan diri dengan layar lebar (Monitor Kasir 15-20 inch), Tablet (iPad/Android 10 inch), dan Mobile (hanya untuk cek laporan oleh Admin). Modul POS harus dioptimalkan untuk navigasi *keyboard* (shortcut) atau *touchscreen* meminimalisir penggunaan mouse.
* **Ringan (Lightweight):**
* Penggunaan teknologi *Single Page Application* (SPA) agar tidak ada *loading screen* setiap pindah menu.
* Query database untuk laporan (terutama laporan tahunan) harus menggunakan metode *indexing* agar tidak memberatkan server saat data sudah besar.


* **Offline Tolerance (Opsional namun disarankan):** Service worker menyimpan transaksi sementara jika internet putus singkat, dan melakukan *sync* saat internet kembali.

---

## 5. Rekomendasi Arsitektur & Teknologi

Untuk mencapai target "Ringan dan Responsif", disarankan menggunakan stack modern yang tidak memakan banyak *resource*:

* **Frontend:** React.js atau Vue.js (Sangat cepat, perpindahan halaman tanpa *reload*). Styling menggunakan TailwindCSS agar ukuran file kecil.
* **Backend:** Node.js (Express) atau Go (Golang - direkomendasikan untuk performa sangat cepat).
* **Database:** PostgreSQL. Sangat kuat untuk aplikasi finansial dan mampu menangani relasi kompleks seperti konversi satuan (Dus -> Pcs) dan laporan margin.
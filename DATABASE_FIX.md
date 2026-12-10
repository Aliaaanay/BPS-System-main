## 🔧 PERBAIKAN KONEKSI DATABASE

Saya sudah melakukan perbaikan pada konfigurasi database Anda:

### ✅ Perubahan yang dilakukan:

**1. Backend Database Config** (`backend/config/db.js`)
   - ✅ Menambahkan connection timeout (10 detik)
   - ✅ Menambahkan connection pool management
   - ✅ Menambahkan retry logic (3x percobaan)
   - ✅ Mengatur timezone ke WIB (+07:00)

---

## 🚀 LANGKAH BERIKUTNYA - MULAI MYSQL

MySQL server belum berjalan. Pilih salah satu metode di bawah:

### **OPTION 1: Menggunakan XAMPP (Paling Mudah)**

1. Buka XAMPP Control Panel
2. Cari "MySQL" dan klik tombol **Start** (warna hijau)
3. Tunggu hingga status berubah menjadi "Running"
4. Buka PowerShell dan jalankan:
   ```powershell
   cd d:\BPS-System\backend
   node index.js
   ```

### **OPTION 2: Menggunakan Windows Service**

Jalankan di PowerShell **sebagai Administrator**:
```powershell
# Untuk MySQL 8.0
net start MySQL80

# ATAU jika versi lama:
net start MySQL57

# Kemudian cek status
mysql -u root
```

### **OPTION 3: Script Otomatis (Windows Batch)**

Double-click file ini:
```
d:\BPS-System\backend\start-mysql.bat
```

---

## ✅ VERIFIKASI KONEKSI

Setelah MySQL berjalan, jalankan script verifikasi:

```powershell
cd d:\BPS-System\backend
node verify-db.js
```

Script ini akan:
- ✅ Memeriksa koneksi ke MySQL
- ✅ Membuat database jika belum ada
- ✅ Menampilkan status setup

---

## ⚠️ JIKA MASIH ERROR

**Error: "connect ETIMEDOUT"**
- Pastikan MySQL service sudah berjalan
- Cek port 3306 tidak terblokir firewall
- Verify user "root" tersedia tanpa password

**Error: "Access denied"**
- Password user "root" mungkin ada
- Update `.env` atau `backend/config/db.js` dengan password yang benar

**Tidak bisa connect ke localhost**
- Ganti "localhost" dengan "127.0.0.1" di `backend/config/db.js`

---

## 📝 CONFIG FILE BARU

File yang sudah diperbaiki:
- ✅ `backend/config/db.js` - Konfigurasi database yang robust

File pembantu yang dibuat:
- ✅ `backend/verify-db.js` - Verifikasi & setup database otomatis
- ✅ `backend/start-mysql.bat` - Script untuk mulai MySQL service

---

Hubungi saya setelah MySQL berjalan dan update database sudah siap! 🎉

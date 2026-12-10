@echo off
REM Script untuk memulai MySQL dan menjalankan aplikasi BPS System

chcp 65001 >nul
setlocal enabledelayedexpansion

echo.
echo ╔══════════════════════════════════════════════════════╗
echo ║     BPS SYSTEM - SETUP & RUN TOOL                    ║
echo ╚══════════════════════════════════════════════════════╝
echo.

REM CEK APAKAH MYSQL SEDANG BERJALAN
echo 🔍 Memeriksa status MySQL Server...
echo.

sc query MySQL80 >nul 2>&1
if !errorlevel! equ 0 (
    echo ✅ MySQL80 Service ditemukan.
    
    REM CEK APAKAH SUDAH RUNNING
    sc query MySQL80 | find "STATE" | find "RUNNING" >nul 2>&1
    if !errorlevel! equ 0 (
        echo ✅ MySQL80 sudah RUNNING!
    ) else (
        echo ⏸️  MySQL80 ditemukan tapi belum berjalan.
        echo 📝 Memulai MySQL80 service...
        echo.
        
        REM Jalankan dengan admin privileges
        net start MySQL80 >nul 2>&1
        
        if !errorlevel! equ 0 (
            echo ✅ MySQL80 berhasil dimulai!
            timeout /t 2 /nobreak
        ) else (
            echo ❌ Gagal memulai MySQL80 service.
            echo.
            echo 💡 SOLUSI: Buka XAMPP Control Panel dan klik Start di MySQL
            echo.
            pause
            exit /b 1
        )
    )
) else (
    echo ⚠️  MySQL80 Service tidak ditemukan.
    echo.
    echo 💡 Kemungkinan Anda menggunakan XAMPP atau MySQL 5.7
    echo.
    echo 📋 LANGKAH MANUAL:
    echo 1. Buka XAMPP Control Panel
    echo 2. Klik tombol "Start" di sebelah "MySQL"
    echo 3. Tunggu status berubah menjadi "Running"
    echo 4. Jalankan script ini lagi
    echo.
    pause
    exit /b 1
)

echo.
echo 📝 Verifikasi database...
echo.

cd /d "%~dp0"
node verify-db.js

if !errorlevel! neq 0 (
    echo.
    echo ❌ Database verification gagal.
    echo.
    pause
    exit /b 1
)

echo.
echo 🚀 Menjalankan BPS System...
echo.

node index.js

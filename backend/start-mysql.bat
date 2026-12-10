@echo off
chcp 65001 >nul
echo 🚀 Memulai MySQL Server...
echo.

REM Cek versi MySQL yang terinstall
for /f "tokens=*" %%a in ('net start ^| find /i "mysql"') do (
    set mysql_service=%%a
)

REM Jika tidak menemukan di running services, coba start MySQL80
if "!mysql_service!"=="" (
    echo 📝 Mencoba memulai MySQL80 service...
    net start MySQL80
    if errorlevel 1 (
        echo 📝 MySQL80 tidak ditemukan, mencoba MySQL57...
        net start MySQL57
        if errorlevel 1 (
            echo ❌ Tidak bisa menemukan MySQL service
            echo.
            echo 💡 Solusi alternatif:
            echo 1. Buka XAMPP Control Panel
            echo 2. Klik tombol "Start" di sebelah "MySQL"
            echo 3. Tunggu hingga status berubah menjadi "Running"
            echo 4. Buka PowerShell lagi dan jalankan: node index.js
            pause
            exit /b 1
        )
    )
) else (
    echo ✅ MySQL sudah berjalan: !mysql_service!
)

echo.
echo ✅ MySQL sudah siap! Sekarang jalankan: node index.js
echo.
pause

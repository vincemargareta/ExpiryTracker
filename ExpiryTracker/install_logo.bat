@echo off
set "source=C:\Users\Dimas Putra Perdana\.gemini\antigravity\brain\46d8faac-7c63-4b8b-ba03-0c26f25c26fe\expiry_tracker_logo_1777348756901.png"
set "target=c:\laragon\www\JOKIAN24PART2\ExpiryTracker\src\assets\icon\logo.png"

echo Menyalin logo...
copy /y "%source%" "%target%"

if %errorlevel% equ 0 (
    echo Logo berhasil disalin ke %target%
) else (
    echo Gagal menyalin logo. Silakan periksa path file.
)
pause

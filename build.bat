@echo off
title Build Nyaa Release (Executable & Installer)
echo ========================================================
echo [1/2] Xay dung Frontend (Vite + React)...
echo ========================================================
call bun run build
if %errorlevel% neq 0 (
    echo [LOI] Khong the build frontend! Vui long kiem tra.
    pause
    exit /b %errorlevel%
)

echo.
echo ========================================================
echo [2/2] Dong goi Tauri Release .exe & Installer...
echo ========================================================
call bun run tauri build
if %errorlevel% neq 0 (
    echo [LOI] Dong goi that bai!
    pause
    exit /b %errorlevel%
)

echo.
echo ========================================================
echo [HOAN TAT] File .exe va bo cai dat da duoc tao tai:
echo src-tauri\target\release\
echo src-tauri\target\release\bundle\nsis\
echo ========================================================
pause

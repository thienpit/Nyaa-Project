@echo off
:: Tu dong nang quyen Administrator
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo Dang yeu cau quyen Administrator...
    powershell -Command "Start-Process '%~f0' -Verb RunAs"
    exit /b
)

title Cai dat Visual Studio C++ Build Tools
echo ========================================================
echo Dang tai bo cai Visual Studio C++ Build Tools tu Microsoft...
echo ========================================================
echo.

curl.exe -L -o "%TEMP%\vs_buildtools.exe" "https://aka.ms/vs/17/release/vs_buildtools.exe"

echo.
echo ========================================================
echo Dang cai dat workload C++ Build Tools...
echo Vui long doi den khi thanh tien trinh hoan tat.
echo ========================================================
echo.

"%TEMP%\vs_buildtools.exe" --passive --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended

echo.
echo ========================================================
echo Hoan tat! Nhan phim bat ky de dong.
echo ========================================================
pause

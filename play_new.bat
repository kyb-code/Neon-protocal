@echo off
cd /d "%~dp0"
title NEON PROTOCOL Launcher

where python >nul 2>nul
if %errorlevel%==0 (
    set PY_CMD=python
    goto run
)

where py >nul 2>nul
if %errorlevel%==0 (
    set PY_CMD=py -3
    goto run
)

echo Python이 설치되어 있지 않거나 PATH에 등록되어 있지 않습니다.
echo 이 게임은 로컬 웹서버 실행이 필요합니다.
pause
exit /b

:run
powershell -NoProfile -Command "try { $r = Invoke-WebRequest -Uri 'http://localhost:8137' -UseBasicParsing -TimeoutSec 2; if ($r.Content -match 'NEON PROTOCOL') { exit 0 } else { exit 2 } } catch { exit 1 }"
if %errorlevel%==0 goto open
if %errorlevel%==2 goto altport

start "NEON PROTOCOL server" /min cmd /c %PY_CMD% -m http.server 8137 --directory "%~dp0"
timeout /t 2 /nobreak >nul
goto open

:altport
echo Port 8137 is used by another program. Starting on port 8767 instead...
start "NEON PROTOCOL server" /min cmd /c %PY_CMD% -m http.server 8767 --directory "%~dp0"
timeout /t 2 /nobreak >nul
start http://localhost:8767
exit /b

:open
start http://localhost:8137
exit /b
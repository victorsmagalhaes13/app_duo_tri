@echo off
chcp 65001 >nul
title Duotri
cd /d "%~dp0"

where npm >nul 2>nul
if errorlevel 1 (
  echo [ERRO] Node.js/npm nao encontrado. Instale em https://nodejs.org e tente de novo.
  pause
  exit /b 1
)

if not exist "node_modules" (
  echo Instalando dependencias pela primeira vez...
  call npm install
  if errorlevel 1 (
    echo [ERRO] Falha ao instalar dependencias.
    pause
    exit /b 1
  )
)

set "PORT=3002"

rem Se a porta ja estiver em uso, o Duotri provavelmente ja esta rodando: so abre o navegador
powershell -NoProfile -Command "if (Get-NetTCPConnection -LocalPort %PORT% -State Listen -ErrorAction SilentlyContinue) { exit 1 }"
if errorlevel 1 (
  echo A porta %PORT% ja esta em uso - abrindo http://localhost:%PORT%
  echo Se aparecer outro projeto, feche o programa que esta usando a porta %PORT% e rode de novo.
  start http://localhost:%PORT%
  timeout /t 5 >nul
  exit /b 0
)

echo.
echo Iniciando o Duotri em http://localhost:%PORT%
echo Feche esta janela (ou Ctrl+C) para encerrar.
echo.

rem Abre o navegador alguns segundos depois, enquanto o servidor sobe
start "" /b cmd /c "timeout /t 6 /nobreak >nul & start http://localhost:%PORT%"

call npm run dev -- -p %PORT%
pause

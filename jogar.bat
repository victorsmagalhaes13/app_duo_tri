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

echo.
echo Iniciando o Duotri em http://localhost:3000
echo Feche esta janela (ou Ctrl+C) para encerrar.
echo.

rem Abre o navegador alguns segundos depois, enquanto o servidor sobe
start "" /b cmd /c "timeout /t 6 /nobreak >nul & start http://localhost:3000"

call npm run dev
pause

@echo off
rem Abre o painel neste computador. A janela minimizada "Painel de Estudos" e o servidor local.
cd /d "%~dp0"
where node >nul 2>nul || (echo O painel precisa do Node.js: https://nodejs.org & pause & exit /b 1)
start "Painel de Estudos" /min node ferramentas\servir.mjs
ping -n 2 127.0.0.1 >nul
start "" http://localhost:8321/

@echo off
echo Demarrage StockEnvie...

start "Backend - StockEnvie" cmd /k "cd /d d:\projets\Envie\Envie-code\backend && npm run dev"
timeout /t 2 /nobreak >nul
start "Frontend - StockEnvie" cmd /k "cd /d d:\projets\Envie\Envie-code\frontend && npm run dev"

echo Serveurs lances !
echo Backend  : http://localhost:3001
echo Frontend : http://localhost:5173
echo.
pause

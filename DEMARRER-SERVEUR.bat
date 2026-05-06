@echo off
title StockEnvie - Demarrage
cd /d d:\projets\Envie\Envie-code

echo Demarrage MySQL...
net start mysql
if errorlevel 1 (
  echo MySQL deja en cours ou erreur - on continue...
)

timeout /t 2 /nobreak >nul

echo Demarrage serveur StockEnvie...
pm2 start ecosystem.config.cjs

echo.
echo ✓ MySQL + Serveur StockEnvie demarres !
echo.
echo Acces local  : http://localhost:3001
echo Acces reseau : http://192.168.17.128:3001
echo.
pause

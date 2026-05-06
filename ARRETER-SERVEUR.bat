@echo off
title StockEnvie - Arret
cd /d d:\projets\Envie\Envie-code

pm2 stop stockenvie-backend
net stop mysql

echo.
echo ✓ Serveur StockEnvie et MySQL arretes.
echo.
pause

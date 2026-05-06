@echo off
:: ============================================================
::  CONFIGURATION — modifie uniquement cette section
:: ============================================================

set DOSSIER_BACKUP=D:\backups\stockenvie
set JOURS_A_GARDER=30

:: (ne pas modifier sous cette ligne)
:: ============================================================

set MYSQL=C:\xampp\mysql\bin\mysqldump.exe
set DB_NAME=stock_envie
set DB_USER=root
set DB_PASS=

:: Nom du fichier avec date et heure
for /f "tokens=1-3 delims=/" %%a in ("%date%") do set DATE_FMT=%%c-%%b-%%a
for /f "tokens=1-2 delims=:." %%a in ("%time: =0%") do set HEURE_FMT=%%a%%b
set FICHIER=%DOSSIER_BACKUP%\backup_%DATE_FMT%_%HEURE_FMT%.sql

:: Créer le dossier si inexistant
if not exist "%DOSSIER_BACKUP%" mkdir "%DOSSIER_BACKUP%"

:: Lancer le backup
echo Backup en cours...
"%MYSQL%" -u %DB_USER% %DB_NAME% > "%FICHIER%"

if errorlevel 1 (
  echo ERREUR : le backup a echoue !
) else (
  echo ✓ Backup OK : %FICHIER%
)

:: Supprimer les backups plus vieux que X jours
forfiles /p "%DOSSIER_BACKUP%" /s /m *.sql /d -%JOURS_A_GARDER% /c "cmd /c del @path" 2>nul

echo.
echo Backups conserves : %JOURS_A_GARDER% derniers jours
echo Dossier          : %DOSSIER_BACKUP%
echo.

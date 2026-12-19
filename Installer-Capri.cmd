@echo off
rem Double-clic : installe Capri (dependances + installateur .exe + raccourci sur le bureau).
rem Il faut Node.js (https://nodejs.org) ; Git n'est pas necessaire ici.
setlocal
cd /d "%~dp0"
title Installation de Capri

where npm >nul 2>nul
if errorlevel 1 (
  echo Node.js n'est pas installe. Installe la version LTS sur https://nodejs.org puis relance ce fichier.
  pause
  exit /b 1
)

echo [1/3] Installation des dependances...
call npm install || goto :fail

echo [2/3] Creation de l'installateur Capri...
set CSC_IDENTITY_AUTO_DISCOVERY=false
call npm run dist || goto :fail

echo [3/3] Lancement de l'installateur...
for %%f in ("dist\Capri-Setup-*.exe") do (
  start "" "%%f"
  echo Termine. Capri s'installe, avec un raccourci sur le bureau.
  pause
  exit /b 0
)
echo Installateur introuvable dans le dossier dist.
:fail
echo.
echo Une etape a echoue. Copie le message ci-dessus et envoie-le moi.
pause
exit /b 1

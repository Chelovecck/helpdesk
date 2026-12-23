@echo off
start "HelpDesk backend" cmd /k "%~dp0start-backend.cmd"
start "HelpDesk frontend" cmd /k "%~dp0start-frontend.cmd"
echo Открываем http://localhost:5173 ...
timeout /t 4 /nobreak >nul
start "" http://localhost:5173

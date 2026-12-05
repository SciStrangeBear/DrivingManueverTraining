@echo off
cd /d "%~dp0"
if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv
    if errorlevel 1 exit /b 1
)
echo Open http://127.0.0.1:8000/src/views/index.html
echo Press Ctrl+C to stop the server.
".venv\Scripts\python.exe" -m http.server 8000 --bind 127.0.0.1
pause

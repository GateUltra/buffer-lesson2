@echo off
cd /d "%~dp0"
where py >nul 2>nul
if errorlevel 1 goto usepython
py -3 launch_preview.py
goto done
:usepython
python launch_preview.py
:done
if errorlevel 1 pause

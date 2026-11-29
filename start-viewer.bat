@echo off
setlocal
title DICOM MPR Viewer Portable
cd /d "%~dp0"

if not exist "%~dp0node\node.exe" (
  echo ERROR: Missing node\node.exe in this portable package.
  echo Please extract the complete ZIP before running this file.
  pause
  exit /b 1
)

"%~dp0node\node.exe" "%~dp0server.mjs" --open
echo.
pause

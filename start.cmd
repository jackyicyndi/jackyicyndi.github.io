@echo off
REM 双击这个文件即可启动本地预览，然后浏览器打开 http://localhost:5173
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 没有找到 node，请确认 C:\Users\jacky\nodejs 已加入 PATH，或重新打开终端再试。
  pause
  exit /b 1
)

call npm run dev
pause

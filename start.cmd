@echo off
setlocal
cd /d "%~dp0"
set "PATH=C:\Users\jacky\nodejs;%PATH%"

rem 已经有测试页在运行时，不再启动第二个 Vite（会因 strictPort 直接退出导致窗口一闪而过）
curl.exe -s -o NUL --max-time 2 http://127.0.0.1:5173/ >nul 2>nul
if not errorlevel 1 (
  echo.
  echo  测试页已经在运行：
  echo  http://127.0.0.1:5173/
  echo.
  echo  正在用默认浏览器打开；如果没有自动打开，请手动复制上面的地址。
  start "" "http://127.0.0.1:5173/"
  pause >nul
  exit /b 0
)

where node >nul 2>nul
if errorlevel 1 (
  echo [错误] 没有找到 node。
  echo 请检查 C:\Users\jacky\nodejs 是否存在，或重新打开终端再试。
  pause
  exit /b 1
)

echo 正在启动本地测试页...
echo 启动完成后在浏览器打开: http://127.0.0.1:5173/
echo 这个窗口不要关；关掉后测试页会停止。
echo.
call npm.cmd run dev -- --host 127.0.0.1

echo.
echo 本地测试页已停止，按任意键关闭窗口...
pause >nul
endlocal

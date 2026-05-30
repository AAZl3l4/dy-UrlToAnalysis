@echo off
setlocal enabledelayedexpansion

set "PORT=3000"
set "PID_FILE=server.pid"

if "%~1"=="" goto :menu
if /i "%~1"=="start" goto :start
if /i "%~1"=="stop" goto :stop
if /i "%~1"=="restart" goto :restart
if /i "%~1"=="status" goto :status
if /i "%~1"=="install" goto :install
goto :menu

:menu
echo.
echo  ====================================
echo   Douyin Comment Analyzer
echo  ====================================
echo   1. start    - start server
echo   2. stop     - stop server
echo   3. restart  - restart server
echo   4. status   - check status
echo   5. install  - install deps
echo   0. exit
echo  ====================================
echo.
set /p choice=please select: 

if "%choice%"=="1" goto :start
if "%choice%"=="2" goto :stop
if "%choice%"=="3" goto :restart
if "%choice%"=="4" goto :status
if "%choice%"=="5" goto :install
if "%choice%"=="0" exit /b 0
goto :menu

:check_node
where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Node.js not found, install Node.js 16+ first
    echo         https://nodejs.org/
    exit /b 1
)
for /f "tokens=*" %%v in ('node -v 2^>nul') do set "NODE_VER=%%v"
echo [INFO] Node.js: %NODE_VER%
exit /b 0

:check_chrome
set "CHROME_FOUND=0"
if exist "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe" (
    set "CHROME_PATH=%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe"
    set "CHROME_FOUND=1"
)
if exist "C:\Program Files\Google\Chrome\Application\chrome.exe" (
    set "CHROME_PATH=C:\Program Files\Google\Chrome\Application\chrome.exe"
    set "CHROME_FOUND=1"
)
if exist "C:\Program Files (x86)\Google\Chrome\Application\chrome.exe" (
    set "CHROME_PATH=C:\Program Files (x86)\Google\Chrome\Application\chrome.exe"
    set "CHROME_FOUND=1"
)
if "%CHROME_FOUND%"=="0" (
    echo [WARN] Google Chrome not found, fetch will not work
    echo        https://www.google.com/chrome/
    exit /b 1
)
echo [INFO] Chrome: %CHROME_PATH%
exit /b 0

:check_deps
if not exist "node_modules" (
    echo [WARN] node_modules not found, installing...
    call npm install --production
)
exit /b 0

:install
echo.
echo  ====================================
echo   Install Dependencies
echo  ====================================
echo.
call :check_node
if %errorlevel% neq 0 exit /b 1

echo [1/2] Checking npm...
where npm >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] npm not found
    exit /b 1
)

echo [2/2] Installing dependencies...
call npm install --production
if %errorlevel% neq 0 (
    echo [ERROR] Install failed
    exit /b 1
)

echo.
echo [OK] Dependencies installed!
echo.
pause
goto :menu

:start
echo.
echo  ====================================
echo   Start Server
echo  ====================================
echo.

call :check_node
if %errorlevel% neq 0 (
    echo.
    pause
    goto :menu
)

call :check_chrome

call :check_deps

netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    echo [WARN] Port %PORT% already in use
    echo        Use restart or stop first
    echo.
    pause
    goto :menu
)

echo [INFO] Starting server...
start "" /b node server.js
timeout /t 2 /nobreak >nul

netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
        echo !PID! > %PID_FILE%
        echo [OK] Server started!
        echo [INFO] PID: %%p
        echo [INFO] URL: http://localhost:%PORT%
    )
) else (
    echo [ERROR] Server start failed
)

echo.
pause
goto :menu

:stop
echo.
echo  ====================================
echo   Stop Server
echo  ====================================
echo.

for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING" 2^>nul') do (
    echo [INFO] Stopping PID: %%p
    taskkill /pid %%p /f >nul 2>nul
    if !errorlevel! equ 0 (
        echo [OK] Server stopped
    ) else (
        echo [ERROR] Stop failed, try run as admin
    )
    del %PID_FILE% >nul 2>nul
    goto :stop_done
)

echo [INFO] Server is not running
:stop_done
echo.
pause
goto :menu

:restart
echo.
echo  ====================================
echo   Restart Server
echo  ====================================
echo.

for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING" 2^>nul') do (
    echo [INFO] Stopping PID: %%p
    taskkill /pid %%p /f >nul 2>nul
)
timeout /t 2 /nobreak >nul
echo [INFO] Restarting...
goto :start

:status
echo.
echo  ====================================
echo   Server Status
echo  ====================================
echo.

call :check_node
call :check_chrome

netstat -ano | findstr ":%PORT% " | findstr "LISTENING" >nul 2>nul
if %errorlevel% equ 0 (
    for /f "tokens=5" %%p in ('netstat -ano ^| findstr ":%PORT% " ^| findstr "LISTENING"') do (
        echo [RUNNING] PID: %%p
        echo [URL]     http://localhost:%PORT%
    )
) else (
    echo [STOPPED] Server is not running
)

if exist "node_modules" (
    echo [DEPS]    Installed
) else (
    echo [DEPS]    Not installed, run install first
)

echo.
pause
goto :menu
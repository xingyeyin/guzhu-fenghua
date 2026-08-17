@echo off
chcp 65001 >nul
title 古筑风华 - 一键安装启动（前后端分离 + SQLite）

echo.
echo ============================================================
echo            古建筑可视化项目 一键安装启动
echo ============================================================
echo.

set "PROJECT_DIR=%~dp0"
set "BACKEND_DIR=%PROJECT_DIR%backend"
set "NODE_DIR=%PROJECT_DIR%node"
set "NODE_URL=https://nodejs.org/dist/v24.16.0/node-v24.16.0-win-x64.zip"

echo [1/4] 检查 Node.js...
where node >nul 2>nul
if errorlevel 1 (
    echo   未检测到系统 Node.js，正在下载便携版 Node.js (约30MB)...
    powershell -Command "Invoke-WebRequest -Uri '%NODE_URL%' -OutFile '%PROJECT_DIR%node.zip' -UseBasicParsing"
    if not exist "%PROJECT_DIR%node.zip" (
        echo [错误] Node.js 下载失败，请检查网络连接
        pause
        exit /b 1
    )
    powershell -Command "Expand-Archive -Path '%PROJECT_DIR%node.zip' -DestinationPath '%PROJECT_DIR%' -Force"
    if exist "%PROJECT_DIR%node-v24.16.0-win-x64\node.exe" (
        ren "%PROJECT_DIR%node-v24.16.0-win-x64" node
        del "%PROJECT_DIR%node.zip"
        echo   Node.js 便携版安装完成
    ) else (
        echo [错误] Node.js 解压失败
        pause
        exit /b 1
    )
    set "PATH=%NODE_DIR%;%PATH%"
) else (
    echo   系统 Node.js 已安装
)

echo.
echo [2/4] 安装后端依赖...
cd /d "%BACKEND_DIR%"
if not exist "node_modules" (
    call npm install --silent
    if errorlevel 1 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo   依赖已就绪
)

echo.
echo [3/4] 初始化本地数据库（SQLite，无需安装 MySQL）...
if not exist "data\heritage.db" (
    call node scripts\seedDatabase.js
    if errorlevel 1 (
        echo [错误] 数据库初始化失败
        pause
        exit /b 1
    )
) else (
    echo   数据库已存在
)

echo.
echo [4/4] 启动服务...
tasklist /FI "IMAGENAME eq node.exe" 2>NUL | find /I /N "node.exe">NUL
if "%ERRORLEVEL%"=="0" (
    echo   检测到已有 Node 进程，尝试终止...
    taskkill /F /IM node.exe >nul 2>&1
    timeout /t 2 /nobreak >nul
)
start "Guzhu Backend" cmd /k "node src\server.js"
echo   等待服务启动...
timeout /t 4 /nobreak >nul

echo.
echo ============================================================
echo                    启动完成!
echo ============================================================
echo.
echo   网站首页:  http://localhost:3001/
echo   地图页:    http://localhost:3001/ditu.html
echo   后台管理:  http://localhost:3001/admin.html
echo   默认管理员: admin / admin123
echo.
echo   数据库: backend\data\heritage.db （本地 SQLite，自动备份即复制该文件）
echo ============================================================
start http://localhost:3001/
pause

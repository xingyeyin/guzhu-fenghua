@echo off
chcp 65001 >nul
title 古筑风华 - 后端服务（SQLite 本地数据库）
cd /d "%~dp0"

echo ============================================================
echo            古筑风华 后端服务启动
echo ============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 22.5 或更高版本
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

if not exist "node_modules" (
    echo [1/3] 正在安装依赖...
    call npm install --silent
    if errorlevel 1 (
        echo [错误] 依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo [1/3] 依赖已就绪
)

if not exist "data\heritage.db" (
    echo [2/3] 首次运行，正在初始化数据库并导入数据...
    call node scripts\seedDatabase.js
    if errorlevel 1 (
        echo [错误] 数据库初始化失败
        pause
        exit /b 1
    )
) else (
    echo [2/3] 数据库已存在
)

echo [3/3] 启动服务...
echo.
echo   网站首页:  http://localhost:3001/
echo   后台管理:  http://localhost:3001/admin.html
echo   默认管理员: admin / admin123
echo.
echo 按 Ctrl+C 停止服务
echo ============================================================
node src\server.js
pause

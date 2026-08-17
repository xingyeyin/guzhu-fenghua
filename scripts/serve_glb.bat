@echo off
chcp 65001 >nul
echo ================================================================
echo   GLB模型 → 二维码 → 手机扫码看3D模型
echo ================================================================
echo.
echo 使用方法:
echo   serve_glb.bat "你的模型文件.glb"
echo   serve_glb.bat "你的模型文件.glb" --name "模型名称"
echo.
echo 示例:
echo   serve_glb.bat "C:\Users\Lenovo\Desktop\my_building.glb"
echo   serve_glb.bat "my_model.glb" --name "岳阳楼3D模型"
echo.
echo ================================================================
echo.

if "%~1"=="" (
    echo 请拖拽一个 .glb 文件到此脚本上，或：
    set /p glb_path="请输入GLB文件路径: "
) else (
    set "glb_path=%~1"
)

python "%~dp0serve_glb.py" "%glb_path%" %2 %3 %4

pause
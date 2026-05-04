@echo off
chcp 65001 > nul
echo ==========================================
echo     单词学习系统 - Docker 部署
echo ==========================================

:: 检查 .env 文件是否存在
if not exist "%~dp0.env" (
    echo 警告: .env 文件不存在！
    echo 请复制 .env.example 为 .env 并填写你的阿里云 API Key
    echo.
    set /p AI_KEY=或者直接在此输入阿里云 API Key（直接回车跳过）:
    if not "%AI_KEY%"=="" (
        set AI_KEY=%AI_KEY%
    )
) else (
    echo 已找到 .env 配置文件，将自动读取 API Key
)

echo.
echo 正在启动服务（仅暴露 Nginx 80 端口；表结构由 docs/init.sql 首次初始化）...
docker compose up -d --build

echo.
echo 等待服务启动完成...
timeout /t 15 /nobreak > nul

echo.
echo ==========================================
echo     服务状态
echo ==========================================
docker compose ps

echo.
echo ==========================================
echo     访问地址
echo ==========================================
echo 统一入口（前端 + /api 反代）: http://localhost
echo 健康检查: http://localhost/health
echo.
echo 若修改过表结构，需清空数据卷后重建: docker compose down -v
echo.
echo ==========================================
echo     常用命令
echo ==========================================
echo 查看日志: docker compose logs -f
echo 停止服务: docker compose down
echo 重启服务: docker compose restart
echo ==========================================

pause

#!/bin/bash

# 单词学习系统 - Docker Compose 启动脚本

echo "=========================================="
echo "    单词学习系统 - Docker 部署"
echo "=========================================="

# 检查 Docker 是否安装
if ! command -v docker &> /dev/null; then
    echo "错误: Docker 未安装"
    exit 1
fi

# 检查 Docker Compose 是否安装
if ! docker compose version &> /dev/null; then
    echo "错误: 需要 Docker Compose V2（docker compose）"
    exit 1
fi

# 设置阿里云 API Key (用于通义千问和 DeepSeek)
read -p "请输入阿里云 API Key（DeepSeek 通过阿里云百炼调用）（直接回车跳过）: " AI_KEY
if [ -n "$AI_KEY" ]; then
    export AI_KEY="$AI_KEY"
    echo "已设置阿里云 API Key"
else
    echo "警告: 未设置阿里云 API Key，AI 功能将无法使用"
fi

# 启动服务
echo ""
echo "正在启动服务..."
docker compose up -d --build

# 等待服务启动
echo ""
echo "等待服务启动完成..."
sleep 15

# 显示服务状态
echo ""
echo "=========================================="
echo "    服务状态"
echo "=========================================="
docker compose ps

echo ""
echo "=========================================="
echo "    访问地址"
echo "=========================================="
echo "统一入口（前端 + /api 反代）: http://localhost"
echo "健康检查: http://localhost/health"
echo ""
echo "表结构由 docs/init.sql 在 MySQL 首次初始化时创建；勿使用 AutoMigrate。"
echo "若需重建库表: docker compose down -v 后重新 up"
echo ""
echo "=========================================="
echo "    常用命令"
echo "=========================================="
echo "查看日志: docker compose logs -f"
echo "停止服务: docker compose down"
echo "重启服务: docker compose restart"
echo "=========================================="

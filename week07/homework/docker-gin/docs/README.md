# 单词学习系统 - 项目文档

## 目录结构

```
docs/
├── README.md        # 文档入口（本文件）
├── api.md           # API 接口文档
├── db.md            # 数据库设计文档
├── init.sql         # 数据库初始化建表脚本
└── 部署文档.md       # 部署指南
```

## 快速导航

### API 文档
- [API 接口文档](api.md) - 所有 RESTful API 接口说明

### 数据库设计
- [数据库设计文档](db.md) - 表结构、索引、加密说明

### 部署指南
- [部署文档](部署文档.md) - Docker 部署、手动部署、故障排查

## 项目简介

这是一个基于 **Go + Gin + Vue3** 的单词学习系统，支持：

- 用户注册/登录（JWT 认证）
- 单词本 CRUD（敏感数据加密存储）
- AI 单词讲解（DeepSeek 大模型）
- Docker 一键部署

## 技术栈

| 层级 | 技术 |
|------|------|
| 后端框架 | Go + Gin |
| 数据库 | MySQL + Redis |
| ORM | GORM |
| 前端框架 | Vue3 + Vite + Element Plus |
| AI 接口 | DeepSeek API |
| 部署 | Docker + Nginx |

## 快速开始

### Docker 部署（推荐）

```bash
# Windows
start.bat

# Linux
./start.sh
```

访问 http://localhost（Docker 仅暴露 Nginx 80）

### 本地开发

**后端：**
```bash
cd backend
go mod tidy
go run main.go
```

**前端：**
```bash
cd frontend
npm install
npm run dev
```

## 相关文档

- [API 文档](api.md)
- [数据库设计](db.md)
- [部署指南](部署文档.md)

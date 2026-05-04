# 单词学习系统 (Word Learning System)

一个基于 Docker 的单词学习 Web 应用，支持 AI 智能讲解功能。

## 一键运行（推荐）

```bash
# 1. 复制环境变量配置
cp .env.example .env

# 2. 启动所有服务（MySQL、Redis、后端、前端、Nginx）
docker-compose up -d

# 3. 访问应用
# 前端页面: http://localhost:8081
```

> ⚠️ **必须使用 Docker 运行**，因为项目依赖 MySQL 和 Redis 等服务。

## 功能特性

- 用户认证（注册、登录）
- 单词本管理（添加、编辑、删除、搜索）
- AI 单词助手（支持通义千问和阿里云 DeepSeek 双模型）
- Docker 容器化部署

## 技术栈

- **后端**: Go (Gin 框架) + GORM
- **前端**: Vue 3 + Element Plus
- **数据库**: MySQL 8.0
- **缓存**: Redis
- **网关**: Nginx

## 快速开始

### 环境要求

- **Docker & Docker Compose (必须)** - 本项目依赖 MySQL、Redis 等服务
- Go 1.18+ (仅本地开发后端需要)

### 1. 配置环境变量

复制 `.env.example` 为 `.env` 并填写配置：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入以下配置：

```env
# MySQL Configuration
MYSQL_ROOT_PASSWORD=your_mysql_root_password
MYSQL_DATABASE=word_learning
MYSQL_USER=your_mysql_user
MYSQL_PASSWORD=your_mysql_password

# Redis Configuration
REDIS_PASSWORD=

# JWT Secret
JWT_SECRET=your_jwt_secret_key_here

# AI API Keys (DeepSeek 也通过阿里云百炼调用，只需配置阿里云 API Key)
AI_KEY=your_aliyun_api_key
```

### 2. 启动服务

```bash
# 启动所有服务
docker-compose up -d

# 查看服务状态
docker-compose ps

# 查看日志
docker-compose logs -f
```

### 3. 访问应用

- 前端页面: http://localhost:8081
- API 接口: http://localhost:8080
- 直接访问前端: http://localhost:80

## 开发模式

### 后端开发

```bash
cd backend

# 下载依赖
go mod tidy

# 运行服务
go run main.go
```

### 前端开发

```bash
cd frontend

# 安装依赖
npm install

# 开发模式
npm run dev

# 构建生产版本
npm run build
```

## API 文档

### 认证接口

| 方法 | 路径 | 描述 |
|------|------|------|
| POST | /api/auth/register | 用户注册 |
| POST | /api/auth/login | 用户登录 |

### 单词接口

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/words | 获取单词列表 |
| POST | /api/words | 添加单词 |
| GET | /api/words/:id | 获取单词详情 |
| PUT | /api/words/:id | 更新单词 |
| DELETE | /api/words/:id | 删除单词 |
| GET | /api/words/search | 搜索单词 |

### 智能查询

| 方法 | 路径 | 描述 |
|------|------|------|
| GET | /api/words/smart-lookup | 释义 + 3 条例句 + 记忆技巧（已保存则读库） |

`ai_provider` 可选值：
- `qwen` - 通义千问
- `deepseek` - 阿里云 DeepSeek

## 目录结构

```
.
├── backend/           # 后端 Go
│   ├── api/           # 接口层（路由 / Handler）
│   ├── service/       # 业务逻辑层
│   ├── model/         # 数据模型与 DB 连接
│   ├── middleware/
│   ├── config/
│   ├── utils/
│   ├── Dockerfile
│   ├── main.go
│   └── .env.example
├── frontend/          # Vite 前端
│   ├── src/
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vite.config.js
├── docs/
│   ├── api.md
│   ├── db.md
│   ├── init.sql
│   └── README.md
├── docker-compose.yml
└── README.md
```

## 环境变量说明

| 变量名 | 描述 | 默认值 |
|--------|------|--------|
| MYSQL_ROOT_PASSWORD | MySQL root 密码 | - |
| MYSQL_DATABASE | 数据库名 | word_learning |
| MYSQL_USER | 数据库用户 | - |
| MYSQL_PASSWORD | 数据库密码 | - |
| REDIS_ADDR | Redis 地址 | redis:6379 |
| REDIS_PASSWORD | Redis 密码 | - |
| JWT_SECRET | JWT 密钥 | - |
| AI_KEY | 阿里云 API Key (通义千问和 DeepSeek 共用) | - |

## 常见问题

### 数据库连接失败

确保 MySQL 服务已启动并等待几秒让数据库初始化完成。

### AI 功能无法使用

检查 `AI_KEY` 是否正确配置（阿里云 API Key 同时用于通义千问和 DeepSeek）。

### 前端构建失败

```bash
cd frontend
rm -rf node_modules
npm install
npm run build
```

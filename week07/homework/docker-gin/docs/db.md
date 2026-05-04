# 数据库设计文档

## 数据库：word_learning

## 表设计

### 1. 用户表 (users)

存储用户基本信息，密码使用 bcrypt 加密。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 用户ID |
| username | VARCHAR(50) | UNIQUE, NOT NULL | 用户名 |
| password | VARCHAR(255) | NOT NULL | 密码（bcrypt加密） |
| email | VARCHAR(100) | UNIQUE | 邮箱 |
| nickname | VARCHAR(50) | | 昵称 |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | ON UPDATE CURRENT_TIMESTAMP | 更新时间 |
| deleted_at | DATETIME | | 软删除时间 |

```sql
CREATE TABLE `users` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(50) NOT NULL,
  `password` VARCHAR(255) NOT NULL,
  `email` VARCHAR(100) DEFAULT NULL,
  `nickname` VARCHAR(50) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_username` (`username`),
  UNIQUE KEY `idx_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

### 2. 单词表 (words)

存储用户单词本，敏感字段（word、translation、example、notes）使用 AES-256-CFB 加密存储。

| 字段 | 类型 | 约束 | 说明 |
|------|------|------|------|
| id | BIGINT UNSIGNED | PRIMARY KEY, AUTO_INCREMENT | 单词ID |
| user_id | BIGINT UNSIGNED | FOREIGN KEY, NOT NULL | 用户ID |
| word_text | VARCHAR(100) | NOT NULL | 单词（AES加密） |
| translation | VARCHAR(500) | | 翻译（AES加密） |
| phonetic | VARCHAR(100) | | 音标 |
| part_of_speech | VARCHAR(20) | | 词性 |
| example | VARCHAR(1000) | | 例句（AES加密） |
| notes | VARCHAR(1000) | | 笔记（AES加密） |
| created_at | DATETIME | DEFAULT CURRENT_TIMESTAMP | 创建时间 |
| updated_at | DATETIME | ON UPDATE CURRENT_TIMESTAMP | 更新时间 |
| deleted_at | DATETIME | | 软删除时间 |

```sql
CREATE TABLE `words` (
  `id` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` BIGINT UNSIGNED NOT NULL,
  `word_text` VARCHAR(100) NOT NULL,
  `translation` VARCHAR(500) DEFAULT NULL,
  `phonetic` VARCHAR(100) DEFAULT NULL,
  `part_of_speech` VARCHAR(20) DEFAULT NULL,
  `example` VARCHAR(1000) DEFAULT NULL,
  `notes` VARCHAR(1000) DEFAULT NULL,
  `created_at` DATETIME DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME DEFAULT NULL ON UPDATE CURRENT_TIMESTAMP,
  `deleted_at` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_user_id` (`user_id`),
  CONSTRAINT `fk_user_id` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
```

## 加密说明

### 加密字段
- `word_text` - 单词原文
- `translation` - 中文翻译
- `example` - 例句
- `notes` - 笔记

### 加密算法
- 算法：AES-256-CFB
- 密钥：从环境变量 `ENCRYPTION_KEY` 获取
- IV：随机生成，每条记录独立

### 软删除
所有表都包含 `deleted_at` 字段：
- `deleted_at = NULL`：数据有效
- `deleted_at != NULL`：已删除（软删除）

查询时自动过滤已删除数据：
```go
db.Where("deleted_at IS NULL")
```

## 索引设计

| 表名 | 索引 | 类型 | 用途 |
|------|------|------|------|
| users | idx_username | UNIQUE | 用户名快速查找 |
| users | idx_email | UNIQUE | 邮箱快速查找 |
| words | idx_user_id | KEY | 用户单词快速查找 |

-- 由 MySQL 官方镜像在首次初始化时执行（挂载到 /docker-entrypoint-initdb.d/）
-- 数据库名须与 docker-compose 中 MYSQL_DATABASE、后端 DB_NAME 一致（默认 word_learning）

CREATE DATABASE IF NOT EXISTS `word_learning` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `word_learning`;

SET NAMES utf8mb4;

-- 用户表（与 GORM 模型 users 一致，含软删除）
CREATE TABLE IF NOT EXISTS `users` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `username` varchar(50) NOT NULL,
  `password` varchar(255) NOT NULL,
  `email` varchar(100) DEFAULT NULL,
  `nickname` varchar(50) DEFAULT NULL,
  `created_at` datetime(3) DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `idx_users_username` (`username`),
  UNIQUE KEY `idx_users_email` (`email`),
  KEY `idx_users_deleted_at` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 单词表（与 GORM 模型 words 一致，含软删除、ai_provider、长例句 JSON）
CREATE TABLE IF NOT EXISTS `words` (
  `id` bigint unsigned NOT NULL AUTO_INCREMENT,
  `user_id` bigint unsigned NOT NULL,
  `word_fp` char(64) DEFAULT NULL COMMENT 'sha256hex(user_id|lower(trim(word)))，NULL 为历史数据',
  `word_text` varchar(100) NOT NULL,
  `translation` varchar(500) DEFAULT NULL,
  `phonetic` varchar(100) DEFAULT NULL,
  `part_of_speech` varchar(20) DEFAULT NULL,
  `example` varchar(4000) DEFAULT NULL,
  `notes` varchar(1000) DEFAULT NULL,
  `ai_provider` varchar(32) DEFAULT NULL,
  `created_at` datetime(3) DEFAULT NULL,
  `updated_at` datetime(3) DEFAULT NULL,
  `deleted_at` datetime(3) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_words_user_wordfp` (`user_id`,`word_fp`),
  KEY `idx_words_deleted_at` (`deleted_at`),
  CONSTRAINT `fk_words_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

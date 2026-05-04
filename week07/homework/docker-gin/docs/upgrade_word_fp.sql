-- 已有数据卷升级：为 words 增加去重列与联合唯一索引（在 MySQL 容器内或客户端执行一次）
USE `word_learning`;

ALTER TABLE `words`
  ADD COLUMN `word_fp` char(64) DEFAULT NULL COMMENT 'sha256hex(user_id|lower(trim(word)))' AFTER `user_id`;

CREATE UNIQUE INDEX `uq_words_user_wordfp` ON `words` (`user_id`, `word_fp`);

-- 说明：旧行 word_fp 为 NULL 时不参与唯一冲突；新插入会写入非 NULL 的 fp，从数据库层禁止同一用户重复同一词。

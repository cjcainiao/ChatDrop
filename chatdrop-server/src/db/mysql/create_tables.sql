-- MySQL 数据库建表脚本

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id             INT UNSIGNED  NOT NULL AUTO_INCREMENT PRIMARY KEY COMMENT '主键',
  username       VARCHAR(50)   NOT NULL COMMENT '用户名',
  password       VARCHAR(255)  NOT NULL COMMENT '密码哈希，不保存明文',
  nickname       VARCHAR(50)   NOT NULL DEFAULT '' COMMENT '昵称',
  email          VARCHAR(254)  NULL COMMENT '邮箱，非空时唯一',
  status         SMALLINT      NOT NULL DEFAULT 1 COMMENT '账号状态：0 禁用，1 正常，2 锁定',
  last_login_at  DATETIME(3)   NULL COMMENT '最后登录时间',
  created_at     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) COMMENT '创建时间',
  updated_at     DATETIME(3)   NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3) COMMENT '更新时间',

  UNIQUE KEY uq_users_email       (email)      COMMENT '邮箱唯一',
  KEY        idx_users_status      (status)     COMMENT '按账号状态查询',
  KEY        idx_users_created_at  (created_at) COMMENT '按创建时间排序'
) ENGINE = InnoDB
  DEFAULT CHARSET = utf8mb4
  COLLATE = utf8mb4_unicode_ci
  COMMENT = '用户表';

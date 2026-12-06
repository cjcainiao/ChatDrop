-- SQLite 数据库建表脚本

-- 用户表
CREATE TABLE IF NOT EXISTS users (
  id             INTEGER  PRIMARY KEY AUTOINCREMENT, -- 主键
  username       TEXT     NOT NULL COLLATE NOCASE, -- 用户名
  password       TEXT     NOT NULL, -- 密码哈希，不保存明文
  nickname       TEXT     NOT NULL DEFAULT '', -- 昵称
  email          TEXT     COLLATE NOCASE, -- 邮箱，非空时唯一
  status         INTEGER  NOT NULL DEFAULT 1, -- 账号状态：0 禁用，1 正常，2 锁定
  last_login_at  TEXT, -- 最后登录时间
  created_at     TEXT     NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')), -- 创建时间
  updated_at     TEXT     NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')) -- 更新时间
);

-- 非空邮箱唯一
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email
  ON users (email)
  WHERE email IS NOT NULL;

-- 按账号状态查询
CREATE INDEX IF NOT EXISTS idx_users_status
  ON users (status);

-- 按创建时间排序
CREATE INDEX IF NOT EXISTS idx_users_created_at
  ON users (created_at);

-- 修改用户时自动刷新更新时间
CREATE TRIGGER IF NOT EXISTS trg_users_updated_at
AFTER UPDATE OF username, password, nickname, email, status, last_login_at ON users
FOR EACH ROW
WHEN NEW.updated_at = OLD.updated_at
BEGIN
  UPDATE users
  SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
  WHERE id = NEW.id;
END;

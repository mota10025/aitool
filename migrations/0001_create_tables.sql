-- GPTs Directory Database Schema
-- Cloudflare D1 (SQLite)
-- Created: 2025-11-15

-- ========================================
-- 1. users（一般ユーザー）
-- ========================================
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  google_id TEXT,
  plan_type TEXT DEFAULT 'free', -- 'free' | 'premium'
  credits_remaining INTEGER DEFAULT 0,
  is_deleted INTEGER DEFAULT 0, -- 論理削除フラグ (0: 有効, 1: 削除済み)
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 有効なユーザーのみユニーク制約
CREATE UNIQUE INDEX idx_users_email_active ON users(email) WHERE is_deleted = 0;
CREATE UNIQUE INDEX idx_users_google_id_active ON users(google_id) WHERE is_deleted = 0 AND google_id IS NOT NULL;
CREATE INDEX idx_users_plan_type ON users(plan_type);
CREATE INDEX idx_users_is_deleted ON users(is_deleted);

-- ========================================
-- 2. sessions（ユーザーセッション）
-- ========================================
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);

-- ========================================
-- 3. pin_codes（メール認証 - PIN Code）
-- ========================================
CREATE TABLE pin_codes (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  pin_code TEXT NOT NULL, -- 8桁のPINコード
  expires_at INTEGER NOT NULL, -- 有効期限（10分）
  is_used INTEGER DEFAULT 0, -- 使用済みフラグ
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_pin_codes_email ON pin_codes(email);
CREATE INDEX idx_pin_codes_expires_at ON pin_codes(expires_at);

-- ========================================
-- 4. admins（管理者）
-- ========================================
CREATE TABLE admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT,
  google_id TEXT,
  avatar_url TEXT,
  invited_by TEXT,
  invited_at INTEGER,
  is_deleted INTEGER DEFAULT 0, -- 論理削除フラグ
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (invited_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX idx_admins_email_active ON admins(email) WHERE is_deleted = 0;
CREATE UNIQUE INDEX idx_admins_google_id_active ON admins(google_id) WHERE is_deleted = 0 AND google_id IS NOT NULL;
CREATE INDEX idx_admins_is_deleted ON admins(is_deleted);

-- ========================================
-- 5. admin_invitations（管理者招待）
-- ========================================
CREATE TABLE admin_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL, -- 招待トークン（UUID）
  invited_by TEXT NOT NULL,
  expires_at INTEGER NOT NULL, -- 有効期限（7日間）
  is_used INTEGER DEFAULT 0,
  used_at INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (invited_by) REFERENCES admins(id) ON DELETE CASCADE
);

CREATE INDEX idx_admin_invitations_token ON admin_invitations(token);
CREATE INDEX idx_admin_invitations_email ON admin_invitations(email);
CREATE INDEX idx_admin_invitations_expires_at ON admin_invitations(expires_at);

-- ========================================
-- 6. categories（カテゴリ）
-- ========================================
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  display_order INTEGER DEFAULT 0,
  is_deleted INTEGER DEFAULT 0,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX idx_categories_display_order ON categories(display_order);
CREATE INDEX idx_categories_is_deleted ON categories(is_deleted);

-- ========================================
-- 7. gpts（GPTs情報）
-- ========================================
CREATE TABLE gpts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  usage_example TEXT NOT NULL, -- 使い方サンプル（Markdown、2000文字以内）
  url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL,
  is_premium INTEGER DEFAULT 0, -- 0: 無料, 1: 有料
  credit_cost INTEGER,
  favorite_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  is_deleted INTEGER DEFAULT 0,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX idx_gpts_favorite_count ON gpts(favorite_count DESC);
CREATE INDEX idx_gpts_click_count ON gpts(click_count DESC);
CREATE INDEX idx_gpts_created_at ON gpts(created_at DESC);
CREATE INDEX idx_gpts_title ON gpts(title COLLATE NOCASE);
CREATE INDEX idx_gpts_is_premium ON gpts(is_premium);
CREATE INDEX idx_gpts_is_deleted ON gpts(is_deleted);

-- ========================================
-- 8. gpt_categories（GPTsとカテゴリの中間テーブル）
-- ========================================
CREATE TABLE gpt_categories (
  gpt_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (gpt_id, category_id),
  FOREIGN KEY (gpt_id) REFERENCES gpts(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
);

CREATE INDEX idx_gpt_categories_gpt_id ON gpt_categories(gpt_id);
CREATE INDEX idx_gpt_categories_category_id ON gpt_categories(category_id);

-- ========================================
-- 9. favorites（お気に入り）
-- ========================================
CREATE TABLE favorites (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  gpt_id TEXT NOT NULL,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (gpt_id) REFERENCES gpts(id) ON DELETE CASCADE,
  UNIQUE(user_id, gpt_id)
);

CREATE INDEX idx_favorites_user_id ON favorites(user_id);
CREATE INDEX idx_favorites_gpt_id ON favorites(gpt_id);

-- ========================================
-- 10. clicks（クリック記録）
-- ========================================
CREATE TABLE clicks (
  id TEXT PRIMARY KEY,
  gpt_id TEXT NOT NULL,
  user_id TEXT, -- NULL許可（未ログインユーザー）
  clicked_at INTEGER NOT NULL,
  FOREIGN KEY (gpt_id) REFERENCES gpts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_clicks_gpt_id ON clicks(gpt_id);
CREATE INDEX idx_clicks_clicked_at ON clicks(clicked_at DESC);
CREATE INDEX idx_clicks_user_id ON clicks(user_id);

-- ========================================
-- 11. reviews（レビュー）※将来実装
-- ========================================
CREATE TABLE reviews (
  id TEXT PRIMARY KEY,
  gpt_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  rating INTEGER NOT NULL, -- 1-5
  comment TEXT,
  is_deleted INTEGER DEFAULT 0,
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL,
  FOREIGN KEY (gpt_id) REFERENCES gpts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  UNIQUE(gpt_id, user_id)
);

CREATE INDEX idx_reviews_gpt_id ON reviews(gpt_id);
CREATE INDEX idx_reviews_user_id ON reviews(user_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);
CREATE INDEX idx_reviews_is_deleted ON reviews(is_deleted);

-- ========================================
-- 12. banned_ips（BANリスト）
-- ========================================
CREATE TABLE banned_ips (
  id TEXT PRIMARY KEY,
  ip_address TEXT UNIQUE NOT NULL,
  reason TEXT,
  banned_by TEXT, -- 管理者ID
  banned_at INTEGER NOT NULL,
  expires_at INTEGER, -- NULL = 永久BAN
  FOREIGN KEY (banned_by) REFERENCES admins(id) ON DELETE SET NULL
);

CREATE INDEX idx_banned_ips_ip_address ON banned_ips(ip_address);
CREATE INDEX idx_banned_ips_expires_at ON banned_ips(expires_at);

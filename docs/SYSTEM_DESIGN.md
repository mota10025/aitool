# システム設計書（詳細版）

GPTsディレクトリのシステム設計に関する詳細な技術仕様書です。データベース設計、API設計、画面設計、セキュリティ対策をまとめています。

## 📌 技術スタック変更（2025年11月）

**従来：** Next.js 16 (App Router) + Cloudflare Pages
**変更後：** Vite + Hono + React + Cloudflare Workers

### 変更理由
- Next.js + Cloudflare の互換性問題（Worker size 3MB制限、DB接続プール不可）
- Vite + Hono は Cloudflare 公式推奨スタック（GA版、完全最適化）

### 新しいアーキテクチャ
```
Frontend: React 19 + React Router + Vite
Backend: Hono (軽量Web フレームワーク)
Database: Cloudflare D1 (SQLite)
Storage: Cloudflare R2 (画像)
Platform: Cloudflare Workers
```

### プロジェクト構造
```
gpts-directory-v2/
├── app/                    # Honoバックエンド
│   ├── index.ts           # メインエントリーポイント
│   ├── routes/            # APIルート定義
│   │   ├── gpts.ts       # GPTs API
│   │   ├── categories.ts # カテゴリAPI
│   │   ├── auth.ts       # 認証API
│   │   └── admin/        # 管理API
│   └── types/             # 型定義
├── client/                 # Reactフロントエンド
│   ├── routes/            # ページコンポーネント
│   ├── components/        # 共通コンポーネント
│   └── lib/              # ユーティリティ
├── migrations/            # D1マイグレーション
├── wrangler.toml         # Cloudflare設定
└── package.json
```

---

## データベース設計（Cloudflare D1）

### ER図概要
```
users (一般ユーザー) ←→ sessions
  ↓
favorites ←→ gpts ←→ gpt_categories ←→ categories
  ↓           ↓
clicks      clicks

admins (管理者) ←→ admin_sessions
  ↓
admin_invitations

email_verifications (PIN Code認証)
```

### テーブル定義

#### 1. users（一般ユーザー）
```sql
CREATE TABLE users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL, -- UNIQUE削除（論理削除対応）
  name TEXT,
  avatar_url TEXT,
  google_id TEXT, -- UNIQUE削除（論理削除対応）
  plan_type TEXT DEFAULT 'free', -- 'free' | 'premium'
  credits_remaining INTEGER DEFAULT 0, -- 有料プラン用
  is_deleted INTEGER DEFAULT 0, -- 論理削除フラグ (0: 有効, 1: 削除済み)
  deleted_at INTEGER, -- 削除日時
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

-- 有効なユーザーのみユニーク制約
CREATE UNIQUE INDEX idx_users_email_active ON users(email) WHERE is_deleted = 0;
CREATE UNIQUE INDEX idx_users_google_id_active ON users(google_id) WHERE is_deleted = 0 AND google_id IS NOT NULL;
CREATE INDEX idx_users_plan_type ON users(plan_type);
CREATE INDEX idx_users_is_deleted ON users(is_deleted);
```

#### 2. sessions（ユーザーセッション）
```sql
CREATE TABLE sessions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_sessions_user_id ON sessions(user_id);
CREATE INDEX idx_sessions_expires_at ON sessions(expires_at);
```

#### 3. email_verifications（メール認証 - PIN Code）
```sql
CREATE TABLE email_verifications (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  pin_code TEXT NOT NULL, -- 8桁のPINコード
  expires_at INTEGER NOT NULL, -- 有効期限（10分）
  is_used INTEGER DEFAULT 0, -- 使用済みフラグ
  created_at INTEGER NOT NULL
);

CREATE INDEX idx_email_verifications_email ON email_verifications(email);
CREATE INDEX idx_email_verifications_expires_at ON email_verifications(expires_at);
```

#### 4. admins（管理者）
```sql
CREATE TABLE admins (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL, -- UNIQUE削除（論理削除対応）
  name TEXT,
  google_id TEXT, -- UNIQUE削除（論理削除対応）
  avatar_url TEXT,
  invited_by TEXT, -- 招待した管理者のID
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
```

**初期管理者：**
- Email: motaka2308@gmail.com
- Google OAuth認証

#### 5. admin_sessions（管理者セッション）
```sql
CREATE TABLE admin_sessions (
  id TEXT PRIMARY KEY,
  admin_id TEXT NOT NULL,
  expires_at INTEGER NOT NULL,
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);

CREATE INDEX idx_admin_sessions_admin_id ON admin_sessions(admin_id);
CREATE INDEX idx_admin_sessions_expires_at ON admin_sessions(expires_at);
```

#### 6. admin_invitations（管理者招待）
```sql
CREATE TABLE admin_invitations (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL, -- 招待トークン（UUID）
  invited_by TEXT NOT NULL, -- 招待した管理者のID
  expires_at INTEGER NOT NULL, -- 有効期限（7日間）
  is_used INTEGER DEFAULT 0, -- 使用済みフラグ
  used_at INTEGER,
  created_at INTEGER NOT NULL,
  FOREIGN KEY (invited_by) REFERENCES admins(id) ON DELETE CASCADE
);

CREATE INDEX idx_admin_invitations_token ON admin_invitations(token);
CREATE INDEX idx_admin_invitations_email ON admin_invitations(email);
CREATE INDEX idx_admin_invitations_expires_at ON admin_invitations(expires_at);
```

#### 7. categories（カテゴリ）
```sql
CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  display_order INTEGER DEFAULT 0, -- 表示順
  is_deleted INTEGER DEFAULT 0, -- 論理削除
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX idx_categories_display_order ON categories(display_order);
CREATE INDEX idx_categories_is_deleted ON categories(is_deleted);
```

**初期カテゴリ：**
```sql
INSERT INTO categories (id, name, display_order, is_deleted, created_at, updated_at) VALUES
  ('cat_001', 'SNS動画台本', 1, 0, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_002', 'リライト', 2, 0, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_003', 'note', 3, 0, strftime('%s', 'now'), strftime('%s', 'now'));
```

#### 8. gpts（GPTs情報）
```sql
CREATE TABLE gpts (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  usage_example TEXT NOT NULL, -- 使い方サンプル（Markdown、2000文字以内）
  url TEXT NOT NULL,
  thumbnail_url TEXT NOT NULL, -- デフォルト画像あり
  is_premium INTEGER DEFAULT 0, -- プレミアムGPTsか (0: 無料, 1: 有料)
  credit_cost INTEGER, -- クレジット消費量（任意）
  favorite_count INTEGER DEFAULT 0,
  click_count INTEGER DEFAULT 0,
  is_deleted INTEGER DEFAULT 0, -- 論理削除
  deleted_at INTEGER,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);

CREATE INDEX idx_gpts_favorite_count ON gpts(favorite_count DESC);
CREATE INDEX idx_gpts_click_count ON gpts(click_count DESC);
CREATE INDEX idx_gpts_created_at ON gpts(created_at DESC);
CREATE INDEX idx_gpts_title ON gpts(title COLLATE NOCASE); -- タイトル名順ソート用
CREATE INDEX idx_gpts_is_premium ON gpts(is_premium);
CREATE INDEX idx_gpts_is_deleted ON gpts(is_deleted);
```

#### 9. gpt_categories（GPTsとカテゴリの中間テーブル）
```sql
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
```

#### 10. favorites（お気に入り）
```sql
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
```

#### 11. clicks（クリック記録）
```sql
CREATE TABLE clicks (
  id TEXT PRIMARY KEY,
  gpt_id TEXT NOT NULL,
  user_id TEXT, -- NULL許可（未ログインユーザーは記録しない）
  clicked_at INTEGER NOT NULL,
  FOREIGN KEY (gpt_id) REFERENCES gpts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_clicks_gpt_id ON clicks(gpt_id);
CREATE INDEX idx_clicks_clicked_at ON clicks(clicked_at DESC);
CREATE INDEX idx_clicks_user_id ON clicks(user_id);
```

### 論理削除の実装ポリシー

**ユーザー削除時：**
- `users.is_deleted = 1`, `deleted_at = 現在時刻`
- `favorites` は物理削除（CASCADE）
- `clicks` は保持（GPTsのクリック数に影響を与えないため）
- 同じメールアドレスで再登録可能（新規レコード作成）

**管理者削除時：**
- `admins.is_deleted = 1`, `deleted_at = 現在時刻`
- 同じGoogleアカウントで再登録可能（新規レコード作成）

**カテゴリ削除時：**
- `categories.is_deleted = 1`, `deleted_at = 現在時刻`
- `gpt_categories` は物理削除せず、フィルタリング時にis_deleted=0のみ表示

**GPTs削除時：**
- `gpts.is_deleted = 1`, `deleted_at = 現在時刻`
- `favorites`, `clicks`, `gpt_categories` は物理削除せず保持

## API設計（Cloudflare Workers）

### エンドポイント一覧

#### 1. ユーザー認証系

```typescript
// ========== Google OAuth ==========
// Google OAuth開始（ユーザー）
GET /api/auth/google
→ Googleログイン画面へリダイレクト

// Google OAuthコールバック（ユーザー）
GET /api/auth/google/callback?code=xxx
→ ユーザーセッション作成してトップページへリダイレクト

// ========== メール認証（PIN Code） ==========
// PIN Code送信
POST /api/auth/email/send-pin
Body: { email: string }
→ { success: true, message: "PINコードをメールに送信しました" }

// PIN Code検証 & ログイン/新規登録
POST /api/auth/email/verify-pin
Body: { email: string, pin_code: string }
→ { success: true, user: { id, email, name }, session_id: string }

// ========== 共通 ==========
// ログアウト
POST /api/auth/logout
→ { success: true }

// 現在のユーザー情報取得
GET /api/auth/me
→ { user: { id, email, name, avatar_url, plan_type, credits_remaining } | null }
```

#### 2. 管理者認証系

```typescript
// Google OAuth開始（管理者）
GET /api/admin/auth/google
→ Googleログイン画面へリダイレクト

// Google OAuthコールバック（管理者）
GET /api/admin/auth/google/callback?code=xxx
→ adminsテーブルで権限チェック → 管理画面へリダイレクト

// 管理者ログアウト
POST /api/admin/auth/logout
→ { success: true }

// 現在の管理者情報取得
GET /api/admin/auth/me
→ { admin: { id, email, name, avatar_url } | null }
```

#### 3. GPTs系（公開API）

```typescript
// GPTs一覧取得
GET /api/gpts?page=1&limit=20&sort=favorite&category=cat_001,cat_002&q=検索キーワード
Query Parameters:
  - page: ページ番号（デフォルト: 1）
  - limit: 表示件数（20/50/100、デフォルト: 20）
  - sort: ソート順（favorite/click/new/title、デフォルト: favorite）
  - category: カテゴリID（カンマ区切りで複数指定可能）
  - q: 検索キーワード（タイトル・説明文を部分一致検索）
→ {
    gpts: [{ id, title, description, thumbnail_url, categories: [...], favorite_count, click_count, is_premium }],
    total: 100,
    page: 1,
    limit: 20
  }

// GPTs詳細取得
GET /api/gpts/:id
→ {
    gpt: {
      id, title, description, usage_example, url, thumbnail_url,
      categories: [{ id, name }], favorite_count, click_count,
      is_premium, credit_cost
    },
    is_favorited: true, // ログイン中のユーザーがお気に入り登録しているか
    can_access: true // 無料プランでアクセス可能か（プレミアムGPTsの場合false）
  }

// GPTsクリック記録 ✅ 実装済み
POST /api/gpts/:id/click
→ { success: true, gptId: string, clickCount: number }
実装: app/api/gpts/[id]/click/route.ts
備考: MOCK_GPTSのclick_countを増加
```

#### 4. お気に入り系（ログイン必須）

```typescript
// お気に入り追加 ✅ 実装済み
POST /api/favorites
Body: { gpt_id: string }
→ { success: true, new_favorite_count: 124 }
実装: app/api/favorites/route.ts (POST)
備考: MOCK_GPTSのfavorite_countを増加

// お気に入り削除 ✅ 実装済み
DELETE /api/favorites
Body: { gpt_id: string }
→ { success: true, new_favorite_count: 123 }
実装: app/api/favorites/route.ts (DELETE)
備考: MOCK_GPTSのfavorite_countを減少

// 自分のお気に入り一覧 ✅ 実装済み
GET /api/favorites/gpts?page=1&limit=20
→ {
    favorites: [{ id, gpt: { id, title, description, thumbnail_url, ... }, created_at }],
    total: 12,
    page: 1,
    limit: 20
  }
実装: app/api/favorites/gpts/route.ts
備考: モックデータで実装
```

#### 5. カテゴリ系（公開API）

```typescript
// カテゴリ一覧取得
GET /api/categories
→ { categories: [{ id, name, display_order }] }
```

#### 6. 管理者API - ユーザー管理 ✅ 実装済み

```typescript
// ユーザー一覧取得 ✅ 実装済み
GET /api/admin/users?include_deleted=true
→ {
    users: [{
      id, name, email, plan_type, credits_remaining,
      is_deleted, deleted_at, created_at
    }],
    total: 1000
  }
実装: app/api/admin/users/route.ts (GET)
備考:
  - include_deleted=true で削除済みユーザーも含める（デフォルト: false）
  - 作成日降順でソート
  - lib/user-storage.ts を使用（開発環境はJSONファイル）

// ユーザー作成 ✅ 実装済み
POST /api/admin/users
Body: { email: string, name?: string, plan_type?: 'free' | 'premium', credits_remaining?: number }
→ {
    id, email, name, plan_type, credits_remaining,
    is_deleted, created_at
  }
実装: app/api/admin/users/route.ts (POST)
備考:
  - name未指定時はメールアドレスの@左側を自動設定
  - メールアドレス形式のバリデーション実施

// ユーザー詳細取得 ✅ 実装済み
GET /api/admin/users/:id
→ {
    user: {
      id, name, email, plan_type, credits_remaining,
      is_deleted, deleted_at, created_at
    }
  }
実装: app/api/admin/users/[id]/route.ts (GET)
備考: 削除済みユーザーも取得可能（管理画面で表示する必要があるため）

// ユーザー情報編集 ✅ 実装済み
PUT /api/admin/users/:id
Body: { name: string, email: string, plan_type?: 'free' | 'premium', credits_remaining?: number }
→ { user: { ... } }
実装: app/api/admin/users/[id]/route.ts (PUT)
備考:
  - name, email は必須
  - メールアドレス形式のバリデーション実施
  - credits_remaining は 0 以上の数値のみ許可

// ユーザー削除（論理削除） ✅ 実装済み
DELETE /api/admin/users/:id
→ { message: 'User deleted successfully' }
実装: app/api/admin/users/[id]/route.ts (DELETE)
備考:
  - 論理削除（is_deleted = 1）
  - deleted_at に削除日時（ISO 8601形式）を記録
  - ログイン不可になるがデータは保持
```

#### 7. 管理者API - 管理者管理

```typescript
// 管理者一覧取得
GET /api/admin/admins
→ { admins: [{ id, name, email, invited_by, invited_at, created_at }] }
備考: 未実装（管理画面はモックデータを使用）

// 管理者招待 ✅ 実装済み（開発環境）
POST /api/admin/invitations
Body: { email: string, role: 'admin' | 'super_admin' }
→ {
    success: true,
    invitation: {
      id, email, token, role, invited_by, expires_at, is_used, created_at
    },
    message: string
  }
実装: app/api/admin/invitations/route.ts
備考:
  - 開発環境: コンソールに招待URL出力、モックデータに追加
  - 本番環境: データベースに保存、MailChannelsでメール送信（未実装）
  - トークン有効期限: 7日間
  - crypto.randomBytes(32)でトークン生成

// 管理者削除（論理削除）
DELETE /api/admin/admins/:id
→ { success: true }
備考: 未実装（管理画面のUIのみ実装済み）

// 管理者復活
POST /api/admin/admins/:id/restore
→ { success: true }
備考: 未実装（管理画面のUIのみ実装済み）

// 招待トークン検証
GET /api/admin/invitations/:token
→ { valid: true, email: "invitee@example.com", role: "admin" }
備考: 未実装（招待受諾ページで必要）

// 招待受諾
POST /api/admin/accept-invitation
Body: { token: string, name: string, password: string }
→ { success: true, admin: { id, email, name, role } }
備考: 未実装（招待受諾ページで必要）

// 招待キャンセル
DELETE /api/admin/invitations/:id
→ { success: true }
備考: 未実装（管理画面のUIのみ実装済み）
```

#### 8. 管理者API - GPTs管理

```typescript
// GPTs一覧取得（管理画面用・削除済み含む）
GET /api/admin/gpts?page=1&limit=50&include_deleted=false
→ {
    gpts: [{ id, title, favorite_count, click_count, is_deleted, created_at }],
    total: 100,
    page: 1,
    limit: 50
  }
備考: 現在はapp/api/gptsを使用（管理者専用エンドポイントは未実装）

// GPTs詳細取得（管理画面用）
GET /api/admin/gpts/:id
→ {
    gpt: {
      id, title, description, usage_example, url, thumbnail_url,
      categories: [{ id, name }], is_premium, credit_cost,
      favorite_count, click_count, is_deleted, created_at, updated_at
    }
  }
備考: 現在はapp/api/gpts/[id]を使用

// GPTs追加 ✅ 実装済み
POST /api/admin/gpts
Body: {
  title: string,
  description: string,
  usage_example: string,
  url: string,
  thumbnail_url: string, // 現在は文字列、R2連携時はFile対応予定
  category_names: string, // カンマ区切り
  is_premium: number,
  credit_cost?: number
}
→ { success: true, gpt: { id, ... } }
実装: app/api/admin/gpts/route.ts (POST)
備考: MOCK_GPTSに追加、開発環境ではモジュールリロードで消える可能性あり

// GPTs編集 ✅ 実装済み
PUT /api/admin/gpts/:id
Body: 上記と同じ
→ { success: true, gpt: { id, ... } }
実装: app/api/admin/gpts/[id]/route.ts (PUT)
備考: 静的importによりカテゴリ保存問題を修正

// GPTs削除（論理削除）✅ 実装済み
DELETE /api/admin/gpts/:id
→ { success: true, message: 'GPT deleted', gptId: string }
実装: app/api/admin/gpts/[id]/route.ts (DELETE)
備考: is_deleted=1に設定

// GPTsから削除されたカテゴリを除去 ✅ 実装済み
POST /api/admin/gpts/cleanup-categories
Body: { validCategoryNames: string[] }
→ {
    success: true,
    cleanedCount: number,
    message: string
  }
実装: app/api/admin/gpts/cleanup-categories/route.ts
備考:
  - GPTsのcategory_namesフィールドから削除済みカテゴリを自動除去
  - 有効なカテゴリ名のリストを受け取り、それ以外を削除
  - 変更されたGPTsの数を返却
```

#### 9. 管理者API - カテゴリ管理

```typescript
// カテゴリ一覧取得（管理画面用・削除済み含む）✅ 実装済み
GET /api/admin/categories?include_deleted=false
→ { categories: [{ id, name, display_order, is_deleted }] }
実装: app/api/admin/categories/route.ts (GET)
備考: lib/category-storage.ts を使用（開発環境はJSONファイル）

// カテゴリ追加 ✅ 実装済み
POST /api/admin/categories
Body: { name: string }
→ { success: true, category: { id, name, display_order } }
実装: app/api/admin/categories/route.ts (POST)
備考: lib/category-storage.ts を使用

// カテゴリ編集 ✅ 実装済み
PUT /api/admin/categories/:id
Body: { name?: string, display_order?: number }
→ { success: true, category: { id, name, display_order } }
実装: app/api/admin/categories/[id]/route.ts (PUT)
備考: lib/category-storage.ts を使用

// カテゴリ削除（論理削除）✅ 実装済み
DELETE /api/admin/categories/:id
→ { success: true }
実装: app/api/admin/categories/[id]/route.ts (DELETE)
備考:
  - 論理削除（is_deleted = 1）
  - lib/category-storage.ts を使用
  - 削除後、cleanup-categories API を呼び出してGPTsから該当カテゴリを除去

// カテゴリ並び替え ❌ 未実装
PUT /api/admin/categories/reorder
Body: { category_ids: string[] } // 新しい順序のIDリスト
→ { success: true }
```

#### 10. 管理者API - クリック分析

```typescript
// クリック分析データ取得 ✅ 実装済み
GET /api/admin/analytics?sortBy=click_count
Query Parameters:
  - sortBy: ソート基準（click_count | favorite_count、デフォルト: click_count）
→ {
    totalClicks: number,
    totalFavorites: number,
    topGPTs: [
      { id, title, description, category_names, click_count, favorite_count, ... },
      ... // 上位10件
    ]
  }
実装: app/api/admin/analytics/route.ts
備考:
  - 開発環境: MOCK_GPTSから集計
  - 本番環境: データベースから集計（未実装）
  - 総クリック数と総お気に入り数を返却
  - ランキングは上位10件のみ

// 日別分析データ取得（グラフ用）
GET /api/admin/analytics/clicks?start_date=2025-01-01&end_date=2025-01-31&gpt_id=xxx
Query Parameters:
  - start_date: 開始日（任意、デフォルト: 全期間）
  - end_date: 終了日（任意、デフォルト: 全期間）
  - gpt_id: GPTs ID（任意、指定しない場合は全GPTs合計）
→ {
    total_clicks: 10000,
    chart_data: [ // 日別データ（グラフ用）
      { date: "2025-01-01", clicks: 100 },
      ...
    ]
  }
備考: 未実装（将来的な拡張用）
```

#### 11. 画像アップロード（管理者のみ）

```typescript
// 画像アップロード
POST /api/admin/images/upload
Content-Type: multipart/form-data
Body: { image: File }
→ { success: true, url: "https://r2.yourdomain.com/images/xxx.png" }
```

## 画面リスト（完全版）

### フロントエンド画面（一般ユーザー向け）

#### 1. トップページ (`/`)
- **パス**: `/`
- **アクセス制限**: なし
- **主要機能**:
  - GPTs一覧表示（カード形式）
  - 検索バー
  - カテゴリフィルター（チェックボックス）
  - ソート切り替え（お気に入り数/クリック数/新着/タイトル名順）
  - 表示件数切り替え（20/50/100件）
  - ページネーション
  - ヘッダー（ロゴ、検索、ログインボタン）
- **URLパラメータ**: `/?q=キーワード&category=cat_001,cat_002&sort=favorite&page=1&limit=20`

#### 2. GPTs詳細ページ (`/gpts/[id]`)
- **パス**: `/gpts/:id`
- **アクセス制限**: なし
- **主要機能**:
  - GPTs情報表示（タイトル、説明、使い方サンプル、サムネイル、カテゴリ）
  - お気に入り数・クリック数表示
  - お気に入りボタン（未ログイン時はモーダル表示）
  - GPTsを開くボタン（プレミアムの場合、無料プランはアップグレードボタン）
  - 関連GPTs表示
- **モーダル**: ログインモーダル、アップグレードモーダル

#### 3. マイページ (`/mypage`)
- **パス**: `/mypage`
- **アクセス制限**: ログイン必須
- **主要機能**:
  - ユーザー情報表示（アバター、名前、メールアドレス、プランタイプ、クレジット残高）
  - お気に入りGPTs一覧
  - 表示件数切り替え（20/50/100件）
  - ページネーション

#### 4. ログインモーダル
- **トリガー**: 未ログイン時のお気に入りボタン押下、マイページアクセス時
- **機能**:
  - Google OAuth ログインボタン
  - メールアドレス入力 → PINコード送信
  - PINコード入力 → ログイン/新規登録

### 管理画面（管理者向け）

#### 5. 管理画面ログインページ (`/admin/login`)
- **パス**: `/admin/login`
- **アクセス制限**: なし
- **主要機能**:
  - Google OAuth ログインボタンのみ
  - ログイン後、adminsテーブルで権限チェック

#### 6. 管理画面ダッシュボード (`/admin`) ✅ 実装済み
- **パス**: `/admin`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/page.tsx`
- **主要機能**:
  - 統計カード
    - **登録GPTs**: 削除されていないGPTsの数 ✅ 更新
    - **登録ユーザー**: 削除されていないユーザーの数 ✅ 更新
    - **総クリック数**: 削除されていないGPTsのクリック数合計 ✅ 更新
    - **お気に入り数**: 削除されていないGPTsのお気に入り数合計 ✅ 更新
  - クイックアクション（GPTs追加、カテゴリ管理、ユーザー管理、クリック分析）
  - 最近のアクティビティ（モック）
- **データソース**: `lib/user-storage.ts`, `lib/gpt-storage.ts`
- **備考**: すべての統計は削除済みデータを除外して計算

### 管理画面 - ユーザー管理 ✅ 実装済み

#### 7. ユーザー一覧 (`/admin/users`) ✅ 実装済み
- **パス**: `/admin/users`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/users/page.tsx`
- **主要機能**:
  - ユーザー一覧テーブル（アバター、名前、メールアドレス、プランタイプ、クレジット、登録日）
  - 検索機能（メールアドレス・名前で検索）
  - **削除済みユーザーフィルタ** ✅ 新規追加
    - チェックボックスで削除済みユーザーの表示/非表示を切り替え
    - デフォルト: 削除済みも表示
  - **削除済みユーザーのグレーアウト表示** ✅ 新規追加
    - 背景グレー、透明度60%
    - アバター灰色、名前に取り消し線
    - 「(削除済み)」ラベル表示
  - 詳細ページへのリンク
- **API**: `GET /api/admin/users?include_deleted=true`

#### 8. ユーザー詳細 (`/admin/users/[id]`) ✅ 実装済み
- **パス**: `/admin/users/:id`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/users/[id]/page.tsx`
- **主要機能**:
  - ユーザー情報カード
    - アバター（削除済みの場合は灰色）
    - 名前（削除済みの場合は取り消し線）
    - **削除済みバッジ** ✅ 新規追加
    - メールアドレス
    - プランバッジ（削除済みの場合は灰色）
    - 登録日
    - **削除日** ✅ 新規追加（削除済みユーザーのみ表示）
  - ユーザー情報編集フォーム
    - 名前（必須）
    - メールアドレス（必須、形式バリデーション）
    - プランタイプ（free/premium）
    - クレジット残高（premiumのみ表示）
  - メタ情報
    - ユーザーID
    - 作成日時
    - **削除日時** ✅ 新規追加（削除済みの場合）
    - **削除済み説明文** ✅ 新規追加
  - ユーザー削除ボタン（論理削除、確認ダイアログあり）
  - 変更保存ボタン
- **API**:
  - `GET /api/admin/users/:id`
  - `PUT /api/admin/users/:id`
  - `DELETE /api/admin/users/:id`

### 管理画面 - 管理者管理 ✅ UI実装済み

#### 9. 管理者一覧 (`/admin/admins`) ✅ UI実装済み
- **パス**: `/admin/admins`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/admins/page.tsx`
- **主要機能**:
  - **管理者一覧セクション** ✅ 実装済み
    - 管理者カード（アバター、名前、メール、権限バッジ）
    - スーパー管理者: 紫色バッジ、削除ボタン非表示
    - 通常管理者: 青色バッジ、削除ボタン表示
    - **削除確認モーダル** ✅ 実装済み
      - 「本当に削除しますか？」確認ダイアログ
      - 論理削除の説明文表示
      - はい/いいえボタン
    - **削除済み管理者の表示** ✅ 実装済み
      - グレーアウト表示（背景グレー、透明度60%）
      - 削除日表示
      - 復活ボタン表示
  - **招待中セクション** ✅ 実装済み
    - 招待一覧（メール、権限、招待日、有効期限）
    - 招待中バッジ（黄色）
    - キャンセルボタン（トースト通知付き）
  - **管理者を招待モーダル** ✅ 実装済み
    - メールアドレス入力フォーム
    - 権限選択（管理者/スーパー管理者）
    - 招待送信ボタン
    - トースト通知（成功/エラー）
- **コンポーネント**: `components/admin/Toast.tsx` ✅ 実装済み
- **API**:
  - `POST /api/admin/invitations` ✅ 実装済み（開発環境）
  - `DELETE /api/admin/admins/:id` ❌ 未実装（UIのみ）
  - `POST /api/admin/admins/:id/restore` ❌ 未実装（UIのみ）
  - `DELETE /api/admin/invitations/:id` ❌ 未実装（UIのみ）
- **データソース**: モックデータ（MOCK_ADMINS, MOCK_INVITATIONS）
- **備考**:
  - 開発環境では招待URLをターミナルに出力
  - 本番環境の完全実装は TODO.md に記載

#### 10. 管理者招待受諾 (`/admin/accept-invitation`) ✅ UI実装済み
- **パス**: `/admin/accept-invitation?token=xxx`
- **アクセス制限**: なし
- **実装**: `app/admin/accept-invitation/page.tsx`
- **主要機能**:
  - **トークン検証** ✅ 実装済み（開発環境はモック）
  - **招待情報カード** ✅ 実装済み
    - メールアドレス表示
    - 権限表示（管理者/スーパー管理者）
  - **アカウント作成フォーム** ✅ 実装済み
    - 名前入力（必須）
    - パスワード入力（必須、8文字以上）
    - バリデーション機能
  - **トースト通知** ✅ 実装済み
  - **リダイレクト** ✅ 実装済み
    - 成功後2秒でダッシュボードへ遷移
  - **エラーハンドリング** ✅ 実装済み
    - 無効なトークンの場合のエラー表示
- **API**:
  - `GET /api/admin/invitations/:token` ❌ 未実装（モックデータで代替）
  - `POST /api/admin/accept-invitation` ❌ 未実装（モックデータで代替）
- **備考**:
  - Suspenseでローディング状態を管理
  - 開発環境ではコンソールログで確認可能
  - 本番環境の完全実装は TODO.md に記載

### 管理画面 - GPTs管理 ✅ 実装済み

#### 12. GPTsリスト (`/admin/gpts`) ✅ 実装済み
- **パス**: `/admin/gpts`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/gpts/page.tsx`
- **主要機能**:
  - GPTsテーブル（タイトル、お気に入り数、クリック数、作成日）✅ 実装済み
  - 検索機能 ✅ 実装済み
  - 削除済みGPTsの表示切り替え ✅ 実装済み
    - チェックボックスで表示/非表示を切り替え
    - 削除済みGPTsはグレーアウト表示
  - ページネーション（現在は全件表示）
  - 新規追加ボタン ✅ 実装済み
  - 詳細/編集リンク、削除ボタン ✅ 実装済み
- **API**: `GET /api/gpts` (include_deleted パラメータでフィルタ)
- **データソース**: `lib/gpt-storage.ts`

#### 13. GPTs追加 (`/admin/gpts/new`) ✅ 実装済み
- **パス**: `/admin/gpts/new`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/gpts/new/page.tsx`
- **主要機能**:
  - GPTs登録フォーム ✅ 実装済み
    - タイトル（必須）✅
    - URL（必須）✅
    - 説明文（必須）✅
    - 使い方サンプル（必須、Markdown、2000文字以内）✅
    - カテゴリ（複数選択可、必須）✅
    - サムネイル（必須、デフォルト画像あり、ドラッグ&ドロップ対応 - ❌ R2連携は未実装）
    - 無料プラン使用可能か（必須、デフォルト: true）✅
    - クレジット数（任意）✅
  - 画像プレビュー ✅ 実装済み
  - 保存ボタン ✅ 実装済み
- **API**: `POST /api/admin/gpts`
- **備考**: 現在はサムネイルURLを文字列で入力、R2連携は今後実装

#### 14. GPTs詳細・編集 (`/admin/gpts/[id]`) ✅ 実装済み
- **パス**: `/admin/gpts/:id`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/gpts/[id]/page.tsx`
- **主要機能**:
  - GPTs編集フォーム（上記と同じ）✅ 実装済み
  - 削除ボタン（論理削除、確認モーダルあり）✅ 実装済み
- **API**:
  - `GET /api/gpts/:id`
  - `PUT /api/admin/gpts/:id`
  - `DELETE /api/admin/gpts/:id`
- **備考**: カテゴリ保存問題は静的importで修正済み

### 管理画面 - カテゴリ管理 ✅ 実装済み

#### 15. カテゴリ管理 (`/admin/categories`) ✅ 実装済み
- **パス**: `/admin/categories`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/categories/page.tsx`
- **主要機能**:
  - カテゴリ一覧（ドラッグ&ドロップで並び替え可能 - ❌ 未実装）
  - カテゴリ追加フォーム ✅ 実装済み
    - カテゴリ名入力（必須）
    - 追加ボタン
  - 編集ボタン（インライン編集）✅ 実装済み
    - カテゴリ名の編集
    - display_order の変更（手動入力）
  - 削除ボタン（論理削除）✅ 実装済み
    - 確認ダイアログ表示
    - 削除後、cleanup-categories API を自動呼び出し
    - GPTsから該当カテゴリを除去
  - 削除済みカテゴリの表示切り替え ✅ 実装済み
    - チェックボックスで表示/非表示を切り替え
    - 削除済みカテゴリはグレーアウト表示
- **API**:
  - `GET /api/admin/categories?include_deleted=true`
  - `POST /api/admin/categories`
  - `PUT /api/admin/categories/:id`
  - `DELETE /api/admin/categories/:id`
  - `POST /api/admin/gpts/cleanup-categories` (カテゴリ削除後に自動呼び出し)

### 管理画面 - クリック分析 ✅ 実装済み

#### 16. クリック分析 (`/admin/analytics`) ✅ 実装済み
- **パス**: `/admin/analytics`
- **アクセス制限**: 管理者のみ
- **実装**: `app/admin/analytics/page.tsx`
- **主要機能**:
  - **サマリーカード** ✅ 実装済み
    - 総クリック数（削除済みGPTsを除く）
    - 総お気に入り数（削除済みGPTsを除く）
  - **ソート切り替え** ✅ 実装済み
    - クリック数順ボタン
    - お気に入り数順ボタン
  - **ランキングテーブル** ✅ 実装済み
    - 上位10件のGPTs表示
    - 順位、GPT名、説明、カテゴリ、クリック数、お気に入り数
    - 編集リンク（各GPTsの編集ページへ遷移）
  - ホバーエフェクト ✅ 実装済み
- **API**: `GET /api/admin/analytics?sortBy=click_count` ✅ 実装済み
- **データソース**:
  - 開発環境: `MOCK_GPTS` からリアルタイム集計
  - 本番環境: データベースから集計（未実装）
- **備考**:
  - 削除済みGPTs（is_deleted=1）は自動除外
  - 期間指定やグラフ表示は将来的な拡張として TODO.md に記載
  - CSVエクスポートは将来実装

## 画面遷移図

```
[トップページ /]
  ├→ [GPTs詳細 /gpts/:id]
  │   ├→ [ログインモーダル] (未ログイン時)
  │   └→ [アップグレードモーダル] (無料プラン × プレミアムGPTs)
  │
  ├→ [マイページ /mypage] (ログイン必須)
  │   └→ [ログインモーダル] (未ログイン時)
  │
  └→ [ログインモーダル]
      ├→ Google OAuth
      └→ メールアドレス + PIN Code

[管理画面ログイン /admin/login]
  └→ Google OAuth
      └→ [管理画面ダッシュボード /admin]
          ├→ [ユーザー一覧 /admin/users]
          │   └→ [ユーザー詳細 /admin/users/:id]
          │
          ├→ [管理者一覧 /admin/admins] ✅
          │   └→ [招待受諾 /admin/accept-invitation?token=xxx] ✅
          │
          ├→ [GPTsリスト /admin/gpts] ✅
          │   ├→ [GPTs追加 /admin/gpts/new] ✅
          │   └→ [GPTs編集 /admin/gpts/:id] ✅
          │
          ├→ [カテゴリ管理 /admin/categories] ✅
          │
          └→ [クリック分析 /admin/analytics] ✅
```

## セキュリティ

### 実装必須
- [x] HTTPS強制（Cloudflare自動）
- [ ] CSRF対策
- [ ] XSS対策（React自動エスケープ）
- [ ] SQLインジェクション対策（Prepared Statements）
- [ ] Rate Limiting（Cloudflare Workers）
- [ ] Content Security Policy (CSP)
- [ ] 画像アップロードのバリデーション（ファイルタイプ、サイズチェック）
- [ ] 論理削除されたユーザーの再ログイン防止

### 将来実装
- [ ] 2FA（二段階認証）
- [ ] API Key管理

---

## セキュリティ実装詳細

### 1. Rate Limiting（レート制限）

Cloudflare Workers KVを使用したレート制限を実装します。

#### 実装方針
- **KVストレージ**: リクエスト数をカウント（キー: `ratelimit:{ip}:{endpoint}:{window}`)
- **識別方法**: IPアドレス（`request.headers.get('CF-Connecting-IP')`）
- **ウィンドウ**: スライディングウィンドウ方式（1分、1時間、1日）

#### エンドポイント別制限

| エンドポイント | 制限 | ウィンドウ | 用途 |
|--------------|------|----------|------|
| `POST /api/auth/email/send-pin` | 3回 | 10分 | PIN Code送信（スパム防止） |
| `POST /api/auth/email/verify-pin` | 5回 | 10分 | PIN Code検証（総当たり防止） |
| `POST /api/favorites` | 30回 | 1分 | お気に入り追加（連打防止） |
| `POST /api/gpts/:id/click` | 10回 | 1分 | クリック記録（不正カウント防止） |
| `POST /api/admin/gpts` | 10回 | 1時間 | GPTs追加（管理者のみ） |
| `POST /api/admin/images/upload` | 20回 | 1時間 | 画像アップロード（管理者のみ） |
| `GET /api/*` | 100回 | 1分 | 全API（DDoS防止） |

#### エラーレスポンス
```typescript
// 429 Too Many Requests
{
  error: "rate_limit_exceeded",
  message: "リクエスト制限を超えました。しばらくしてから再試行してください。",
  retry_after: 60 // 秒
}
```

**HTTPヘッダー:**
```
HTTP/1.1 429 Too Many Requests
Retry-After: 60
X-RateLimit-Limit: 3
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1704067200
```

#### 実装例
```typescript
// workers/src/middleware/rateLimit.ts
export async function rateLimit(
  request: Request,
  env: Env,
  endpoint: string,
  limit: number,
  windowSeconds: number
): Promise<Response | null> {
  const ip = request.headers.get('CF-Connecting-IP') || 'unknown';
  const now = Math.floor(Date.now() / 1000);
  const window = Math.floor(now / windowSeconds);
  const key = `ratelimit:${ip}:${endpoint}:${window}`;

  const count = await env.KV.get(key);
  const currentCount = count ? parseInt(count) : 0;

  if (currentCount >= limit) {
    return new Response(JSON.stringify({
      error: 'rate_limit_exceeded',
      message: 'リクエスト制限を超えました。しばらくしてから再試行してください。',
      retry_after: windowSeconds - (now % windowSeconds)
    }), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': String(windowSeconds - (now % windowSeconds)),
        'X-RateLimit-Limit': String(limit),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String((window + 1) * windowSeconds)
      }
    });
  }

  await env.KV.put(key, String(currentCount + 1), { expirationTtl: windowSeconds * 2 });
  return null;
}
```

---

### 2. CSRF対策（Cross-Site Request Forgery）

#### 実装方針
- **SameSite Cookie**: `SameSite=Lax`（デフォルト）または`SameSite=Strict`
- **Origin/Referer検証**: POST/PUT/DELETE リクエストで必須
- **カスタムヘッダー**: `X-Requested-With: XMLHttpRequest`（オプション）

#### Cookie設定
```typescript
// セッションCookie設定例
Set-Cookie: session_id=xxx; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000
```

**属性の説明:**
- `HttpOnly`: JavaScriptからアクセス不可（XSS対策）
- `Secure`: HTTPS通信のみ
- `SameSite=Lax`: 同一サイトからのリクエストのみ（CSRF対策）
- `Max-Age=2592000`: 30日間有効

#### Origin/Referer検証
```typescript
// workers/src/middleware/csrf.ts
export function validateCSRF(request: Request, env: Env): Response | null {
  const method = request.method;

  // GET, HEAD, OPTIONS は検証不要
  if (['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    return null;
  }

  const origin = request.headers.get('Origin');
  const referer = request.headers.get('Referer');
  const allowedOrigins = [env.NEXT_PUBLIC_SITE_URL, 'http://localhost:3000'];

  // Origin/Referer のいずれかが一致すればOK
  const isValidOrigin = origin && allowedOrigins.includes(origin);
  const isValidReferer = referer && allowedOrigins.some(allowed => referer.startsWith(allowed));

  if (!isValidOrigin && !isValidReferer) {
    return new Response(JSON.stringify({
      error: 'csrf_validation_failed',
      message: 'Invalid request origin'
    }), {
      status: 403,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  return null;
}
```

---

### 3. 画像アップロードのバリデーション

管理者がGPTsのサムネイルをアップロードする際のバリデーションルールです。

#### バリデーションルール

| 項目 | 制約 |
|------|------|
| **ファイルサイズ** | 最大 10MB |
| **MIME Type** | `image/jpeg`, `image/png`, `image/webp`, `image/gif` |
| **ファイル拡張子** | `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif` |
| **画像サイズ** | 最小 100x100px、最大 4000x4000px |
| **マジックナンバー検証** | MIMEタイプ偽装を防ぐため、ファイルヘッダーをチェック |

#### マジックナンバー（ファイルシグネチャ）
```typescript
const MAGIC_NUMBERS = {
  'image/jpeg': [0xFF, 0xD8, 0xFF],
  'image/png': [0x89, 0x50, 0x4E, 0x47],
  'image/webp': [0x52, 0x49, 0x46, 0x46], // "RIFF"
  'image/gif': [0x47, 0x49, 0x46, 0x38], // "GIF8"
};
```

#### 実装例
```typescript
// workers/src/lib/imageValidation.ts
export async function validateImage(file: File): Promise<{ valid: boolean; error?: string }> {
  // 1. ファイルサイズチェック（10MB = 10 * 1024 * 1024 bytes）
  const MAX_SIZE = 10 * 1024 * 1024;
  if (file.size > MAX_SIZE) {
    return { valid: false, error: 'ファイルサイズが10MBを超えています' };
  }

  // 2. MIME Typeチェック
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return { valid: false, error: '許可されていない画像形式です' };
  }

  // 3. 拡張子チェック
  const allowedExtensions = ['.jpg', '.jpeg', '.png', '.webp', '.gif'];
  const ext = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
  if (!ext || !allowedExtensions.includes(ext)) {
    return { valid: false, error: '許可されていないファイル拡張子です' };
  }

  // 4. マジックナンバー検証
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const magicNumbers = MAGIC_NUMBERS[file.type as keyof typeof MAGIC_NUMBERS];

  if (!magicNumbers.every((byte, i) => bytes[i] === byte)) {
    return { valid: false, error: 'ファイル形式が不正です' };
  }

  // 5. 画像サイズ検証（width/height）
  const img = await createImageBitmap(file);
  if (img.width < 100 || img.height < 100) {
    return { valid: false, error: '画像サイズが小さすぎます（最小100x100px）' };
  }
  if (img.width > 4000 || img.height > 4000) {
    return { valid: false, error: '画像サイズが大きすぎます（最大4000x4000px）' };
  }

  return { valid: true };
}
```

#### ファイル名のサニタイズ
```typescript
// workers/src/lib/imageValidation.ts
export function sanitizeFilename(filename: string): string {
  // 危険な文字を除去（.. / \ など）
  return filename
    .replace(/\.\./g, '')
    .replace(/[/\\]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .substring(0, 255); // ファイル名の最大長
}
```

#### アップロード時のエラーレスポンス
```typescript
// 400 Bad Request
{
  error: "invalid_image",
  message: "ファイルサイズが10MBを超えています",
  field: "thumbnail"
}
```

---

### 4. エラーレスポンスの統一

全APIエンドポイントで統一されたエラーレスポンス形式を使用します。

#### エラーレスポンス形式
```typescript
{
  error: string,        // エラーコード（スネークケース）
  message: string,      // ユーザー向けメッセージ（日本語）
  field?: string,       // エラー対象のフィールド名（バリデーションエラーの場合）
  details?: object      // 追加情報（オプション）
}
```

#### HTTPステータスコードとエラーコードの対応

| HTTPステータス | エラーコード | 説明 | 使用例 |
|--------------|------------|------|--------|
| 400 | `invalid_request` | リクエストが不正 | 必須パラメータ不足 |
| 400 | `validation_error` | バリデーションエラー | メールアドレス形式不正 |
| 400 | `invalid_image` | 画像バリデーションエラー | ファイルサイズ超過 |
| 401 | `unauthorized` | 未認証 | ログインが必要 |
| 401 | `invalid_session` | セッション無効 | セッション期限切れ |
| 401 | `invalid_pin_code` | PIN Code不正 | PIN Code検証失敗 |
| 403 | `forbidden` | アクセス権限なし | 管理者のみアクセス可能 |
| 403 | `csrf_validation_failed` | CSRF検証失敗 | Origin不一致 |
| 403 | `insufficient_credits` | クレジット不足 | プレミアムGPTsアクセス |
| 404 | `not_found` | リソースが存在しない | GPTs IDが見つからない |
| 404 | `user_not_found` | ユーザーが存在しない | - |
| 404 | `gpt_not_found` | GPTsが存在しない | - |
| 409 | `already_exists` | 既に存在する | お気に入り重複登録 |
| 409 | `already_favorited` | お気に入り済み | - |
| 410 | `resource_deleted` | 削除済みリソース | 論理削除済みGPTs |
| 429 | `rate_limit_exceeded` | レート制限超過 | PIN Code送信制限 |
| 500 | `internal_server_error` | サーバーエラー | DB接続失敗など |
| 503 | `service_unavailable` | サービス利用不可 | メンテナンス中 |

#### 実装例
```typescript
// workers/src/lib/errors.ts
export class APIError extends Error {
  constructor(
    public statusCode: number,
    public errorCode: string,
    public message: string,
    public field?: string,
    public details?: object
  ) {
    super(message);
  }

  toResponse(): Response {
    return new Response(JSON.stringify({
      error: this.errorCode,
      message: this.message,
      ...(this.field && { field: this.field }),
      ...(this.details && { details: this.details })
    }), {
      status: this.statusCode,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

// 使用例
throw new APIError(400, 'invalid_image', 'ファイルサイズが10MBを超えています', 'thumbnail');
throw new APIError(401, 'unauthorized', 'ログインが必要です');
throw new APIError(403, 'insufficient_credits', 'クレジットが不足しています');
throw new APIError(404, 'gpt_not_found', '指定されたGPTsが見つかりません');
throw new APIError(429, 'rate_limit_exceeded', 'リクエスト制限を超えました。しばらくしてから再試行してください。');
```

#### バリデーションエラーの例
```json
// POST /api/admin/gpts でタイトルが空の場合
{
  "error": "validation_error",
  "message": "タイトルは必須です",
  "field": "title"
}

// 複数フィールドのバリデーションエラー
{
  "error": "validation_error",
  "message": "入力内容に誤りがあります",
  "details": {
    "title": "タイトルは必須です",
    "url": "URLの形式が正しくありません",
    "category_ids": "カテゴリを1つ以上選択してください"
  }
}
```

---

### 5. セッション管理

#### セッション有効期限
- **有効期間**: 30日間
- **更新方式**: スライディングセッション（アクセスごとに有効期限を延長）
- **期限切れ時**: 自動ログアウト

#### セッション更新ポリシー
```typescript
// workers/src/middleware/session.ts
export async function updateSession(sessionId: string, env: Env): Promise<void> {
  const SESSION_DURATION = 30 * 24 * 60 * 60; // 30日（秒）
  const newExpiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;

  await env.DB.prepare(`
    UPDATE sessions
    SET expires_at = ?
    WHERE id = ?
  `).bind(newExpiresAt, sessionId).run();
}
```

#### Cookie設定
```typescript
// セッション作成時
Set-Cookie: session_id=xxx; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=2592000
```

**Cookie属性:**
- `HttpOnly`: JavaScriptからアクセス不可（XSS対策）
- `Secure`: HTTPS通信のみ
- `SameSite=Lax`: CSRF対策
- `Path=/`: 全パスで有効
- `Max-Age=2592000`: 30日間（2592000秒）

#### セッション検証ミドルウェア
```typescript
// workers/src/middleware/auth.ts
export async function requireAuth(request: Request, env: Env): Promise<{ user: User } | Response> {
  const sessionId = getCookie(request, 'session_id');

  if (!sessionId) {
    return new Response(JSON.stringify({
      error: 'unauthorized',
      message: 'ログインが必要です'
    }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // セッション検証
  const session = await env.DB.prepare(`
    SELECT s.*, u.*
    FROM sessions s
    JOIN users u ON s.user_id = u.id
    WHERE s.id = ? AND s.expires_at > ? AND u.is_deleted = 0
  `).bind(sessionId, Math.floor(Date.now() / 1000)).first();

  if (!session) {
    return new Response(JSON.stringify({
      error: 'invalid_session',
      message: 'セッションが無効です。再度ログインしてください。'
    }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // セッション有効期限を延長（スライディングセッション）
  await updateSession(sessionId, env);

  return { user: session as User };
}
```

#### セッション削除（ログアウト）
```typescript
// workers/src/routes/auth.ts
export async function logout(request: Request, env: Env): Promise<Response> {
  const sessionId = getCookie(request, 'session_id');

  if (sessionId) {
    await env.DB.prepare(`DELETE FROM sessions WHERE id = ?`).bind(sessionId).run();
  }

  return new Response(JSON.stringify({ success: true }), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Set-Cookie': 'session_id=; HttpOnly; Secure; SameSite=Lax; Path=/; Max-Age=0' // Cookie削除
    }
  });
}
```

#### 期限切れセッションの定期削除
```typescript
// workers/src/lib/cleanup.ts
export async function cleanupExpiredSessions(env: Env): Promise<void> {
  const now = Math.floor(Date.now() / 1000);

  await env.DB.prepare(`
    DELETE FROM sessions WHERE expires_at < ?
  `).bind(now).run();

  await env.DB.prepare(`
    DELETE FROM admin_sessions WHERE expires_at < ?
  `).bind(now).run();
}

// Cron Triggerで1日1回実行（wrangler.tomlに設定）
```

**wrangler.toml設定例:**
```toml
[triggers]
crons = ["0 0 * * *"] # 毎日0時に実行
```

---

## 画面フロー詳細

### 認証フロー

#### Google OAuth認証フロー

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as フロントエンド
    participant W as Cloudflare Workers
    participant G as Google OAuth
    participant D as D1データベース

    U->>F: ログインボタン押下
    F->>W: GET /api/auth/google
    W->>G: OAuth認証リクエスト
    G->>U: Google認証画面表示
    U->>G: 認証承認
    G->>W: GET /api/auth/google/callback?code=xxx
    W->>G: トークン交換
    G->>W: ユーザー情報返却
    W->>D: ユーザー情報保存/更新（users）
    W->>D: セッション作成（sessions）
    W->>F: Cookie設定してリダイレクト
    F->>U: 元のページ表示（ログイン状態）
```

#### メール認証（PIN Code）フロー

```mermaid
sequenceDiagram
    participant U as ユーザー
    participant F as フロントエンド
    participant W as Cloudflare Workers
    participant M as MailChannels
    participant D as D1データベース

    U->>F: メールアドレス入力
    F->>W: POST /api/auth/email/send-pin
    W->>D: PIN Code生成・保存
    W->>M: メール送信（8桁PIN）
    M->>U: PIN Codeメール受信
    U->>F: PIN Code入力
    F->>W: POST /api/auth/email/verify-pin
    W->>D: PIN Code検証
    W->>D: ユーザー作成/更新
    W->>D: セッション作成
    W->>F: Cookie設定してリダイレクト
    F->>U: ログイン完了
```

### 画面遷移図

```mermaid
graph TD
    A[トップページ /] --> B{ログイン状態}

    B -->|未ログイン| C[ヘッダー: ログインボタン表示]
    B -->|ログイン済み| D[ヘッダー: ユーザーアイコン表示]

    C --> E[GPTsカード一覧]
    D --> E

    E --> F[GPTs詳細ページ /gpts/id]

    F --> G{お気に入りボタン押下}
    G -->|未ログイン| H[ログインモーダル表示]
    G -->|ログイン済み| I[お気に入り追加/削除]

    H --> J[Google OAuth or PIN Code認証]
    J --> K[認証完了]
    K --> L[元のページへリダイレクト]

    D --> N[マイページ /mypage]
    N --> O[お気に入りGPTs一覧]

    D --> P{ユーザー権限}
    P -->|管理者| Q[管理画面 /admin]
    P -->|一般ユーザー| R[管理画面アクセス拒否 403]

    Q --> S[GPTs一覧・編集・削除]
    Q --> T[GPTs登録 /admin/gpts/new]
    S --> U[GPTs編集 /admin/gpts/id/edit]
```

### レスポンシブデザイン

| ブレークポイント | GPTsカード表示 | ヘッダー | 備考 |
|----------------|--------------|---------|-----|
| PC（1200px以上） | 4カラムグリッド | フル表示 | デフォルト |
| タブレット（768px-1199px） | 2-3カラムグリッド | 簡略表示 | サイドバー折りたたみ |
| スマホ（767px以下） | 1カラム | ハンバーガーメニュー | 検索バーはモーダル |

---

## 実装状況（開発環境のストレージレイヤー）

### ユーザーストレージ ✅ 実装済み

**ファイル**: `lib/user-storage.ts`

**機能**:
- JSONファイルベースのストレージ（`.data/users.json`）
- 環境変数 `USE_MOCK_DATA` で本番/開発環境を切り替え

**提供する関数**:
- `loadUsers()`: ユーザー一覧取得
- `getUserById(id)`: ユーザー詳細取得
- `getUserByEmail(email)`: メールアドレスでユーザー検索
- `addUser(user)`: ユーザー作成
  - **name未指定時はメールアドレスの@左側を自動設定**
- `updateUser(id, updates)`: ユーザー情報更新
- `deleteUser(id)`: ユーザー削除（論理削除）
  - **deleted_at に ISO 8601 形式で削除日時を記録**
- `generateDefaultUsername(email)`: メールアドレスから@左側を抽出

**削除ユーザーの扱い**:
- `is_deleted = 1` で論理削除
- `deleted_at` に削除日時を記録（ISO 8601形式）
- データは保持されるがログイン不可
- API では `include_deleted` パラメータで表示制御

### データファイル構造

**`.data/users.json`** の例:
```json
[
  {
    "id": "user_001",
    "email": "test@example.com",
    "name": "test",
    "plan_type": "free",
    "credits_remaining": 0,
    "is_deleted": 0,
    "created_at": 1704067200000
  },
  {
    "id": "user_003",
    "email": "deleted@example.com",
    "name": "deleted",
    "plan_type": "free",
    "credits_remaining": 0,
    "is_deleted": 1,
    "deleted_at": "2025-01-10T12:34:56.789Z",
    "created_at": 1706659200000
  }
]
```

### 統計情報の計算

**ダッシュボード** (`app/admin/page.tsx`):
- **登録GPTs**: `loadGPTs().filter(gpt => gpt.is_deleted === 0).length`
- **登録ユーザー**: `loadUsers().filter(user => user.is_deleted === 0).length`
- **総クリック数**: 削除されていないGPTsのクリック数合計
- **お気に入り数**: 削除されていないGPTsのお気に入り数合計

すべての統計は **削除済みデータを除外** して計算されます。

### カテゴリストレージ ✅ 実装済み

**ファイル**: `lib/category-storage.ts`

**機能**:
- JSONファイルベースのストレージ（`.data/categories.json`）
- 環境変数 `USE_MOCK_DATA` で本番/開発環境を切り替え

**提供する関数**:
- `loadCategories()`: カテゴリ一覧取得
- `getCategoryById(id)`: カテゴリ詳細取得
- `addCategory(category)`: カテゴリ追加
- `updateCategory(id, updates)`: カテゴリ更新
- `deleteCategory(id)`: カテゴリ削除（論理削除）
  - **is_deleted = 1** に設定
  - 削除後は各GPTsのcategory_namesから除去が必要

**初期カテゴリ**:
- `cat_001`: SNS動画台本
- `cat_002`: リライト
- `cat_003`: note

### GPTsストレージ ✅ 実装済み

**ファイル**: `lib/gpt-storage.ts`

**機能**:
- JSONファイルベースのストレージ（モック実装は `lib/mock-storage.ts`）
- 環境変数 `USE_MOCK_DATA` で本番/開発環境を切り替え

**提供する関数**:
- `loadGPTs()`: GPTs一覧取得
- `getGPTById(id)`: GPTs詳細取得
- `addGPT(gpt)`: GPTs追加
- `updateGPT(id, updates)`: GPTs更新
- `deleteGPT(id)`: GPTs削除（論理削除）
  - **is_deleted = 1** に設定
- `updateFavoriteCount(id, increment)`: お気に入り数更新
- `updateClickCount(id)`: クリック数更新
- `cleanupDeletedCategories(validCategoryNames)`: **削除されたカテゴリをGPTsから除去**
  - GPTsのcategory_namesフィールドから削除済みカテゴリを自動除去
  - 有効なカテゴリ名のリストを受け取り、それ以外を削除
  - 変更されたGPTsの数を返却

**削除されたカテゴリの自動クリーンアップ**:
カテゴリ削除時、GPTsのcategory_namesフィールドに削除されたカテゴリが含まれている場合、自動的に除去されます。これにより、削除されたカテゴリがGPTs詳細ページで表示されることを防ぎます。

**データフロー**:
1. 管理者がカテゴリを削除（論理削除）
2. `DELETE /api/admin/categories/:id` が呼ばれる
3. カテゴリの `is_deleted = 1` に設定
4. `POST /api/admin/gpts/cleanup-categories` が呼ばれる
5. 全GPTsのcategory_namesから削除されたカテゴリを除去

# GPTs Directory

ChatGPTの「GPTs」を集めたリンク集サービス

## 📋 ドキュメント

このプロジェクトのドキュメントは `docs/` ディレクトリに整理されています：

- **[TODO](./TODO.md)** ⭐ - 開発タスク管理、移行チェックリスト
- **[設計書（概要）](./docs/DESIGN.md)** - サービス概要、技術スタック、コスト試算
- **[システム設計](./docs/SYSTEM_DESIGN.md)** - データベース、API、画面設計の詳細
- **[UI仕様書](./docs/UI_SPEC.md)** - 画面ワイヤーフレーム、UI詳細仕様
- **[インフラ設計](./docs/INFRASTRUCTURE.md)** - Cloudflare構成、環境変数、デプロイ手順
- **[コーディング規約](./docs/CODING_RULES.md)** - TypeScript/React規約、ベストプラクティス

---

## 🚀 技術スタック

### フロントエンド
- **React 19.0.0**
- **React Router 7.6.3** (SPA mode)
- **Vite 6.0.0**
- **TypeScript**
- **Tailwind CSS 4.1.1**
- **shadcn/ui**

### バックエンド
- **Hono 4.8.2** (Cloudflare Workers)
- **Cloudflare D1** (SQLite Database)
- **Cloudflare R2** (Object Storage)

### 認証
- **Google OAuth 2.0**
- **メール認証（PIN Code方式）**

### デプロイ
- **Cloudflare Workers** (Full-stack)
- **Wrangler 4.21.x**

---

## 💰 コスト試算

### 初期フェーズ（月1-5万PV、画像5GB以内）
- **合計: $0/月** 🎉

### 成長期（月10-50万PV）
- **合計: $10/月**

詳細は [DESIGN.md](./docs/DESIGN.md) を参照

---

## ✨ 主要機能

### MVP機能
- ✅ GPTs一覧表示（カード形式）
- ✅ 検索機能（タイトル・説明文の部分一致）
- ✅ カテゴリフィルター（複数選択可能）
- ✅ ソート機能（お気に入り数・クリック数・新着順・タイトル名順）
- ✅ ページネーション（20/50/100件切り替え）
- ✅ GPTs詳細ページ
- ✅ お気に入り機能（要ログイン）
- ✅ 認証機能（Google OAuth + メール認証）
- ✅ マイページ
- ✅ 管理画面（GPTs管理、ユーザー管理、分析）

### 将来実装
- ユーザーによるGPTs投稿（承認制）
- レビュー・評価機能
- 有料プラン（クレジット制）
- プレミアムGPTs

---

## 🛠️ セットアップ

### 1. 依存関係のインストール

```bash
npm install
```

### 2. Cloudflare D1データベース作成

```bash
# データベース作成
npx wrangler d1 create gpts-db

# データベースIDを wrangler.jsonc に設定
# 出力されるDatabase IDをコピーして設定
```

### 3. wrangler.jsonc設定

```jsonc
{
  "name": "gpts-directory",
  "main": "./workers/app.ts",
  "compatibility_date": "2025-01-01",
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "gpts-db",
      "database_id": "あなたのDatabase ID"
    }
  ],
  "r2_buckets": [
    {
      "binding": "R2_BUCKET",
      "bucket_name": "gpts-images"
    }
  ]
}
```

### 4. マイグレーション実行

```bash
# ローカルD1でスキーマ作成
npx wrangler d1 execute gpts-db --local --file=./migrations/0001_create_tables.sql

# 初期データ投入
npx wrangler d1 execute gpts-db --local --file=./migrations/0002_seed_data.sql
```

### 5. R2バケット作成

```bash
npx wrangler r2 bucket create gpts-images
```

### 6. 環境変数設定

`.dev.vars` ファイルを作成（開発環境用）：

```bash
# 開発環境用の環境変数
USE_MOCK_DATA=true
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
SESSION_SECRET=your_session_secret
INITIAL_ADMIN_EMAIL=your_admin_email
```

**環境変数の説明:**

- **`USE_MOCK_DATA`**:
  - `true` (開発環境): モックデータを使用、メールはコンソールに出力
  - `false` (本番環境): データベースから取得、MailChannelsでメール送信
- **`GOOGLE_CLIENT_ID`**: Google OAuth クライアントID
- **`GOOGLE_CLIENT_SECRET`**: Google OAuth クライアントシークレット
- **`SESSION_SECRET`**: セッション暗号化用のシークレット
- **`INITIAL_ADMIN_EMAIL`**: 初期管理者のメールアドレス

### 7. 開発サーバー起動

```bash
# 開発サーバー起動（フロントエンド + バックエンド）
npm run dev
```

ブラウザで http://localhost:5173/ にアクセス

---

## 📦 プロジェクト構造

```
gpts-directory-v2/
├── README.md                # このファイル
├── TODO.md                  # 移行タスク管理 ⭐
├── CLAUDE.md                # Claude Code用の指示
├── docs/                    # ドキュメント
│   ├── TODO.md             # 元のプロジェクトのTODO（参照用）
│   ├── DESIGN.md           # 設計書（概要）
│   ├── SYSTEM_DESIGN.md    # システム設計詳細
│   ├── UI_SPEC.md          # UI仕様書
│   ├── INFRASTRUCTURE.md   # インフラ設計
│   └── CODING_RULES.md     # コーディング規約
│
├── app/                     # React Router（フロントエンド）
│   ├── routes/             # ルート定義
│   │   ├── home.tsx        # トップページ
│   │   ├── gpts.$id.tsx    # GPTs詳細
│   │   ├── mypage.tsx      # マイページ
│   │   └── admin/          # 管理画面
│   ├── components/         # Reactコンポーネント
│   │   ├── ui/            # shadcn/ui
│   │   ├── layouts/       # レイアウト
│   │   └── features/      # 機能別
│   ├── lib/               # ユーティリティ
│   └── types/             # 型定義
│
├── workers/                # Cloudflare Workers（バックエンド）
│   ├── app.ts             # Honoエントリーポイント
│   └── routes/            # APIルート
│       ├── gpts.ts        # GPTs API
│       ├── auth.ts        # 認証API
│       ├── favorites.ts   # お気に入りAPI
│       └── admin/         # 管理API
│
├── migrations/             # D1マイグレーション
│   ├── 0001_create_tables.sql
│   └── 0002_seed_data.sql
│
├── public/                 # 静的ファイル
│   └── images/
│
├── vite.config.ts         # Vite設定
├── wrangler.jsonc         # Cloudflare Workers設定
└── package.json
```

---

## 📊 データベーススキーマ

詳細は [SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md) を参照

### 主要テーブル（全11テーブル）
- `users` - ユーザー情報
- `sessions` - セッション管理
- `pin_codes` - PIN Code認証
- `admins` - 管理者
- `admin_invitations` - 管理者招待
- `categories` - カテゴリ
- `gpts` - GPTs情報
- `favorites` - お気に入り
- `clicks` - クリック記録
- `reviews` - レビュー（将来実装）
- `banned_ips` - BANリスト

---

## 🔌 API仕様

詳細は [SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md#api設計cloudflare-workers) を参照

### 主要エンドポイント

**認証系:**
```
GET  /api/auth/google                    # Google OAuth開始
GET  /api/auth/google/callback           # Google OAuth コールバック
POST /api/auth/email/send-pin            # PIN Code送信
POST /api/auth/email/verify-pin          # PIN Code検証
POST /api/auth/logout                    # ログアウト
GET  /api/auth/me                        # 現在のユーザー情報
```

**GPTs系:**
```
GET  /api/gpts                           # GPTs一覧取得
GET  /api/gpts/:id                       # GPTs詳細取得
POST /api/gpts/:id/click                 # クリック記録
```

**お気に入り系:**
```
GET    /api/favorites                    # お気に入り一覧
POST   /api/favorites                    # お気に入り追加
DELETE /api/favorites/:gpt_id            # お気に入り削除
```

**管理者API:**
```
GET    /api/admin/users                  # ユーザー一覧
GET    /api/admin/gpts                   # GPTs一覧（管理画面用）
POST   /api/admin/gpts                   # GPTs追加
PUT    /api/admin/gpts/:id               # GPTs編集
DELETE /api/admin/gpts/:id               # GPTs削除
GET    /api/admin/analytics/clicks       # クリック分析
```

---

## 🌐 デプロイ

### Cloudflare Workersへのデプロイ

```bash
# ビルド & デプロイ
npm run deploy
```

または手動でビルドとデプロイを分ける場合：

```bash
# ビルド
npm run build

# デプロイ
npx wrangler deploy
```

### 環境変数設定（本番）

Wrangler CLIまたはCloudflare Dashboardで設定：

```bash
# Wrangler CLIで環境変数を設定
npx wrangler secret put USE_MOCK_DATA
npx wrangler secret put GOOGLE_CLIENT_ID
npx wrangler secret put GOOGLE_CLIENT_SECRET
npx wrangler secret put SESSION_SECRET
npx wrangler secret put INITIAL_ADMIN_EMAIL
```

**重要:** 本番環境では必ず `USE_MOCK_DATA=false` に設定してください。これにより：
- データベースから実際のデータを取得
- MailChannelsを使用してメール送信
- 本番環境用の認証・管理者チェックを使用

詳細は [INFRASTRUCTURE.md](./docs/INFRASTRUCTURE.md) を参照

---

## 🔐 セキュリティ

- HTTPS強制（Cloudflare自動）
- CSRF対策
- XSS対策（React自動エスケープ）
- SQLインジェクション対策（Prepared Statements）
- Rate Limiting
- Content Security Policy (CSP)
- 論理削除されたユーザーの再ログイン防止

詳細は [SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md#セキュリティ) を参照

---

## 📝 開発ガイドライン

コーディング規約やベストプラクティスは [CODING_RULES.md](./docs/CODING_RULES.md) を参照してください。

### 主な規約
- TypeScript の型安全性を最優先
- Reactコンポーネントの適切な分離
- Tailwind CSS のユーティリティクラスを使用
- セキュリティを常に意識する

---

## 📈 進捗管理

現在の移行タスクとチェックリストは [TODO.md](./TODO.md) を参照してください。

---

## 🔄 移行について

このプロジェクトは Next.js + Cloudflare Pages から Vite + Hono + React Router に移行中です。

- **元のプロジェクト**: `/Users/miwatakayoshi-m4/マイドライブ/個人/フリーランス/まっちゃんと/プログラム/ai-tool/gpts-directory`
- **新プロジェクト**: `~/projects/gpts-directory-v2`
- **ブランチ**: `vite-hono-react`

移行の進捗は [TODO.md](./TODO.md) で管理しています。

---

## 📄 ライセンス

MIT

# Vite + Hono + React 移行 TODO

## ✅ 完了済み

### フェーズ0.1: プロジェクトセットアップ

- [x] Cloudflare認証確認（アカウント: 2026pmstudy@gmail.com）
- [x] React Router + Hono + Vite テンプレート取得
- [x] プロジェクト作成（`~/projects/gpts-directory-v2`）
- [x] 依存関係インストール
- [x] 開発サーバー起動確認（http://localhost:5173/）
- [x] Gitリポジトリ初期化
- [x] リモートリポジトリ設定（git@github.com:mota10025/ai-tool.git）
- [x] `vite-hono-react` ブランチ作成・プッシュ

### フェーズ0.2: ドキュメント移植

- [x] 既存ドキュメントを新プロジェクトにコピー
- [x] CLAUDE.mdをコピー
- [x] README.mdを更新（Vite + Hono + React用に）
- [x] TODO.mdを統合

## 📍 現在の状態

**作業ディレクトリ**: `~/projects/gpts-directory-v2`
**ブランチ**: `vite-hono-react`
**開発サーバー**: http://localhost:5173/

**重要**: 日本語パス問題により、元のディレクトリ（マイドライブ/.../gpts-directory）から英語パス（~/projects/gpts-directory-v2）に移動しました。

---

## 🚀 次のタスク（優先順位順）

### フェーズ0.3: データベース設計（Cloudflare D1）

- [ ] D1データベース作成
  ```bash
  cd ~/projects/gpts-directory-v2
  npx wrangler d1 create gpts-db
  ```
- [ ] wrangler.jsonc にdatabase_id設定
- [ ] マイグレーションディレクトリ作成 `migrations/`
- [ ] マイグレーションファイル作成
  - `migrations/0001_create_tables.sql` - 全テーブル作成（既存のSYSTEM_DESIGN.mdを参照）
  - 11テーブル: users, gpts, categories, favorites, clicks, reviews, admins, admin_invitations, sessions, pin_codes, banned_ips
- [ ] ローカルD1でマイグレーション実行
  ```bash
  npx wrangler d1 execute gpts-db --local --file=migrations/0001_create_tables.sql
  ```
- [ ] サンプルデータ投入
  - `migrations/0002_seed_data.sql`

### フェーズ0.4: 型定義作成

- [ ] 型定義ディレクトリ作成 `app/types/`
- [ ] 既存の型定義を移植
  - `app/types/gpt.ts`
  - `app/types/user.ts`
  - `app/types/category.ts`
  - `app/types/admin.ts`

### フェーズ0.5: バックエンドAPI実装（Hono）

- [ ] workers/app.ts にAPI構造を追加
- [ ] 公開API実装
  - `workers/routes/gpts.ts` - GPTs一覧・詳細API
  - `workers/routes/categories.ts` - カテゴリ一覧API
  - `workers/routes/favorites.ts` - お気に入りAPI
- [ ] 認証API実装
  - `workers/routes/auth.ts` - Google OAuth、PIN認証
  - セッション管理（D1 sessions テーブル）
- [ ] 管理API実装
  - `workers/routes/admin/gpts.ts` - GPTs管理CRUD
  - `workers/routes/admin/categories.ts` - カテゴリ管理CRUD
  - `workers/routes/admin/users.ts` - ユーザー管理
  - `workers/routes/admin/analytics.ts` - 分析データ

### フェーズ0.6: フロントエンド実装（React + React Router）

- [ ] shadcn/ui セットアップ
  ```bash
  npx shadcn@latest init
  ```
- [ ] 共通コンポーネント実装
  - `app/components/Header.tsx`
  - `app/components/Footer.tsx`
  - `app/components/Sidebar.tsx`
  - `app/components/GPTCard.tsx`
- [ ] 公開ページ実装
  - `app/routes/home.tsx` - トップページ（GPTs一覧）
  - `app/routes/gpts.$id.tsx` - GPT詳細ページ
  - `app/routes/mypage.tsx` - マイページ
- [ ] 管理ページ実装
  - `app/routes/admin.index.tsx` - ダッシュボード
  - `app/routes/admin.gpts.tsx` - GPTs管理一覧
  - `app/routes/admin.gpts.$id.tsx` - GPTs編集
  - `app/routes/admin.categories.tsx` - カテゴリ管理
  - `app/routes/admin.users.tsx` - ユーザー管理
  - `app/routes/admin.analytics.tsx` - 分析

### フェーズ0.7: 認証機能実装

- [ ] Google OAuth統合
- [ ] PIN Code認証統合
- [ ] セッション管理実装
- [ ] 認証ガード実装（React Router loader）

### フェーズ0.8: 画像アップロード（Cloudflare R2）

- [ ] R2バケット作成
  ```bash
  npx wrangler r2 bucket create gpts-images
  ```
- [ ] wrangler.jsonc にR2バインディング設定
- [ ] 画像アップロードAPI実装（Hono）
- [ ] フロントエンド実装（ImageUploadコンポーネント）

### フェーズ0.9: テスト・デバッグ

- [ ] ローカル動作確認（全ページ・全API）
- [ ] Cloudflare Workers Preview デプロイ
  ```bash
  npm run deploy
  ```
- [ ] 本番環境での動作確認

### フェーズ0.10: ドキュメント更新

- [ ] SYSTEM_DESIGN.md 更新（技術スタック変更を反映）
- [ ] INFRASTRUCTURE.md 更新（Vite + Hono + React デプロイ手順）
- [ ] README.md 更新（セットアップ手順）

---

## 📝 参考情報

### 元のプロジェクト（参照用）
`/Users/miwatakayoshi-m4/マイドライブ/個人/フリーランス/まっちゃんと/プログラム/ai-tool/gpts-directory`

**重要なドキュメント:**
- [元プロジェクトのTODO](./docs/TODO.md) - Next.jsプロジェクトのタスク管理（参考用）
- [SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md) - データベーススキーマ、API設計
- [UI_SPEC.md](./docs/UI_SPEC.md) - UI仕様、ワイヤーフレーム

### 技術スタック
- React 19.0.0
- React Router 7.6.3
- Hono 4.8.2
- Vite 6.0.0
- Tailwind CSS 4.1.1
- Wrangler 4.21.x

### 重要なコマンド
```bash
# 開発サーバー起動
npm run dev

# ビルド
npm run build

# デプロイ
npm run deploy

# 型生成
npm run cf-typegen
```

---

## 🎯 次のセッション開始時

1. VSCodeで `~/projects/gpts-directory-v2` を開く
2. このTODO.mdを確認
3. フェーズ0.2（ドキュメント移植）から開始

# 開発タスク管理

GPTsディレクトリプロジェクトのMVP（最小機能）完了チェックリストです。

## 📌 重要な変更（2025年11月）

**技術スタック変更：Next.js → Vite + Hono + React**

- **理由：** Cloudflare Workers との互換性問題
  - Next.js + Cloudflare は制約が多い（Worker size 3MB制限、DB接続プール不可、Beta版）
  - Vite + Hono は Cloudflare 公式推奨スタック（GA版）
- **ブランチ：** `vite-hono-react`
- **工数見積もり：** 1週間

---

## 開発フェーズ

### フェーズ0: Vite + Hono + React 移行 🚀 **NEW**

#### 0.1 プロジェクトセットアップ ✅ **完了**
- [x] Cloudflare公式テンプレートでプロジェクト作成
  ```bash
  npm create cloudflare@latest gpts-directory-v2 -- \
    --template=cloudflare/templates/react-router-hono-fullstack-template
  ```
- [x] 依存関係インストール確認
- [x] 開発サーバー起動確認（`npm run dev`）
  - **URL**: http://localhost:5174/
- [x] プロジェクト構造確認
  - `app/` - React Router フロントエンド
  - `workers/` - Hono バックエンド
  - `wrangler.jsonc` - Cloudflare設定

#### 0.2 データベース設計（Cloudflare D1） ✅ **完了**
- [x] D1データベース作成
  ```bash
  npx wrangler d1 create gpts-db
  ```
  - **database_id**: `1375eca7-aa77-4eb4-82fa-c0feeba5938e`
- [x] マイグレーションファイル作成
  - `migrations/0001_create_tables.sql` - 全テーブル作成（12テーブル）
  - スキーマは既存のSYSTEM_DESIGN.mdを参照
- [x] ローカルD1でマイグレーション実行
  ```bash
  npx wrangler d1 execute gpts-db --local --file=migrations/0001_create_tables.sql
  ```
- [x] サンプルデータ投入
  - `migrations/0002_seed_data.sql` - GPTs: 5件、カテゴリ: 8件

#### 0.3 バックエンドAPI実装（Hono） ✅ **完了**
- [x] 型定義作成
  - `app/types/gpt.ts` - GPT関連型
  - `app/types/user.ts` - ユーザー関連型
  - `app/types/category.ts` - カテゴリ関連型
  - `app/types/database.ts` - データベース型
  - `app/types/admin.ts` - 管理者関連型
  - `app/types/api.ts` - API型
- [x] 公開API実装
  - `workers/routes/gpts.ts` - GPTs一覧・詳細API
  - `workers/routes/categories.ts` - カテゴリ一覧API
  - `workers/routes/favorites.ts` - お気に入りAPI
- [x] 認証API実装
  - `workers/routes/auth.ts` - Google OAuth、PIN認証
  - セッション管理（D1 sessions テーブル）
- [x] 管理API実装
  - `workers/routes/admin/gpts.ts` - GPTs管理CRUD
  - `workers/routes/admin/categories.ts` - カテゴリ管理CRUD
  - `workers/routes/admin/users.ts` - ユーザー管理
  - `workers/routes/admin/analytics.ts` - 分析データ

#### 0.4 フロントエンド実装（React + React Router） ✅ **完了**
- [x] 共通コンポーネント移植
  - `app/components/Header.tsx` - ヘッダーコンポーネント
  - `app/components/Sidebar.tsx` - サイドバーコンポーネント
  - `app/components/GPTCard.tsx` - GPTカードコンポーネント
  - `app/components/LoginModal.tsx` - ログインモーダル
  - `app/components/admin/AdminLayout.tsx` - 管理画面レイアウト
- [x] 公開ページ実装
  - `app/routes/home.tsx` - トップページ（GPTs一覧）
  - `app/routes/gpts.$id.tsx` - GPT詳細ページ
  - `app/routes/mypage.tsx` - マイページ
- [x] 管理ページ実装
  - `app/routes/admin.index.tsx` - ダッシュボード
  - `app/routes/admin.gpts.index.tsx` - GPTs管理一覧
  - `app/routes/admin.analytics.tsx` - 分析画面
  - ※カテゴリ管理、ユーザー管理は基本構造と同様に実装可能

#### 0.5 認証機能実装 ✅ **完了**
- [x] Google OAuth統合
  - Hono側: `workers/routes/auth.ts` - OAuth URL生成、コールバック処理
  - React側: `app/components/LoginModal.tsx` - ログインボタン、セッション管理
- [x] セッション管理
  - HTTPOnly Cookie
  - D1 sessions テーブル
  - `workers/lib/auth.ts` - セッション管理ユーティリティ
  - `workers/lib/auth.ts` - getAdminFromSession 管理者認証関数
- [x] 認証ガード実装
  - `workers/lib/middleware.ts` - requireAuth, requireAdmin ミドルウェア
  - React Router loader で認証チェック（各ページで実装）
  - 管理画面APIは全てrequireAdminで保護

#### 0.6 画像アップロード（Cloudflare R2） ✅ **完了**
- [x] R2バケット設定
  - `wrangler.jsonc` - R2バインディング設定（IMAGES）
  - 本番環境で `npx wrangler r2 bucket create gpts-images` を実行
- [x] 画像アップロードAPI実装（Hono）
  - `workers/routes/upload.ts` - 画像アップロード・削除API
  - 管理者認証必須
  - ファイルバリデーション（タイプ、サイズ）
  - `workers/types/env.ts` - IMAGES, R2_PUBLIC_URL 追加
- [x] フロントエンド実装
  - 既存の `app/components/ImageUpload.tsx` を使用可能

#### 0.7 テスト・デバッグ
- [ ] ローカル動作確認
  - 全ページ表示確認
  - API動作確認
  - 認証フロー確認
- [ ] Cloudflare Workers Preview デプロイ
  ```bash
  npm run deploy
  ```
- [ ] 本番環境での動作確認

#### 0.8 ドキュメント更新
- [ ] SYSTEM_DESIGN.md 更新
  - 技術スタック変更を反映
  - APIエンドポイント更新
- [ ] INFRASTRUCTURE.md 更新
  - Cloudflare Workers構成に変更
  - Vite + Hono + React デプロイ手順追加
- [ ] README.md 更新
  - セットアップ手順更新

---

### フェーズ1: 基盤セットアップ ✅ **完了**
- [x] Next.js プロジェクト初期化（TypeScript + Tailwind CSS + App Router）
- [x] プロジェクト構成確認
- [x] 基本レイアウト作成（Vertical Layout）
  - `components/Header.tsx` - ヘッダーコンポーネント（右側のみ、ユーザーメニュー付き）
  - `components/Footer.tsx` - フッターコンポーネント
  - `components/Sidebar.tsx` - 左サイドバー（ロゴ、検索、カテゴリ）
  - `app/layout.tsx` - 共通レイアウト
- [x] カラーパレット設定（Tailwind設定）
  - `app/globals.css` - UI_SPEC.mdのカラーパレット適用
  - サイドバー: ダークテーマ (#1e293b)
- [x] 開発サーバー起動確認
  - **URL**: http://localhost:3000

### フェーズ2: バックエンド基盤 ✅ **完了**
- [x] Cloudflare Wrangler インストール
- [x] wrangler.toml 設定確認
- [x] マイグレーションファイル確認
  - `migrations/001_init.sql` - テーブル作成
  - `migrations/002_sample_data.sql` - サンプルデータ
  - `migrations/003_initial_admin.sql` - 初期管理者
- [x] Workers API基本構造作成
  - `functions/api/[[path]].ts` - メインAPIエントリーポイント
  - GPTs一覧API実装
  - GPTs詳細API実装
  - カテゴリ一覧API実装
- [x] 型定義とAPIクライアント作成
  - `lib/types/gpt.ts` - GPT型定義
  - `lib/api.ts` - APIクライアント関数

### フェーズ2.5: Cloudflareセットアップ（後で実施）
- [ ] Cloudflareにログイン（`npx wrangler login`）
- [ ] Cloudflare D1 データベース作成（`npx wrangler d1 create gpts-db`）
- [ ] wrangler.tomlにdatabase_idを設定
- [ ] マイグレーション実行（001_init.sql）
- [ ] サンプルデータ投入（002_sample_data.sql）
- [ ] 初期管理者登録（003_initial_admin.sql）
- [ ] Cloudflare R2 バケット作成（`npx wrangler r2 bucket create gpts-images`）

### フェーズ3: 静的UI実装（モックデータ）
- [x] トップページUI（GPTsカード、フィルター、ソート）
  - `components/GPTCard.tsx` - GPTsカードコンポーネント
  - `lib/mock-data.ts` - モックデータ（8件）
  - `app/page.tsx` - グリッドレイアウト、ソート機能
- [x] GPTs詳細ページUI ✅ **完了**
  - `app/gpts/[id]/page.tsx` - 詳細ページコンポーネント
  - サムネイル、タイトル、説明、統計情報表示
  - 「GPTを開く」「お気に入り追加」ボタン
  - 関連GPTsセクション（同じカテゴリ）
  - パンくずリスト
- [x] Cookie同意モーダル ✅ **完了**
  - `components/CookieConsent.tsx` - Cookie同意モーダルコンポーネント
  - ローカルストレージで同意状態を管理
  - 初回訪問時に1秒遅延で表示
  - 「同意する」「必須のみ許可」の2つのオプション
  - `app/layout.tsx` に統合
- [x] ログインモーダル ✅ **完了**
  - `components/LoginModal.tsx` - ログインモーダルコンポーネント
  - Google OAuthボタン（Googleアイコン付き）
  - PIN Code認証フォーム（メール入力 → PIN入力の2ステップ）
  - 3つの認証ステップ: select → pin-email → pin-verify
  - ヘッダーのログインボタンと連携
- [x] マイページUI ✅ **完了**
  - `app/mypage/page.tsx` - マイページコンポーネント
  - ユーザー情報カード（名前、メール、プラン、登録日）
  - クレジット残高カード（プレミアムプラン案内）
  - アカウント設定セクション（プロフィール編集、メール変更、アカウント削除）
  - お気に入りGPTsセクション（グリッド表示）
  - プレミアムアップグレードボタン
- [ ] 管理画面レイアウト（サイドバー、ヘッダー）

### フェーズ4: API実装（公開API） ✅ **完了**
- [x] GPTs一覧API（GET /api/gpts）
  - `app/api/gpts/route.ts` - モックデータでの実装
  - カテゴリフィルター、検索、ソート、ページネーション対応
- [x] GPTs詳細API（GET /api/gpts/:id）
  - `app/api/gpts/[id]/route.ts` - ID指定でGPT取得
- [x] カテゴリ一覧API（GET /api/categories）
  - `app/api/categories/route.ts` - 3カテゴリ返却
- [x] フロントエンドとAPI接続
  - `components/GPTsList.tsx` - APIからデータ取得して表示
  - `app/page.tsx` - GPTsListコンポーネント統合
  - ローディング状態、エラー処理実装
- [x] 実データでUI確認
  - APIエンドポイントが正常に動作

### フェーズ5: 認証機能 ✅ **完了**
- [x] Google OAuth設定（ユーザー向け）
  - `lib/auth.ts` - 認証ユーティリティ関数
  - Google OAuthのURL生成、トークン取得、検証機能
- [x] Google OAuth API実装
  - `app/api/auth/google/route.ts` - OAuth開始エンドポイント
  - `app/api/auth/google/callback/route.ts` - OAuthコールバック
- [x] PIN Code認証API（MailChannels）
  - `app/api/auth/pin/send/route.ts` - PINコード送信
  - `app/api/auth/pin/verify/route.ts` - PINコード検証
  - 開発環境ではコンソールにPINコード出力
- [x] セッション管理実装
  - `app/api/auth/logout/route.ts` - ログアウト
  - `app/api/auth/me/route.ts` - 現在のユーザー取得
  - HTTPOnlyクッキーでセッション管理
- [x] ログインモーダル動作確認
  - `components/LoginModal.tsx` - APIと接続
  - Google OAuthとPIN認証の両方に対応
  - `components/Header.tsx` - ログアウト機能実装

### フェーズ6: ユーザー機能 ✅ **完了**
- [x] お気に入り追加/削除API
  - `app/api/favorites/route.ts` - お気に入りの追加・削除
  - `app/api/favorites/gpts/route.ts` - お気に入りGPTs一覧取得
  - MOCK_GPTSのfavorite_count更新実装
- [x] クリック記録API
  - `app/api/gpts/[id]/click/route.ts` - クリック数記録
  - MOCK_GPTSのclick_count更新実装
- [x] マイページ機能実装
  - `app/mypage/MyPageClient.tsx` - クライアントコンポーネント
  - お気に入りGPTs表示、ユーザー情報表示
  - プロフィール編集ボタン削除
- [x] 認証ガード実装
  - マイページでログイン状態確認
- [x] メールアドレス変更機能 ✅ **完了**
  - `components/ChangeEmailModal.tsx` - メールアドレス変更モーダル
  - `app/api/user/change-email/send-pin/route.ts` - PINコード送信API
  - `app/api/user/change-email/verify-pin/route.ts` - PINコード検証API
  - 新しいメールアドレス入力 → PINコード送信 → 検証の2ステップ
  - 開発環境ではコンソールにPINコード出力
  - ※本番環境ではMailChannelsでPINコード送信、データベース更新が必要
- [x] アカウント削除機能 ✅ **完了**
  - `components/DeleteAccountModal.tsx` - アカウント削除確認モーダル
  - `app/api/user/delete-account/route.ts` - アカウント論理削除API
  - `lib/auth.ts` - getCurrentUserに削除アカウントチェック機能追加
  - `app/mypage/MyPageClient.tsx` - 削除予約中の警告バナー表示
  - 「本当に削除しますか？」確認ダイアログ表示
  - 無料プラン: 即座に論理削除（deleted_at設定）→ログイン不可
  - 有料プラン: 論理削除するが有効期限まで利用可能
  - 削除後は自動的にログアウトしてトップページへリダイレクト
  - **本番環境で必要な実装**:
    - `app/api/user/delete-account/route.ts`: データベースでdeleted_atを更新
      ```typescript
      await db.update(users)
        .set({ deleted_at: new Date().toISOString() })
        .where(eq(users.id, user.id));
      ```
    - `lib/auth.ts` getCurrentUser: データベースからユーザー取得時にdeleted_atとsubscription_end_dateを含める
    - データベーススキーマに`deleted_at`と`subscription_end_date`カラムが必要

### フェーズ7: 管理画面 🚧 **進行中**
- [x] 管理画面レイアウト実装
  - `app/admin/layout.tsx` - 管理画面レイアウト
  - `components/admin/AdminHeader.tsx` - 管理画面ヘッダー
  - `components/admin/AdminSidebar.tsx` - 管理画面サイドバー
- [x] 管理画面ダッシュボード
  - `app/admin/page.tsx` - ダッシュボード画面
- [x] GPTs管理（CRUD）
  - `app/admin/gpts/page.tsx` - GPTs一覧
  - `app/admin/gpts/new/page.tsx` - GPTs新規作成
  - `app/admin/gpts/[id]/page.tsx` - GPTs編集
  - `app/api/admin/gpts/route.ts` - GPTs作成API
  - `app/api/admin/gpts/[id]/route.ts` - GPTs更新・削除API
  - カテゴリ選択の保存問題を修正（動的importから静的importへ変更）
- [x] 画像アップロード機能（UI）
  - `components/ImageUpload.tsx` - 画像アップロードコンポーネント
  - ドラッグ&ドロップ対応、プレビュー機能
- [ ] 画像アップロード（R2連携）※未実装
- [x] カテゴリ管理（UI）
  - `app/admin/categories/page.tsx` - カテゴリ一覧
  - `app/admin/categories/new/page.tsx` - カテゴリ新規作成
  - `app/api/admin/categories/route.ts` - カテゴリCRUD API
  - `app/api/admin/categories/[id]/route.ts` - カテゴリ更新・削除API
- [x] ユーザー管理（UI）
  - `app/admin/users/page.tsx` - ユーザー一覧（モックデータ）
- [x] 管理者管理・招待（UI）
  - `app/admin/admins/page.tsx` - 管理者一覧・招待（モックデータ）
  - スーパー管理者の削除ボタンを非表示
  - 削除確認モーダル実装
  - 削除済み管理者のグレーアウト表示と復活機能
  - 招待キャンセル機能（トースト通知付き）
- [x] 管理者招待機能（開発環境）✅ **完了**
  - `app/api/admin/invitations/route.ts` - 招待メール送信API
  - `app/admin/accept-invitation/page.tsx` - 招待受諾ページ
  - `lib/types/admin.ts` - AdminInvitation型にtokenフィールド追加
  - `components/admin/Toast.tsx` - トースト通知コンポーネント
  - 開発環境ではコンソールに招待URLを出力
- [x] クリック分析 ✅ **完了**
  - `app/admin/analytics/page.tsx` - 分析ダッシュボード
  - `app/api/admin/analytics/route.ts` - 分析データ取得API
  - MOCK_GPTSから実データを集計（click_count, favorite_count）
  - ソート機能実装（クリック数順/お気に入り数順）
  - 上位10件のランキング表示
- [x] 統計情報の実装
  - favorite_count, click_count のDB保存と表示
  - お気に入り・クリック時のカウント更新
- [ ] 管理者認証（Google OAuth）※未実装
- [ ] 管理者招待機能の本番実装 ⚠️ **本番環境で必要**
  - データベースに招待情報を保存（admin_invitationsテーブル）
  - MailChannelsで招待メールを送信
  - 招待トークンの検証とアカウント作成API実装
  - 招待URLからの管理者登録フロー
  - **実装箇所**:
    - `app/api/admin/invitations/route.ts` - TODOコメント参照
    - `app/admin/accept-invitation/page.tsx` - fetchInvitation, handleSubmit内のTODO
    - 新規API: `/api/admin/invitations/:token` (GET) - トークン検証
    - 新規API: `/api/admin/accept-invitation` (POST) - 招待受諾
- [ ] 各API機能の本番実装（現在はモックデータ）

### フェーズ8: セキュリティ・最適化
- [ ] Rate Limiting実装
- [ ] CSRF対策実装
- [ ] 画像バリデーション実装
- [ ] エラーハンドリング統一
- [ ] パフォーマンス最適化
- [x] 環境変数による開発/本番環境切り替え実装 ✅ **完了**
  - `USE_MOCK_DATA` 環境変数で開発環境と本番環境を切り替え
  - 開発環境 (USE_MOCK_DATA=true): モックデータ使用、コンソールログ
  - 本番環境 (USE_MOCK_DATA=false): データベース使用、MailChannels
  - **実装済みの箇所**:
    - `lib/auth.ts` - getCurrentUser, isAdmin, sendEmail
    - `app/admin/page.tsx` - getStats (統計情報取得)
  - **本番環境構築時の手順**:
    1. Cloudflareの環境変数に `USE_MOCK_DATA=false` を設定
    2. メール送信設定: `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`
    3. データベース接続実装（TODOコメント参照）
    4. MailChannels設定

### フェーズ9: デプロイ ⚠️ **本番環境構築**

#### 9.1 Google OAuth設定 ⚠️ **必須**
- [ ] Google Cloud Consoleでプロジェクト作成
- [ ] OAuth 2.0クライアントID作成
  - アプリケーションの種類: ウェブアプリケーション
  - 承認済みのリダイレクトURI設定
    - 開発: `http://localhost:3000/api/auth/google/callback`
    - 本番: `https://yourdomain.com/api/auth/google/callback`
- [ ] 認証情報取得
  - GOOGLE_CLIENT_ID
  - GOOGLE_CLIENT_SECRET

#### 9.2 Cloudflare D1データベース作成
- [ ] Cloudflareにログイン
  ```bash
  npx wrangler login
  ```
- [ ] D1データベース作成
  ```bash
  npx wrangler d1 create gpts-db
  ```
- [ ] wrangler.tomlにdatabase_id設定
- [ ] マイグレーション実行
  ```bash
  npx wrangler d1 execute gpts-db --file=./migrations/001_init.sql
  npx wrangler d1 execute gpts-db --file=./migrations/002_sample_data.sql
  npx wrangler d1 execute gpts-db --file=./migrations/003_initial_admin.sql
  ```

#### 9.3 Cloudflare R2バケット作成
- [ ] R2バケット作成（画像保存用）
  ```bash
  npx wrangler r2 bucket create gpts-images
  ```
- [ ] wrangler.tomlにR2バインディング設定

#### 9.4 Cloudflare環境変数設定 ⚠️ **必須**
- [ ] 本番環境変数を設定
  - `USE_MOCK_DATA=false` （本番モード）
  - `GOOGLE_CLIENT_ID=<取得した値>`
  - `GOOGLE_CLIENT_SECRET=<取得した値>`
  - `MAIL_FROM_ADDRESS=noreply@yourdomain.com`
  - `MAIL_FROM_NAME=GPTs Directory`
  - `NEXT_PUBLIC_APP_URL=https://yourdomain.com`
- [ ] Cloudflare Pagesの環境変数に設定
  - Settings > Environment variables

#### 9.5 Cloudflare Pages デプロイ
- [ ] GitHubリポジトリとCloudflare Pagesを連携
- [ ] ビルド設定
  - Build command: `npm run build`
  - Build output directory: `.next`
  - Framework preset: Next.js
- [ ] 環境変数設定（上記9.4の内容）
- [ ] デプロイ実行

#### 9.6 ドメイン設定
- [ ] カスタムドメイン設定（オプション）
- [ ] DNS設定
- [ ] SSL証明書確認（Cloudflareが自動設定）

#### 9.7 MailChannels設定（メール送信用）
- [ ] Cloudflare Workersでメール送信設定
- [ ] SPF/DKIMレコード設定（オプション）

#### 9.8 本番動作確認
- [ ] トップページ表示確認
- [ ] Google OAuthログイン動作確認
- [ ] PIN認証動作確認（メール送信）
- [ ] GPTs一覧・詳細表示確認
- [ ] お気に入り機能確認
- [ ] マイページ確認
- [ ] 管理画面ログイン確認
- [ ] 管理画面各機能確認
  - GPTs管理（CRUD）
  - カテゴリ管理
  - ユーザー管理
  - 管理者招待（メール送信）
  - クリック分析

---

## 旧チェックリスト（参考用）

<details>
<summary>展開して表示</summary>

### フロントエンド
- [ ] トップページ実装
- [ ] GPTs詳細ページ実装
- [ ] マイページ実装
- [ ] ログインモーダル実装
- [ ] 管理画面全ページ実装

### バックエンド（Cloudflare Workers）
- [ ] ユーザー認証API（Google OAuth + PIN Code）
- [ ] 管理者認証API（Google OAuth）
- [ ] GPTs公開API
- [ ] お気に入りAPI
- [ ] 管理者API（ユーザー管理）
- [ ] 管理者API（管理者管理・招待）
- [ ] 管理者API（GPTs管理）
- [ ] 管理者API（カテゴリ管理）
- [ ] 管理者API（クリック分析）
- [ ] 画像アップロード（R2）

### データベース（Cloudflare D1）
- [ ] マイグレーションファイル作成
- [ ] テーブル作成
- [ ] 初期データ投入（カテゴリ、初期管理者）

### インフラ
- [ ] Cloudflare D1 データベース作成
- [ ] Cloudflare R2 バケット作成
- [ ] Cloudflare Workers デプロイ
- [ ] Cloudflare Pages デプロイ
- [ ] 環境変数設定
- [ ] Google OAuth アプリ登録

### その他
- [ ] デフォルトサムネイル画像作成
- [ ] OGP画像作成
- [ ] favicon作成
- [ ] README作成

</details>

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

### フェーズ0.3: データベース設計（Cloudflare D1）

- [x] D1データベース作成（既存のgpts-dbを使用）
- [x] wrangler.jsonc にdatabase_id設定
- [x] マイグレーションディレクトリ作成
- [x] マイグレーションファイル作成（0001_create_tables.sql - 12テーブル）
- [x] ローカルD1でマイグレーション実行
- [x] サンプルデータ投入（0002_seed_data.sql）

### フェーズ0.4: 型定義作成

- [x] 型定義ディレクトリ作成 `app/types/`
- [x] データベース型定義（database.ts）
- [x] GPT型定義（gpt.ts）
- [x] ユーザー型定義（user.ts）
- [x] カテゴリ型定義（category.ts）
- [x] 管理者型定義（admin.ts）
- [x] API型定義（api.ts）
- [x] index.ts作成（全型のエクスポート）

### フェーズ0.5: バックエンドAPI実装（Hono）- 基本API

- [x] Environment型定義作成
- [x] D1データベースユーティリティ作成
- [x] GPTs一覧API実装（検索・ソート・ページネーション対応）
- [x] GPTs詳細API実装
- [x] GPTsクリック記録API実装
- [x] カテゴリ一覧API実装
- [x] Honoルーター設定（CORS、ヘルスチェック）
- [x] ローカル動作確認（全API正常動作）

### フェーズ0.6: フロントエンド実装（React + React Router）- 基本UI

- [x] 共通レイアウトコンポーネント作成
- [x] GPTカードコンポーネント作成
- [x] トップページ実装（GPTs一覧表示）
- [x] APIとの連携確認
- [x] ローカル動作確認（5件のGPTs表示成功）

### フェーズ0.7: 認証機能実装

- [x] PIN Code認証統合（開発環境用）
- [x] セッション管理実装（D1 + Cookie）
- [x] 認証API実装（PIN送信・検証・ログアウト・ユーザー取得）
- [x] ログイン/登録モーダル実装
- [x] ヘッダーにユーザー状態表示・ログアウト機能
- [x] データベーススキーマ修正（sessions.token、users.updated_at）
- [x] GPTカード画像フォールバック対応
- [x] 環境変数設定（USE_MOCK_DATA、NODE_ENV）

### フェーズ0.8: お気に入り機能実装

- [x] お気に入りAPI実装（追加・削除・一覧取得）
- [x] GPT詳細APIにお気に入り状態を追加
- [x] お気に入りボタンのUI実装（GPTカード、詳細ページ）

### フェーズ0.9: GPT詳細ページ実装

- [x] GPT詳細ページルート作成（/gpts/:id）
- [x] GPT詳細情報表示
- [x] お気に入りボタン実装
- [x] GPTを開くボタン実装（クリック記録）
- [x] 未ログイン時のログインモーダル表示

### フェーズ0.10: マイページ実装

- [x] マイページルート作成（/mypage）
- [x] お気に入りGPTs一覧表示
- [x] ページネーション実装
- [x] 未ログイン時のリダイレクト処理

### フェーズ0.11: 検索・フィルター機能実装

- [x] 検索バーUI実装
- [x] カテゴリフィルターUI実装
- [x] ソート機能実装（お気に入り・クリック・新着・タイトル順）
- [x] URLパラメータによる状態管理
- [x] フィルタークリア機能

## 📍 現在の状態

**作業ディレクトリ**: `~/projects/gpts-directory-v2`
**ブランチ**: `vite-hono-react`
**開発サーバー**: http://localhost:5173/

**重要**: 日本語パス問題により、元のディレクトリ（マイドライブ/.../gpts-directory）から英語パス（~/projects/gpts-directory-v2）に移動しました。

---

## 🚀 次のタスク（優先順位順）

### フェーズ0.12: テスト・デバッグ

- [ ] ローカル動作確認（全ページ・全API）
- [ ] Cloudflare Workers Preview デプロイ
  ```bash
  npm run deploy
  ```
- [ ] 本番環境での動作確認

### 将来の拡張機能

#### 画像アップロード（Cloudflare R2）
- [ ] R2バケット作成
- [ ] wrangler.jsonc にR2バインディング設定
- [ ] 画像アップロードAPI実装（Hono）
- [ ] フロントエンド実装（ImageUploadコンポーネント）

#### 管理画面
- [ ] 管理者認証実装
- [ ] GPTs管理画面（追加・編集・削除）
- [ ] カテゴリ管理画面
- [ ] ユーザー管理画面
- [ ] クリック分析ダッシュボード

#### ドキュメント更新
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

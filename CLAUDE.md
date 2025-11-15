# Claude Code プロジェクト管理ファイル

## 🎯 新しいセッション開始時の必読ファイル

優先順位順に以下を読み込んでください：

1. **[docs/TODO.md](./docs/TODO.md)** ⭐
   - 現在の開発タスクとMVP完了チェックリスト
2. **[docs/DESIGN.md](./docs/DESIGN.md)**
   - サービス概要、技術スタック、コスト試算
3. **[docs/CODING_RULES.md](./docs/CODING_RULES.md)**
   - TypeScript/React規約、セキュリティガイドライン

**必要に応じて参照：**
- **[docs/SYSTEM_DESIGN.md](./docs/SYSTEM_DESIGN.md)** - データベース（11テーブル）、API、画面設計
- **[docs/UI_SPEC.md](./docs/UI_SPEC.md)** - 画面ワイヤーフレーム、UI詳細仕様
- **[docs/INFRASTRUCTURE.md](./docs/INFRASTRUCTURE.md)** - Cloudflare構成、環境変数、デプロイ手順
- **[README.md](./README.md)** - プロジェクト概要、セットアップ手順

---

## 📋 プロジェクト概要

**GPTs Directory** - ChatGPTの「GPTs」を集めたリンク集サービス

### 技術スタック
- **Frontend**: Next.js 14 (App Router) + TypeScript + Tailwind CSS + shadcn/ui
- **Backend**: Cloudflare Workers + D1 (SQLite) + R2 (画像保存)
- **Auth**: Google OAuth 2.0 + メール認証（PIN Code）

### 現在の状態
- 要件定義完了、実装準備中
- ドキュメント完全整備済み（データベース11テーブル、API11エンドポイントグループ、画面16種類）
- 初期コスト: $0/月

---

## 🔧 開発ワークフロー

1. **[docs/TODO.md](./docs/TODO.md)** からタスクを選択
2. 関連ドキュメント確認（SYSTEM_DESIGN.md、CODING_RULES.mdなど）
3. 実装（型安全性・セキュリティを意識）
4. TODO.md更新
5. 仕様変更時は該当ドキュメントも更新

---

## ⚙️ 環境変数による開発/本番切り替え

このプロジェクトは `USE_MOCK_DATA` 環境変数で開発環境と本番環境を切り替えます。

### 開発環境（デフォルト）

```.env.local
USE_MOCK_DATA=true
```

**動作:**
- モックデータ（MOCK_GPTS、MOCK_USERS）を使用
- メールはコンソールに出力
- 管理者は `lib/auth.ts` のハードコードリストで判定
- データベース接続不要で即座に開発開始可能

### 本番環境

```bash
# Cloudflare環境変数
USE_MOCK_DATA=false
MAIL_FROM_ADDRESS=noreply@yourdomain.com
MAIL_FROM_NAME=GPTs Directory
```

**動作:**
- データベースから実データを取得
- MailChannelsでメール送信
- 管理者はDBのadminsテーブルで判定
- 本番用の認証・セッション管理

### 実装済みの箇所

- `lib/auth.ts` - getCurrentUser(), isAdmin(), sendEmail()
- `app/admin/page.tsx` - getStats() (統計情報取得)

### 本番環境構築時の手順

1. Cloudflare D1データベースを作成・マイグレーション実行
2. Cloudflare環境変数に `USE_MOCK_DATA=false` を設定
3. メール送信設定: `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME`
4. コード内のTODOコメントを参照してデータベース接続実装
5. MailChannels設定

詳細は [docs/TODO.md](./docs/TODO.md) のフェーズ8を参照

---

## 📁 ドキュメント構造

```
gpts-directory/
├── README.md                # プロジェクト概要
├── CLAUDE.md                # このファイル
└── docs/
    ├── TODO.md             # 開発タスク管理 ⭐
    ├── DESIGN.md           # 設計書（概要）
    ├── SYSTEM_DESIGN.md    # システム設計詳細
    ├── UI_SPEC.md          # UI仕様書
    ├── INFRASTRUCTURE.md   # インフラ設計
    └── CODING_RULES.md     # コーディング規約
```

---

## 📝 ドキュメント更新ルール

| 変更内容 | 更新するファイル |
|---------|----------------|
| データベーススキーマ変更 | `docs/SYSTEM_DESIGN.md`, `migrations/`, `types/` |
| API追加・変更 | `docs/SYSTEM_DESIGN.md` |
| 新機能追加 | `docs/DESIGN.md`, `docs/TODO.md` |
| 画面追加・変更 | `docs/SYSTEM_DESIGN.md`, `docs/UI_SPEC.md` |
| UI/デザイン変更 | `docs/UI_SPEC.md` |
| 環境変数追加 | `docs/INFRASTRUCTURE.md`, `README.md` |
| タスク完了 | `docs/TODO.md` |

**原則:** コード変更時は必ずドキュメントも更新。特に `docs/TODO.md` は常に最新に保つ。

---

## 🎨 コーディングルール要点

詳細は [docs/CODING_RULES.md](./docs/CODING_RULES.md) を参照

### 基本方針
- TypeScript の型安全性を最優先
- Server Components をデフォルト
- セキュリティを常に意識（XSS、CSRF、SQLインジェクション対策）

### 命名規則
- ファイル名: `kebab-case`
- コンポーネント: `PascalCase`
- 関数・変数: `camelCase`
- 定数: `UPPER_SNAKE_CASE`

### 禁止事項
- `any` の使用
- `!` (non-null assertion) の乱用
- `dangerouslySetInnerHTML` の使用（Markdown以外）
- localStorage への機密情報保存

---

## 📅 変更履歴

### 2025-01-10
- 環境変数による開発/本番環境切り替え実装
- `USE_MOCK_DATA` で開発環境と本番環境を切り替え可能に
- メールアドレス変更機能実装（PINコード検証）
- アカウント削除機能実装（論理削除、有料プランは期限まで利用可能）
- 管理画面ダッシュボードの統計情報を実データから取得

### 2025-01-06
- UI_SPEC.md を作成（画面ワイヤーフレーム、UI詳細仕様を分離）
- SCREEN_FLOW.md の内容を SYSTEM_DESIGN.md と UI_SPEC.md に統合
- ルート直下の古いファイルを削除（CODING_RULES.md、SCREEN_FLOW.md）

### 2025-01-05
- ドキュメント構造を整理（`docs/` ディレクトリ作成）
- DESIGN.md を分割（DESIGN.md、SYSTEM_DESIGN.md、INFRASTRUCTURE.md）
- TODO.md、CODING_RULES.md を作成
- CLAUDE.md を簡潔に整理（冗長部分を削除）

### 初期（2025-01-04）
- プロジェクト作成
- 要件定義完了（11テーブル、11APIグループ、16画面）

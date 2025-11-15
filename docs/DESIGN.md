# GPTsディレクトリ - システム設計書（概要）

## サービス概要

ChatGPTの「GPTs」を集めたリンク集サービス。ユーザーはGPTsを探し、お気に入りに追加でき、人気ランキングも確認できる。

### 参考サイト
- https://ordermaid.ai/

---

## 技術スタック

### フロントエンド
- **Next.js 14** (App Router)
- **TypeScript**
- **Tailwind CSS**
- **shadcn/ui**

### バックエンド
- **Cloudflare Workers** (API)
- **Cloudflare D1** (SQLite Database)
- **Cloudflare R2** (Object Storage - 画像保存)

### 認証
- **Google OAuth 2.0**
- **メール認証（PIN Code方式）**
  - MailChannels（Cloudflare Workers経由）
  - PIN: 8桁、有効期限10分

### デプロイ
- **Cloudflare Pages** (Frontend)
- **Cloudflare Workers** (Backend API)

---

## コスト試算

### 初期フェーズ（月1-5万PV、画像5GB以内）
- Pages: $0
- Workers: $0
- D1: $0（500MB以内）
- R2: $0（10GB以内無料）
- MailChannels: $0（100通/日以内）
- **合計: $0/月** 🎉

### 成長期（月10-50万PV）
- Pages: $0
- Workers: $5
- D1: $5
- R2: $0（10GB以内なら無料）
- MailChannels: $0（100通/日以内）
- **合計: $10/月**

---

## 機能一覧（サマリー）

### MVP機能
1. **トップページ** - GPTs一覧、検索、カテゴリフィルター、ソート
2. **GPTs詳細ページ** - 詳細情報、お気に入り、クリックカウント
3. **マイページ** - ユーザー情報、お気に入り一覧
4. **認証機能** - Google OAuth + メール認証（PIN Code）
5. **管理画面** - GPTs管理、ユーザー管理、カテゴリ管理、分析

### 認証機能
**ユーザー向け（2種類）:**
- Google OAuth 2.0
- メール認証（PIN Code方式）

**管理者向け:**
- Google OAuth 2.0のみ
- 管理者テーブルで権限チェック

### 将来実装

#### フェーズ2
- ユーザーによるGPTs投稿（承認制）
- レビュー・評価機能
- タグ機能
- 詳細検索
- CSVエクスポート機能

#### フェーズ3（有料プラン - クレジット制）
- Stripe決済統合
- プレミアムGPTsへのアクセス
- 広告非表示
- クレジット制課金
- 分析ダッシュボード

---

## 関連ドキュメント

- [システム設計詳細](./SYSTEM_DESIGN.md) - データベース、API、画面設計
- [インフラ設計](./INFRASTRUCTURE.md) - Cloudflare構成、環境変数、デプロイ
- [コーディング規約](./CODING_RULES.md) - TypeScript/React規約
- [TODO](./TODO.md) - 開発タスク管理

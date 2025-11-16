# Vite + Hono + React 移行 TODO

## ✅ 完了済み

### フェーズ0.1: プロジェクトセットアップ
### フェーズ0.2: ドキュメント移植
### フェーズ0.3: データベース設計（Cloudflare D1）
### フェーズ0.4: 型定義作成
### フェーズ0.5: バックエンドAPI実装（Hono）- 基本API
### フェーズ0.6: フロントエンド実装（React + React Router）- 基本UI
### フェーズ0.7: 認証機能実装
### フェーズ0.8: お気に入り機能実装
### フェーズ0.9: GPT詳細ページ実装
### フェーズ0.10: マイページ実装
### フェーズ0.11: 検索・フィルター機能実装
### フェーズ0.12: UI/UX改善


## 📍 現在の状態

**作業ディレクトリ**: `~/projects/gpts-directory-v2`
**ブランチ**: `vite-hono-react`
**開発サーバー**: http://localhost:5173/

**重要**: 日本語パス問題により、元のディレクトリ（マイドライブ/.../gpts-directory）から英語パス（~/projects/gpts-directory-v2）に移動しました。

---

## 🚀 次のタスク（優先順位順）

### フェーズ0.13: テスト・デバッグ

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

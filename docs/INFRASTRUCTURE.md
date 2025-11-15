# インフラストラクチャ構成書

GPTsディレクトリのインフラストラクチャ、環境設定、デプロイ手順、拡張計画に関するドキュメントです。

## 環境変数

### Cloudflare Workers (wrangler.toml + Secrets)

```toml
# wrangler.toml
name = "gpts-directory-api"
main = "src/index.ts"
compatibility_date = "2025-01-01"

[[d1_databases]]
binding = "DB"
database_name = "gpts-db"
database_id = "xxx" # wrangler d1 create で取得

[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "gpts-images"
```

```bash
# Secrets (wrangler secret put で設定)

# Google OAuth（ユーザー向け）
GOOGLE_CLIENT_ID=xxx
GOOGLE_CLIENT_SECRET=xxx
GOOGLE_REDIRECT_URI=https://yourdomain.com/api/auth/google/callback

# Google OAuth（管理者向け）
GOOGLE_ADMIN_CLIENT_ID=xxx # ユーザー向けと同じでもOK
GOOGLE_ADMIN_CLIENT_SECRET=xxx
GOOGLE_ADMIN_REDIRECT_URI=https://yourdomain.com/api/admin/auth/google/callback

# セッション暗号化キー（ランダム生成）
SESSION_SECRET=xxx

# MailChannels（メール送信）
MAILCHANNELS_API_KEY=xxx # 不要な場合もあり（Cloudflare Workers経由なら）

# 初期管理者メールアドレス
INITIAL_ADMIN_EMAIL=motaka2308@gmail.com
```

### Next.js (.env.local)

```bash
# API エンドポイント
NEXT_PUBLIC_API_URL=http://localhost:8787
# 本番: NEXT_PUBLIC_API_URL=https://api.yourdomain.com

# サイトURL
NEXT_PUBLIC_SITE_URL=http://localhost:3000
# 本番: NEXT_PUBLIC_SITE_URL=https://yourdomain.com
```

## ChatGPT/Gemini API連携（将来実装）

### ユースケース

管理者がGPTsを登録する際、以下の機能を使う：

1. **サムネイル生成**
   - DALL-E 3 or Gemini Imagen
   - プロンプト: "Create a thumbnail for a GPT named '{title}' about {description}"
   - 生成画像をR2に保存

2. **説明文の改善**
   - ChatGPT or Gemini
   - ユーザーが入力した説明文を要約・整形

### 実装イメージ

```typescript
// Workers API
POST /api/admin/gpts/generate-thumbnail
{
  "title": "コーディングアシスタント",
  "description": "プログラミングの質問に答えるGPT"
}

// DALL-E 3呼び出し
const response = await fetch('https://api.openai.com/v1/images/generations', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${env.OPENAI_API_KEY}`,
  },
  body: JSON.stringify({
    model: "dall-e-3",
    prompt: `Create a professional thumbnail image for a ChatGPT GPT named "${title}". ${description}`,
    size: "1024x1024"
  })
});

// 画像をR2に保存
const imageUrl = data.data[0].url;
const imageBlob = await fetch(imageUrl).then(r => r.blob());
const key = `thumbnails/${gptId}.png`;
await env.R2_BUCKET.put(key, imageBlob);

→ { thumbnail_url: `https://yourdomain.com/images/${key}` }
```

## デプロイ手順

### 1. Cloudflare D1データベース作成

```bash
npx wrangler d1 create gpts-db
# → Database ID取得
```

### 2. wrangler.toml設定

```toml
name = "gpts-directory-api"
main = "functions/[[path]].ts"
compatibility_date = "2024-01-01"

[[d1_databases]]
binding = "DB"
database_name = "gpts-db"
database_id = "xxx"

[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "gpts-images"
```

### 3. マイグレーション実行

```bash
npx wrangler d1 execute gpts-db --file=./migrations/001_init.sql
```

### 4. Cloudflare Pagesデプロイ

```bash
# Next.jsビルド設定
# Framework preset: Next.js
# Build command: npm run build
# Build output directory: .next

# 環境変数設定
NEXT_PUBLIC_API_URL=https://yourdomain.com
```

## 今後の拡張

### フェーズ2
- [ ] ユーザーによるGPTs投稿機能
- [ ] レビュー・評価システム
- [ ] タグ機能
- [ ] 詳細検索（複数条件）

### フェーズ3（有料プラン）
- [ ] Stripe決済統合
- [ ] プレミアムプラン機能
  - 広告非表示
  - 限定GPTsアクセス
  - API利用権限
- [ ] 分析ダッシュボード

### 技術的改善
- [ ] キャッシュ戦略（Cloudflare Cache API）
- [ ] 画像最適化（WebP変換）
- [ ] OGP画像自動生成
- [ ] サイトマップ自動生成
- [ ] RSSフィード
- [ ] PWA対応

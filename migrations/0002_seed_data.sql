-- GPTs Directory Seed Data
-- サンプルデータ投入用
-- Created: 2025-11-15

-- ========================================
-- 1. 初期管理者（motaka2308@gmail.com）
-- ========================================
INSERT INTO admins (id, email, name, google_id, avatar_url, invited_by, invited_at, is_deleted, deleted_at, created_at, updated_at) VALUES
  ('admin_001', 'motaka2308@gmail.com', '管理者', NULL, NULL, NULL, NULL, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now'));

-- ========================================
-- 2. カテゴリ
-- ========================================
INSERT INTO categories (id, name, display_order, is_deleted, deleted_at, created_at, updated_at) VALUES
  ('cat_001', 'SNS動画台本', 1, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_002', 'リライト', 2, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_003', 'note', 3, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_004', 'ブログ記事', 4, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_005', 'プログラミング', 5, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_006', 'デザイン', 6, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_007', 'マーケティング', 7, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now')),
  ('cat_008', 'ビジネス', 8, 0, NULL, strftime('%s', 'now'), strftime('%s', 'now'));

-- ========================================
-- 3. サンプルGPTs
-- ========================================
INSERT INTO gpts (id, title, description, usage_example, url, thumbnail_url, is_premium, credit_cost, favorite_count, click_count, is_deleted, deleted_at, created_at, updated_at) VALUES
  (
    'gpt_001',
    'YouTube動画台本ジェネレーター',
    'YouTube動画の台本を自動生成します。キーワードを入力するだけで、魅力的なストーリー構成とセリフを提案します。',
    '## 使い方\n\n1. 動画のテーマやキーワードを入力\n2. 動画の長さ（3分、5分、10分など）を指定\n3. ターゲット視聴者を指定\n4. 自動生成された台本を確認・編集\n\n## 使用例\n\n**入力:**\n- テーマ: プログラミング初心者向けPython入門\n- 長さ: 5分\n- ターゲット: 10代〜20代の学生\n\n**出力:**\n台本が自動生成されます。',
    'https://chat.openai.com/g/g-example001',
    '/images/default-thumbnail.png',
    0,
    NULL,
    15,
    120,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  ),
  (
    'gpt_002',
    'ブログ記事リライター Pro',
    '既存のブログ記事をSEO最適化しながらリライトします。読みやすさとキーワード密度のバランスを自動調整。',
    '## 使い方\n\n1. リライトしたい記事のテキストを貼り付け\n2. ターゲットキーワードを指定（最大3つ）\n3. 文体を選択（カジュアル/ビジネス/専門的）\n4. リライト結果を確認\n\n## ポイント\n\n- SEOキーワードを自然に配置\n- 読みやすい文章構成\n- オリジナリティを保持',
    'https://chat.openai.com/g/g-example002',
    '/images/default-thumbnail.png',
    0,
    NULL,
    28,
    95,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  ),
  (
    'gpt_003',
    'note記事アイデアジェネレーター',
    'noteで人気が出そうな記事アイデアを生成します。トレンドとニッチを組み合わせた独自の切り口を提案。',
    '## 使い方\n\n1. あなたの専門分野や興味を入力\n2. 記事のジャンルを選択（体験談/ノウハウ/エッセイなど）\n3. 10個のアイデアが生成されます\n4. 気に入ったアイデアを選んで詳細展開\n\n## 機能\n\n- トレンド分析\n- ニッチキーワード発掘\n- タイトル案自動生成',
    'https://chat.openai.com/g/g-example003',
    '/images/default-thumbnail.png',
    1,
    10,
    42,
    200,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  ),
  (
    'gpt_004',
    'コードレビューアシスタント',
    'プログラミングコードをレビューし、改善点を提案します。セキュリティ、パフォーマンス、可読性を総合的に分析。',
    '## 使い方\n\n1. レビューして欲しいコードを貼り付け\n2. 使用している言語を指定\n3. レビュー観点を選択（セキュリティ/パフォーマンス/可読性/全て）\n4. 詳細なレビュー結果を確認\n\n## 対応言語\n\n- JavaScript/TypeScript\n- Python\n- Go\n- Rust\n- その他多数',
    'https://chat.openai.com/g/g-example004',
    '/images/default-thumbnail.png',
    0,
    NULL,
    35,
    150,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  ),
  (
    'gpt_005',
    'ロゴデザインアイデア生成',
    'ブランドコンセプトに基づいたロゴデザインのアイデアを提案します。色、形、フォントの組み合わせを複数パターン生成。',
    '## 使い方\n\n1. ブランド名と業種を入力\n2. ブランドイメージを記述（3つのキーワード推奨）\n3. 好みの色やスタイルを指定\n4. 5つのロゴコンセプトが生成されます\n\n## 出力内容\n\n- ロゴのコンセプト説明\n- 推奨カラーパレット\n- フォントの提案\n- デザインのバリエーション',
    'https://chat.openai.com/g/g-example005',
    '/images/default-thumbnail.png',
    1,
    15,
    22,
    80,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  );

-- ========================================
-- 4. GPTsとカテゴリの関連付け
-- ========================================
INSERT INTO gpt_categories (gpt_id, category_id, created_at) VALUES
  ('gpt_001', 'cat_001', strftime('%s', 'now')), -- YouTube台本 → SNS動画台本
  ('gpt_002', 'cat_002', strftime('%s', 'now')), -- リライター → リライト
  ('gpt_002', 'cat_004', strftime('%s', 'now')), -- リライター → ブログ記事
  ('gpt_003', 'cat_003', strftime('%s', 'now')), -- noteアイデア → note
  ('gpt_003', 'cat_004', strftime('%s', 'now')), -- noteアイデア → ブログ記事
  ('gpt_004', 'cat_005', strftime('%s', 'now')), -- コードレビュー → プログラミング
  ('gpt_005', 'cat_006', strftime('%s', 'now')); -- ロゴデザイン → デザイン

-- ========================================
-- 5. テストユーザー
-- ========================================
INSERT INTO users (id, email, name, avatar_url, google_id, plan_type, credits_remaining, is_deleted, deleted_at, created_at, updated_at) VALUES
  (
    'user_001',
    'test@example.com',
    'テストユーザー',
    NULL,
    NULL,
    'free',
    0,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  ),
  (
    'user_002',
    'premium@example.com',
    'プレミアムユーザー',
    NULL,
    NULL,
    'premium',
    100,
    0,
    NULL,
    strftime('%s', 'now'),
    strftime('%s', 'now')
  );

-- ========================================
-- 6. サンプルお気に入り
-- ========================================
INSERT INTO favorites (id, user_id, gpt_id, created_at) VALUES
  ('fav_001', 'user_001', 'gpt_001', strftime('%s', 'now')),
  ('fav_002', 'user_001', 'gpt_003', strftime('%s', 'now')),
  ('fav_003', 'user_002', 'gpt_002', strftime('%s', 'now')),
  ('fav_004', 'user_002', 'gpt_004', strftime('%s', 'now')),
  ('fav_005', 'user_002', 'gpt_005', strftime('%s', 'now'));

-- ========================================
-- 7. サンプルクリック記録
-- ========================================
INSERT INTO clicks (id, gpt_id, user_id, clicked_at) VALUES
  ('click_001', 'gpt_001', 'user_001', strftime('%s', 'now', '-7 days')),
  ('click_002', 'gpt_001', 'user_002', strftime('%s', 'now', '-6 days')),
  ('click_003', 'gpt_002', 'user_001', strftime('%s', 'now', '-5 days')),
  ('click_004', 'gpt_003', 'user_002', strftime('%s', 'now', '-4 days')),
  ('click_005', 'gpt_004', 'user_001', strftime('%s', 'now', '-3 days')),
  ('click_006', 'gpt_005', 'user_002', strftime('%s', 'now', '-2 days')),
  ('click_007', 'gpt_001', NULL, strftime('%s', 'now', '-1 days')), -- 未ログインユーザー
  ('click_008', 'gpt_003', NULL, strftime('%s', 'now')); -- 未ログインユーザー

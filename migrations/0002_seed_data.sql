-- Seed Data for Development
-- サンプルデータ投入

-- ========================================
-- Categories (カテゴリ)
-- ========================================
INSERT INTO categories (id, name, display_order, is_deleted, created_at, updated_at) VALUES
  ('cat-1', 'ビジネス', 1, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('cat-2', 'クリエイティブ', 2, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('cat-3', 'エンジニアリング', 3, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('cat-4', '教育', 4, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('cat-5', 'エンタメ', 5, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

-- ========================================
-- GPTs (サンプルGPTs)
-- ========================================
INSERT INTO gpts (id, title, description, usage_example, url, thumbnail_url, is_premium, credit_cost, favorite_count, click_count, is_deleted, created_at, updated_at) VALUES
  ('gpt-001', 'プログラミングアシスタント', 'コーディングをサポートするGPTs', '# 使い方

1. コードを入力
2. 問題を説明
3. 解決策を取得', 'https://chat.openai.com/g/g-test1', '', 0, NULL, 150, 1200, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-002', 'ビジネスプランジェネレーター', '事業計画書を作成するGPTs', '# 使い方

1. 事業内容を入力
2. 目標を設定
3. プランを生成', 'https://chat.openai.com/g/g-test2', 'https://via.placeholder.com/300x200?text=Business', 0, NULL, 95, 850, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-003', 'デザインアドバイザー', 'デザインに関するアドバイスを提供', '# 使い方

1. デザインを投稿
2. 改善点を聞く
3. アドバイスを受け取る', 'https://chat.openai.com/g/g-test3', '', 1, 10, 75, 600, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-004', 'マーケティング戦略家', 'マーケティング施策を提案', '# 使い方

1. 商品情報を入力
2. ターゲットを設定
3. 戦略を取得', 'https://chat.openai.com/g/g-test4', 'https://via.placeholder.com/300x200?text=Marketing', 0, NULL, 120, 980, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-005', 'データ分析エキスパート', 'データ分析をサポート', '# 使い方

1. データをアップロード
2. 分析内容を指定
3. レポートを取得', 'https://chat.openai.com/g/g-test5', '', 1, 15, 200, 1500, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-006', 'ライティングヘルパー', '文章作成をサポート', '# 使い方

1. トピックを入力
2. 目的を指定
3. 文章を生成', 'https://chat.openai.com/g/g-test6', 'https://via.placeholder.com/300x200?text=Writing', 0, NULL, 88, 720, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-007', 'プレゼン資料メーカー', 'プレゼン資料を作成', '# 使い方

1. 内容を入力
2. スタイルを選択
3. 資料を生成', 'https://chat.openai.com/g/g-test7', 'https://via.placeholder.com/300x200?text=Presentation', 0, NULL, 65, 540, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-008', 'SEO最適化アシスタント', 'SEO対策をサポート', '# 使い方

1. URLを入力
2. キーワードを設定
3. 改善案を取得', 'https://chat.openai.com/g/g-test8', 'https://via.placeholder.com/300x200?text=SEO', 1, 20, 140, 1100, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-009', '英語学習サポーター', '英語学習をサポート', '# 使い方

1. 学びたい内容を入力
2. レベルを設定
3. レッスンを受ける', 'https://chat.openai.com/g/g-test9', 'https://via.placeholder.com/300x200?text=English', 0, NULL, 110, 900, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('gpt-010', 'SNS投稿アイデア', 'SNS投稿を作成', '# 使い方

1. テーマを入力
2. プラットフォームを選択
3. 投稿文を生成', 'https://chat.openai.com/g/g-test10', 'https://via.placeholder.com/300x200?text=SNS', 0, NULL, 92, 750, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

-- ========================================
-- GPT Categories (GPTsとカテゴリの紐付け)
-- ========================================
INSERT INTO gpt_categories (gpt_id, category_id, created_at) VALUES
  ('gpt-001', 'cat-3', strftime('%s', 'now') * 1000), -- プログラミングアシスタント → エンジニアリング
  ('gpt-002', 'cat-1', strftime('%s', 'now') * 1000), -- ビジネスプランジェネレーター → ビジネス
  ('gpt-003', 'cat-2', strftime('%s', 'now') * 1000), -- デザインアドバイザー → クリエイティブ
  ('gpt-004', 'cat-1', strftime('%s', 'now') * 1000), -- マーケティング戦略家 → ビジネス
  ('gpt-005', 'cat-3', strftime('%s', 'now') * 1000), -- データ分析エキスパート → エンジニアリング
  ('gpt-006', 'cat-2', strftime('%s', 'now') * 1000), -- ライティングヘルパー → クリエイティブ
  ('gpt-007', 'cat-1', strftime('%s', 'now') * 1000), -- プレゼン資料メーカー → ビジネス
  ('gpt-008', 'cat-1', strftime('%s', 'now') * 1000), -- SEO最適化アシスタント → ビジネス
  ('gpt-009', 'cat-4', strftime('%s', 'now') * 1000), -- 英語学習サポーター → 教育
  ('gpt-010', 'cat-2', strftime('%s', 'now') * 1000); -- SNS投稿アイデア → クリエイティブ

-- ========================================
-- Admins (管理者)
-- ========================================
INSERT INTO admins (id, email, name, google_id, avatar_url, invited_by, invited_at, is_deleted, created_at, updated_at) VALUES
  ('admin-1', 'admin@example.com', 'システム管理者', NULL, NULL, NULL, NULL, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

-- ========================================
-- Users (一般ユーザー)
-- ========================================
INSERT INTO users (id, email, name, avatar_url, google_id, plan_type, credits_remaining, is_deleted, created_at, updated_at) VALUES
  ('user-001', 'user1@example.com', '山田太郎', NULL, NULL, 'free', 0, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('user-002', 'user2@example.com', '佐藤花子', NULL, NULL, 'premium', 100, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('user-003', 'user3@example.com', '鈴木一郎', NULL, NULL, 'free', 0, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('user-004', 'user4@example.com', '田中美咲', NULL, NULL, 'premium', 50, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000),
  ('user-005', 'user5@example.com', '高橋健太', NULL, NULL, 'free', 0, 0, strftime('%s', 'now') * 1000, strftime('%s', 'now') * 1000);

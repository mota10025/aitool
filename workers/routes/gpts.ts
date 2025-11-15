/**
 * GPTs API Routes
 * GPTs一覧・詳細取得API
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../types/env';
import { query, queryOne, calculatePagination } from '../lib/db';
import { getUserFromSession } from '../lib/auth';
import type { GPT, Category } from '../../app/types/database';
import type { GPTListItem, GPTDetail, SortOption } from '../../app/types/gpt';

const app = new Hono<{ Bindings: Env }>();
const SESSION_COOKIE_NAME = 'session_token';

/**
 * GET /api/gpts
 * GPTs一覧取得
 */
app.get('/', async (c) => {
  const db = c.env.DB;

  // クエリパラメータ取得
  const searchQuery = c.req.query('search') || '';
  const categories = c.req.query('categories')?.split(',').filter(Boolean) || [];
  const sort = (c.req.query('sort') as SortOption) || 'favorites';
  const page = parseInt(c.req.query('page') || '1', 10);
  const limit = parseInt(c.req.query('limit') || '20', 10);
  const isPremium = c.req.query('is_premium');

  // ソート条件
  const sortMap: Record<SortOption, string> = {
    favorites: 'g.favorite_count DESC',
    clicks: 'g.click_count DESC',
    newest: 'g.created_at DESC',
    title: 'g.title ASC',
  };
  const orderBy = sortMap[sort] || sortMap.favorites;

  // WHERE条件構築
  const conditions: string[] = ['g.is_deleted = 0'];
  const params: unknown[] = [];

  if (searchQuery) {
    conditions.push('(g.title LIKE ? OR g.description LIKE ?)');
    const searchPattern = `%${searchQuery}%`;
    params.push(searchPattern, searchPattern);
  }

  if (isPremium !== undefined) {
    conditions.push('g.is_premium = ?');
    params.push(isPremium === 'true' ? 1 : 0);
  }

  if (categories.length > 0) {
    const placeholders = categories.map(() => '?').join(',');
    conditions.push(`g.id IN (
      SELECT gc.gpt_id FROM gpt_categories gc
      INNER JOIN categories c ON gc.category_id = c.id
      WHERE c.name IN (${placeholders}) AND c.is_deleted = 0
    )`);
    params.push(...categories);
  }

  const whereClause = conditions.join(' AND ');

  // 総件数取得
  const countResult = await queryOne<{ count: number }>(
    db,
    `SELECT COUNT(*) as count FROM gpts g WHERE ${whereClause}`,
    params
  );
  const total = countResult?.count || 0;

  // ページネーション計算
  const pagination = calculatePagination(total, page, limit);

  // GPTs取得
  const gpts = await query<GPT>(
    db,
    `SELECT * FROM gpts g
     WHERE ${whereClause}
     ORDER BY ${orderBy}
     LIMIT ? OFFSET ?`,
    [...params, limit, pagination.offset]
  );

  // 各GPTのカテゴリ取得
  const gptsWithCategories: GPTListItem[] = await Promise.all(
    gpts.map(async (gpt) => {
      const categories = await query<Category>(
        db,
        `SELECT c.* FROM categories c
         INNER JOIN gpt_categories gc ON c.id = gc.category_id
         WHERE gc.gpt_id = ? AND c.is_deleted = 0
         ORDER BY c.display_order`,
        [gpt.id]
      );

      return {
        id: gpt.id,
        title: gpt.title,
        description: gpt.description,
        url: gpt.url,
        thumbnail_url: gpt.thumbnail_url,
        is_premium: gpt.is_premium === 1,
        credit_cost: gpt.credit_cost,
        favorite_count: gpt.favorite_count,
        click_count: gpt.click_count,
        categories: categories.map((cat) => ({
          id: cat.id,
          name: cat.name,
        })),
        created_at: gpt.created_at,
      };
    })
  );

  return c.json({
    gpts: gptsWithCategories,
    pagination: {
      total: pagination.total,
      page: pagination.page,
      limit: pagination.limit,
      total_pages: pagination.total_pages,
    },
  });
});

/**
 * GET /api/gpts/:id
 * GPT詳細取得
 */
app.get('/:id', async (c) => {
  const db = c.env.DB;
  const gptId = c.req.param('id');

  // GPT取得
  const gpt = await queryOne<GPT>(
    db,
    'SELECT * FROM gpts WHERE id = ? AND is_deleted = 0',
    [gptId]
  );

  if (!gpt) {
    return c.json({ error: 'GPT not found' }, 404);
  }

  // カテゴリ取得
  const categories = await query<Category>(
    db,
    `SELECT c.* FROM categories c
     INNER JOIN gpt_categories gc ON c.id = gc.category_id
     WHERE gc.gpt_id = ? AND c.is_deleted = 0
     ORDER BY c.display_order`,
    [gptId]
  );

  // お気に入り状態チェック
  let is_favorited = false;
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

  if (sessionToken) {
    const user = await getUserFromSession(db, sessionToken);
    if (user) {
      const favorite = await queryOne(
        db,
        'SELECT id FROM favorites WHERE user_id = ? AND gpt_id = ?',
        [user.id, gptId]
      );
      is_favorited = !!favorite;
    }
  }

  const gptDetail: GPTDetail = {
    id: gpt.id,
    title: gpt.title,
    description: gpt.description,
    usage_example: gpt.usage_example,
    url: gpt.url,
    thumbnail_url: gpt.thumbnail_url,
    is_premium: gpt.is_premium === 1,
    credit_cost: gpt.credit_cost,
    favorite_count: gpt.favorite_count,
    click_count: gpt.click_count,
    categories: categories.map((cat) => ({
      id: cat.id,
      name: cat.name,
    })),
    created_at: gpt.created_at,
  };

  return c.json({
    gpt: gptDetail,
    is_favorited,
  });
});

/**
 * POST /api/gpts/:id/click
 * クリック記録
 */
app.post('/:id/click', async (c) => {
  const db = c.env.DB;
  const gptId = c.req.param('id');

  // GPT存在確認
  const gpt = await queryOne<GPT>(
    db,
    'SELECT id FROM gpts WHERE id = ? AND is_deleted = 0',
    [gptId]
  );

  if (!gpt) {
    return c.json({ error: 'GPT not found' }, 404);
  }

  // クリック記録を追加（未ログインユーザーはuser_id = null）
  const clickId = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);

  await db
    .prepare(
      'INSERT INTO clicks (id, gpt_id, user_id, clicked_at) VALUES (?, ?, ?, ?)'
    )
    .bind(clickId, gptId, null, now)
    .run();

  // click_count を更新
  await db
    .prepare('UPDATE gpts SET click_count = click_count + 1 WHERE id = ?')
    .bind(gptId)
    .run();

  return c.json({ success: true });
});

export default app;

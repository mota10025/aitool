/**
 * Admin GPTs API Routes
 * GPTs管理CRUD API
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../../types/env';
import { query, queryOne, execute } from '../../lib/db';
import { getAdminFromSession } from '../../lib/auth';
import type { GPT } from '../../../app/types/database';

const app = new Hono<{ Bindings: Env }>();
const SESSION_COOKIE_NAME = 'session_token';

/**
 * 管理者認証ミドルウェア
 */
async function requireAdmin(c: any, next: () => Promise<void>) {
  // 開発モードでは認証をスキップ
  if (c.env.DEV_MODE === 'true') {
    c.set('admin', { id: 'dev-admin', email: 'dev@example.com' });
    return await next();
  }

  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!sessionToken) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const admin = await getAdminFromSession(c.env.DB, sessionToken);
  if (!admin) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  c.set('admin', admin);
  return await next();
}

// 全ルートに管理者認証を適用
app.use('*', requireAdmin);

/**
 * GET /api/admin/gpts
 * GPTs一覧取得（管理用）
 */
app.get('/', async (c) => {
  const db = c.env.DB;

  // クエリパラメータ
  const search = c.req.query('search') || '';
  const status = c.req.query('status'); // all, published, draft, deleted
  const page = parseInt(c.req.query('page') || '1', 10);
  const limit = parseInt(c.req.query('limit') || '50', 10);

  // WHERE条件構築
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) {
    conditions.push('(g.title LIKE ? OR g.description LIKE ?)');
    const searchPattern = `%${search}%`;
    params.push(searchPattern, searchPattern);
  }

  if (status === 'deleted') {
    conditions.push('g.is_deleted = 1');
  } else if (status === 'published') {
    conditions.push('g.is_deleted = 0 AND g.is_premium = 0');
  } else if (status === 'draft') {
    conditions.push('g.is_deleted = 0 AND g.is_premium = 1');
  } else {
    // all: すべて表示
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // 件数取得
  const countQuery = `SELECT COUNT(*) as total FROM gpts g ${whereClause}`;
  const countResult = await queryOne<{ total: number }>(db, countQuery, params);
  const total = countResult?.total || 0;

  // データ取得
  const offset = (page - 1) * limit;
  const dataQuery = `
    SELECT
      g.id,
      g.title,
      g.description,
      g.usage_example,
      g.url,
      g.thumbnail_url,
      g.is_premium,
      g.credit_cost,
      g.favorite_count,
      g.click_count,
      g.is_deleted,
      g.deleted_at,
      g.created_at,
      g.updated_at,
      GROUP_CONCAT(c.name) as category_names
    FROM gpts g
    LEFT JOIN gpt_categories gc ON g.id = gc.gpt_id
    LEFT JOIN categories c ON gc.category_id = c.id
    ${whereClause}
    GROUP BY g.id, g.title, g.description, g.usage_example, g.url, g.thumbnail_url,
             g.is_premium, g.credit_cost, g.favorite_count, g.click_count,
             g.is_deleted, g.deleted_at, g.created_at, g.updated_at
    ORDER BY g.created_at DESC
    LIMIT ? OFFSET ?
  `;
  const gpts = await query<GPT & { category_names: string }>(
    db,
    dataQuery,
    [...params, limit, offset]
  );

  return c.json({
    gpts: gpts.map((gpt) => ({
      ...gpt,
      categories: gpt.category_names ? gpt.category_names.split(',') : [],
    })),
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
});

/**
 * GET /api/admin/gpts/:id
 * GPT詳細取得（管理用）
 */
app.get('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');

  // GPT取得
  const gpt = await queryOne<GPT>(
    db,
    'SELECT * FROM gpts WHERE id = ?',
    [id]
  );

  if (!gpt) {
    return c.json({ error: 'GPT not found' }, 404);
  }

  // カテゴリ取得
  const categories = await query<{ id: string; name: string }>(
    db,
    `SELECT c.id, c.name
     FROM categories c
     INNER JOIN gpt_categories gc ON c.id = gc.category_id
     WHERE gc.gpt_id = ?`,
    [id]
  );

  return c.json({
    ...gpt,
    categories: categories.map((cat) => cat.id),
  });
});

/**
 * POST /api/admin/gpts
 * GPT新規作成
 */
app.post('/', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const body = await c.req.json();

  const {
    title,
    description,
    url,
    thumbnail_url,
    usage_example = '',
    categories = [],
    is_premium = false,
    credit_cost = null,
  } = body;

  // バリデーション
  if (!title || !description || !url) {
    return c.json({ error: 'Missing required fields' }, 400);
  }

  if (is_premium && (credit_cost === null || credit_cost < 1)) {
    return c.json({ error: '有料プランの場合、クレジット消費数は1以上を設定してください' }, 400);
  }

  if (!is_premium && credit_cost !== 0 && credit_cost !== null) {
    return c.json({ error: '無料プランの場合、クレジット消費数は0にしてください' }, 400);
  }

  console.log('[GPT Create] Received data:', { title, categories, is_premium, credit_cost });

  // GPT作成
  const gptId = crypto.randomUUID();
  const now = new Date().toISOString();
  await execute(
    db,
    `INSERT INTO gpts (
      id, title, description, usage_example, url, thumbnail_url,
      is_premium, credit_cost, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [gptId, title, description, usage_example, url, thumbnail_url || '', is_premium ? 1 : 0, credit_cost, now, now]
  );
  console.log('[GPT Create] Created GPT with ID:', gptId);

  // カテゴリ紐付け
  if (categories.length > 0) {
    console.log('[GPT Create] Adding categories:', categories);
    const categoryCreatedAt = Date.now();
    for (const categoryId of categories) {
      console.log('[GPT Create] Inserting category:', categoryId);
      await execute(
        db,
        'INSERT INTO gpt_categories (gpt_id, category_id, created_at) VALUES (?, ?, ?)',
        [gptId, categoryId, categoryCreatedAt]
      );
    }
  }

  return c.json({ id: gptId, message: 'GPT created successfully' }, 201);
});

/**
 * PUT /api/admin/gpts/:id
 * GPT更新
 */
app.put('/:id', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');
  const body = await c.req.json();

  const {
    title,
    description,
    url,
    thumbnail_url,
    usage_example = '',
    categories = [],
    is_premium = false,
    credit_cost = null,
  } = body;

  // バリデーション
  if (is_premium && (credit_cost === null || credit_cost < 1)) {
    return c.json({ error: '有料プランの場合、クレジット消費数は1以上を設定してください' }, 400);
  }

  if (!is_premium && credit_cost !== 0 && credit_cost !== null) {
    return c.json({ error: '無料プランの場合、クレジット消費数は0にしてください' }, 400);
  }

  // GPT存在確認
  const existingGpt = await queryOne<GPT>(
    db,
    'SELECT * FROM gpts WHERE id = ?',
    [id]
  );

  if (!existingGpt) {
    return c.json({ error: 'GPT not found' }, 404);
  }

  // GPT更新
  const now = new Date().toISOString();
  await execute(
    db,
    `UPDATE gpts SET
      title = ?,
      description = ?,
      usage_example = ?,
      url = ?,
      thumbnail_url = ?,
      is_premium = ?,
      credit_cost = ?,
      updated_at = ?
    WHERE id = ?`,
    [title, description, usage_example, url, thumbnail_url || '', is_premium ? 1 : 0, credit_cost, now, id]
  );

  // カテゴリ紐付け更新
  await execute(db, 'DELETE FROM gpt_categories WHERE gpt_id = ?', [id]);
  if (categories.length > 0) {
    const categoryCreatedAt = Date.now();
    for (const categoryId of categories) {
      await execute(
        db,
        'INSERT INTO gpt_categories (gpt_id, category_id, created_at) VALUES (?, ?, ?)',
        [id, categoryId, categoryCreatedAt]
      );
    }
  }

  return c.json({ message: 'GPT updated successfully' });
});

/**
 * DELETE /api/admin/gpts/:id
 * GPT削除（論理削除）
 */
app.delete('/:id', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');

  // GPT存在確認
  const existingGpt = await queryOne<GPT>(
    db,
    'SELECT * FROM gpts WHERE id = ?',
    [id]
  );

  if (!existingGpt) {
    return c.json({ error: 'GPT not found' }, 404);
  }

  // 論理削除
  const now = new Date().toISOString();
  await execute(
    db,
    'UPDATE gpts SET is_deleted = 1, updated_at = ? WHERE id = ?',
    [now, id]
  );

  return c.json({ message: 'GPT deleted successfully' });
});

/**
 * POST /api/admin/gpts/:id/restore
 * GPT復活（削除取り消し）
 */
app.post('/:id/restore', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');

  // GPT存在確認
  const existingGpt = await queryOne<GPT>(
    db,
    'SELECT * FROM gpts WHERE id = ?',
    [id]
  );

  if (!existingGpt) {
    return c.json({ error: 'GPT not found' }, 404);
  }

  // 削除フラグ解除
  const now = new Date().toISOString();
  await execute(
    db,
    'UPDATE gpts SET is_deleted = 0, updated_at = ? WHERE id = ?',
    [now, id]
  );

  return c.json({ message: 'GPT restored successfully' });
});

export default app;

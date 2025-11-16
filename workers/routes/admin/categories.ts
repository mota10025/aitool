/**
 * Admin Categories API Routes
 * カテゴリ管理CRUD API
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../../types/env';
import { query, queryOne, execute } from '../../lib/db';
import { getAdminFromSession } from '../../lib/auth';
import type { Category } from '../../../app/types/database';

const app = new Hono<{ Bindings: Env }>();
const SESSION_COOKIE_NAME = 'session_token';

/**
 * 管理者認証ミドルウェア
 */
async function requireAdmin(c: any, next: () => Promise<void>) {
  // 開発モードでは認証をスキップ
  if (c.env.DEV_MODE === 'true') {
    c.set('admin', { id: 'dev-admin', email: 'dev@example.com' });
    await next();
    return;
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
  await next();
}

// 全ルートに管理者認証を適用
app.use('*', requireAdmin);

/**
 * GET /api/admin/categories
 * カテゴリ一覧取得（管理用）
 */
app.get('/', async (c) => {
  const db = c.env.DB;

  const categories = await query<Category & { gpt_count: number }>(
    db,
    `SELECT
      c.*,
      COUNT(gc.gpt_id) as gpt_count
    FROM categories c
    LEFT JOIN gpt_categories gc ON c.id = gc.category_id
    WHERE c.is_deleted = 0
    GROUP BY c.id
    ORDER BY c.display_order ASC, c.name ASC`
  );

  return c.json({ categories });
});

/**
 * GET /api/admin/categories/:id
 * カテゴリ詳細取得
 */
app.get('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');

  const category = await queryOne<Category>(
    db,
    'SELECT * FROM categories WHERE id = ?',
    [id]
  );

  if (!category) {
    return c.json({ error: 'Category not found' }, 404);
  }

  return c.json(category);
});

/**
 * POST /api/admin/categories
 * カテゴリ新規作成
 */
app.post('/', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const body = await c.req.json();

  const {
    name,
    display_order = 0,
  } = body;

  // バリデーション
  if (!name) {
    return c.json({ error: 'Missing required fields' }, 400);
  }

  // 名前重複チェック
  const existingCategory = await queryOne<Category>(
    db,
    'SELECT * FROM categories WHERE name = ? AND is_deleted = 0',
    [name]
  );

  if (existingCategory) {
    return c.json({ error: 'Category name already exists' }, 409);
  }

  // カテゴリ作成
  const categoryId = crypto.randomUUID();
  const now = Date.now();
  await execute(
    db,
    `INSERT INTO categories (
      id, name, display_order, is_deleted, created_at, updated_at
    ) VALUES (?, ?, ?, 0, ?, ?)`,
    [categoryId, name, display_order, now, now]
  );

  return c.json({ id: categoryId, message: 'Category created successfully' }, 201);
});

/**
 * PUT /api/admin/categories/:id
 * カテゴリ更新
 */
app.put('/:id', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');
  const body = await c.req.json();

  const {
    name,
    display_order = 0,
  } = body;

  // カテゴリ存在確認
  const existingCategory = await queryOne<Category>(
    db,
    'SELECT * FROM categories WHERE id = ? AND is_deleted = 0',
    [id]
  );

  if (!existingCategory) {
    return c.json({ error: 'Category not found' }, 404);
  }

  // 名前重複チェック（自分以外）
  const duplicateCategory = await queryOne<Category>(
    db,
    'SELECT * FROM categories WHERE name = ? AND id != ? AND is_deleted = 0',
    [name, id]
  );

  if (duplicateCategory) {
    return c.json({ error: 'Category name already exists' }, 409);
  }

  // カテゴリ更新
  const now = Date.now();
  await execute(
    db,
    `UPDATE categories SET
      name = ?,
      display_order = ?,
      updated_at = ?
    WHERE id = ?`,
    [name, display_order, now, id]
  );

  return c.json({ message: 'Category updated successfully' });
});

/**
 * DELETE /api/admin/categories/:id
 * カテゴリ削除（論理削除）
 */
app.delete('/:id', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');

  // カテゴリ存在確認
  const existingCategory = await queryOne<Category>(
    db,
    'SELECT * FROM categories WHERE id = ? AND is_deleted = 0',
    [id]
  );

  if (!existingCategory) {
    return c.json({ error: 'Category not found' }, 404);
  }

  // カテゴリに紐付いているGPTsがあるかチェック
  const gptCategories = await query<{ gpt_id: string }>(
    db,
    'SELECT gpt_id FROM gpt_categories WHERE category_id = ?',
    [id]
  );

  if (gptCategories.length > 0) {
    return c.json(
      { error: 'カテゴリに紐づいているGPTsがあるため削除できません' },
      400
    );
  }

  // カテゴリ削除（論理削除）
  const now = Date.now();
  await execute(
    db,
    'UPDATE categories SET is_deleted = 1, deleted_at = ? WHERE id = ?',
    [now, id]
  );

  return c.json({ message: 'Category deleted successfully' });
});

export default app;

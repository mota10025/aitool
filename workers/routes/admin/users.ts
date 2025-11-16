/**
 * Admin Users API Routes
 * ユーザー管理API
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../../types/env';
import { query, queryOne, execute } from '../../lib/db';
import { getAdminFromSession } from '../../lib/auth';
import type { User } from '../../../app/types/database';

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
 * GET /api/admin/users
 * ユーザー一覧取得
 */
app.get('/', async (c) => {
  const db = c.env.DB;

  // クエリパラメータ
  const search = c.req.query('search') || '';
  const plan = c.req.query('plan'); // all, free, premium
  const status = c.req.query('status'); // all, active, deleted
  const page = parseInt(c.req.query('page') || '1', 10);
  const limit = parseInt(c.req.query('limit') || '100', 10);

  // WHERE条件構築
  const conditions: string[] = [];
  const params: unknown[] = [];

  if (search) {
    conditions.push('(u.name LIKE ? OR u.email LIKE ?)');
    const searchPattern = `%${search}%`;
    params.push(searchPattern, searchPattern);
  }

  if (plan === 'premium') {
    conditions.push('u.plan_type = ?');
    params.push('premium');
  } else if (plan === 'free') {
    conditions.push('u.plan_type = ?');
    params.push('free');
  }

  if (status === 'deleted') {
    conditions.push('u.deleted_at IS NOT NULL');
  } else if (status === 'active') {
    conditions.push('u.deleted_at IS NULL');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  // 件数取得
  const countQuery = `SELECT COUNT(*) as total FROM users u ${whereClause}`;
  const countResult = await queryOne<{ total: number }>(db, countQuery, params);
  const total = countResult?.total || 0;

  // データ取得
  const offset = (page - 1) * limit;
  const dataQuery = `
    SELECT
      u.id,
      u.email,
      u.name,
      u.avatar_url,
      u.google_id,
      u.plan_type,
      u.credits_remaining,
      u.is_deleted,
      u.deleted_at,
      u.created_at,
      u.updated_at,
      COUNT(DISTINCT f.id) as favorite_count,
      COUNT(DISTINCT c.id) as click_count
    FROM users u
    LEFT JOIN favorites f ON u.id = f.user_id
    LEFT JOIN clicks c ON u.id = c.user_id
    ${whereClause}
    GROUP BY u.id, u.email, u.name, u.avatar_url, u.google_id, u.plan_type,
             u.credits_remaining, u.is_deleted, u.deleted_at, u.created_at, u.updated_at
    ORDER BY u.created_at DESC
    LIMIT ? OFFSET ?
  `;
  const users = await query<User & { favorite_count: number; click_count: number }>(
    db,
    dataQuery,
    [...params, limit, offset]
  );

  // システム管理者も取得
  const admins = await query<{
    id: string;
    email: string;
    name: string;
    avatar_url: string | null;
    created_at: number;
    is_admin: boolean;
  }>(
    db,
    `SELECT
      id,
      email,
      name,
      avatar_url,
      created_at,
      1 as is_admin
    FROM admins
    WHERE is_deleted = 0
    ORDER BY created_at ASC`
  );

  // adminsをユーザーリストに統合（先頭に追加）
  const allUsers = [
    ...admins.map(admin => ({
      ...admin,
      google_id: null,
      plan_type: 'admin',
      credits_remaining: 0,
      is_deleted: 0,
      deleted_at: null,
      updated_at: admin.created_at,
      favorite_count: 0,
      click_count: 0,
      is_admin: true,
    })),
    ...users.map(user => ({ ...user, is_admin: false })),
  ];

  return c.json({
    users: allUsers,
    pagination: {
      total: total + admins.length,
      page,
      limit,
      totalPages: Math.ceil((total + admins.length) / limit),
    },
  });
});

/**
 * GET /api/admin/users/:id
 * ユーザー詳細取得
 */
app.get('/:id', async (c) => {
  const db = c.env.DB;
  const id = c.req.param('id');

  const user = await queryOne<User>(
    db,
    'SELECT * FROM users WHERE id = ?',
    [id]
  );

  if (!user) {
    return c.json({ error: 'User not found' }, 404);
  }

  // お気に入りGPTs取得
  const favorites = await query<{ gpt_id: number; title: string }>(
    db,
    `SELECT g.id as gpt_id, g.title
     FROM favorites f
     INNER JOIN gpts g ON f.gpt_id = g.id
     WHERE f.user_id = ?
     ORDER BY f.created_at DESC
     LIMIT 20`,
    [id]
  );

  // クリック履歴取得
  const clicks = await query<{ gpt_id: number; title: string; clicked_at: string }>(
    db,
    `SELECT g.id as gpt_id, g.title, cl.clicked_at
     FROM clicks cl
     INNER JOIN gpts g ON cl.gpt_id = g.id
     WHERE cl.user_id = ?
     ORDER BY cl.clicked_at DESC
     LIMIT 20`,
    [id]
  );

  return c.json({
    ...user,
    favorites,
    clicks,
  });
});

/**
 * PUT /api/admin/users/:id
 * ユーザー情報更新（管理者向け）
 */
app.put('/:id', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');
  const body = await c.req.json();

  const {
    plan_type,
  } = body;

  // ユーザー存在確認
  const existingUser = await queryOne<User>(
    db,
    'SELECT * FROM users WHERE id = ?',
    [id]
  );

  if (!existingUser) {
    return c.json({ error: 'User not found' }, 404);
  }

  // ユーザー更新
  const now = Date.now();
  await execute(
    db,
    `UPDATE users SET
      plan_type = ?,
      updated_at = ?
    WHERE id = ?`,
    [plan_type, now, id]
  );

  return c.json({ message: 'User updated successfully' });
});

/**
 * DELETE /api/admin/users/:id
 * ユーザー削除（論理削除）
 */
app.delete('/:id', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');

  // ユーザー存在確認
  const existingUser = await queryOne<User>(
    db,
    'SELECT * FROM users WHERE id = ?',
    [id]
  );

  if (!existingUser) {
    return c.json({ error: 'User not found' }, 404);
  }

  // 論理削除
  const now = new Date().toISOString();
  await execute(
    db,
    'UPDATE users SET deleted_at = ?, updated_at = ? WHERE id = ?',
    [now, now, id]
  );

  return c.json({ message: 'User deleted successfully' });
});

/**
 * POST /api/admin/users/:id/restore
 * ユーザー復活（削除取り消し）
 */
app.post('/:id/restore', async (c) => {
  const db = c.env.DB;
  const admin = c.get('admin');
  const id = c.req.param('id');

  // ユーザー存在確認
  const existingUser = await queryOne<User>(
    db,
    'SELECT * FROM users WHERE id = ?',
    [id]
  );

  if (!existingUser) {
    return c.json({ error: 'User not found' }, 404);
  }

  // 削除フラグ解除
  const now = new Date().toISOString();
  await execute(
    db,
    'UPDATE users SET deleted_at = NULL, updated_at = ? WHERE id = ?',
    [now, id]
  );

  return c.json({ message: 'User restored successfully' });
});

export default app;

/**
 * Admin Analytics API Routes
 * 分析データAPI
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../../types/env';
import { query, queryOne } from '../../lib/db';
import { getAdminFromSession } from '../../lib/auth';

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
 * GET /api/admin/analytics/overview
 * ダッシュボード概要統計
 */
app.get('/overview', async (c) => {
  const db = c.env.DB;

  // 総GPTs数
  const totalGptsResult = await queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM gpts WHERE is_deleted = 0'
  );
  const totalGpts = totalGptsResult?.count || 0;

  // 総ユーザー数
  const totalUsersResult = await queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM users WHERE is_deleted = 0'
  );
  const totalUsers = totalUsersResult?.count || 0;

  // 総カテゴリ数
  const totalCategoriesResult = await queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM categories'
  );
  const totalCategories = totalCategoriesResult?.count || 0;

  // 総クリック数
  const totalClicksResult = await queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM clicks'
  );
  const totalClicks = totalClicksResult?.count || 0;

  // 総お気に入り数
  const totalFavoritesResult = await queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM favorites'
  );
  const totalFavorites = totalFavoritesResult?.count || 0;

  // プレミアムユーザー数
  const premiumUsersResult = await queryOne<{ count: number }>(
    db,
    "SELECT COUNT(*) as count FROM users WHERE plan_type = 'premium' AND is_deleted = 0"
  );
  const premiumUsers = premiumUsersResult?.count || 0;

  return c.json({
    totalGpts,
    totalUsers,
    totalCategories,
    totalClicks,
    totalFavorites,
    premiumUsers,
  });
});

/**
 * GET /api/admin/analytics/gpts
 * GPTs分析データ
 */
app.get('/gpts', async (c) => {
  const db = c.env.DB;
  const sortBy = c.req.query('sort') || 'clicks'; // clicks, favorites
  const excludeDeleted = c.req.query('excludeDeleted') === 'true';
  const period = c.req.query('period') || 'all'; // all, 7days, 30days, 90days

  // ソート条件
  const orderByClause = sortBy === 'favorites'
    ? 'g.favorite_count DESC'
    : 'g.click_count DESC';

  // WHERE条件構築
  const conditions: string[] = [];
  const params: unknown[] = [];

  // 削除済み除外
  if (excludeDeleted) {
    conditions.push('g.is_deleted = 0');
  }

  // 期間フィルター（作成日ベース）
  if (period !== 'all') {
    const daysAgo = new Date();
    if (period === '7days') {
      daysAgo.setDate(daysAgo.getDate() - 7);
    } else if (period === '30days') {
      daysAgo.setDate(daysAgo.getDate() - 30);
    } else if (period === '90days') {
      daysAgo.setDate(daysAgo.getDate() - 90);
    }
    conditions.push('g.created_at >= ?');
    params.push(daysAgo.toISOString());
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const topGpts = await query<{
    id: number;
    title: string;
    click_count: number;
    favorite_count: number;
    is_deleted: number;
    created_at: string;
  }>(
    db,
    `SELECT
      g.id,
      g.title,
      g.click_count,
      g.favorite_count,
      g.is_deleted,
      g.created_at
    FROM gpts g
    ${whereClause}
    ORDER BY ${orderByClause}`,
    params
  );

  return c.json({ gpts: topGpts });
});

/**
 * GET /api/admin/analytics/categories
 * カテゴリ別統計
 */
app.get('/categories', async (c) => {
  const db = c.env.DB;

  const categoryStats = await query<{
    id: number;
    name: string;
    gpt_count: number;
    total_clicks: number;
    total_favorites: number;
  }>(
    db,
    `SELECT
      c.id,
      c.name,
      COUNT(DISTINCT gc.gpt_id) as gpt_count,
      COALESCE(SUM(g.click_count), 0) as total_clicks,
      COALESCE(SUM(g.favorite_count), 0) as total_favorites
    FROM categories c
    LEFT JOIN gpt_categories gc ON c.id = gc.category_id
    LEFT JOIN gpts g ON gc.gpt_id = g.id AND g.is_deleted = 0
    GROUP BY c.id, c.name
    ORDER BY gpt_count DESC`
  );

  return c.json({ categories: categoryStats });
});

/**
 * GET /api/admin/analytics/users
 * ユーザー統計
 */
app.get('/users', async (c) => {
  const db = c.env.DB;

  // 新規ユーザー数（過去30日）
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  const thirtyDaysAgoISO = thirtyDaysAgo.toISOString();

  const newUsersResult = await queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM users WHERE created_at >= ? AND is_deleted = 0',
    [thirtyDaysAgoISO]
  );
  const newUsers = newUsersResult?.count || 0;

  // アクティブユーザー数（過去30日にお気に入りまたはクリックしたユーザー）
  const activeUsersResult = await queryOne<{ count: number }>(
    db,
    `SELECT COUNT(DISTINCT user_id) as count FROM (
      SELECT user_id FROM favorites WHERE created_at >= ?
      UNION
      SELECT user_id FROM clicks WHERE created_at >= ?
    )`,
    [thirtyDaysAgoISO, thirtyDaysAgoISO]
  );
  const activeUsers = activeUsersResult?.count || 0;

  // プラン別ユーザー数
  const planStats = await query<{ plan: string; count: number }>(
    db,
    `SELECT
      plan_type as plan,
      COUNT(*) as count
    FROM users
    WHERE is_deleted = 0
    GROUP BY plan_type`
  );

  return c.json({
    newUsers,
    activeUsers,
    planStats,
  });
});

/**
 * GET /api/admin/analytics/activity
 * アクティビティ統計（日別）
 */
app.get('/activity', async (c) => {
  const db = c.env.DB;
  const days = parseInt(c.req.query('days') || '30', 10);

  const daysAgo = new Date();
  daysAgo.setDate(daysAgo.getDate() - days);
  const daysAgoISO = daysAgo.toISOString();

  // 日別クリック数
  const clicksByDay = await query<{ date: string; count: number }>(
    db,
    `SELECT
      DATE(created_at) as date,
      COUNT(*) as count
    FROM clicks
    WHERE created_at >= ?
    GROUP BY DATE(created_at)
    ORDER BY date ASC`,
    [daysAgoISO]
  );

  // 日別お気に入り数
  const favoritesByDay = await query<{ date: string; count: number }>(
    db,
    `SELECT
      DATE(created_at) as date,
      COUNT(*) as count
    FROM favorites
    WHERE created_at >= ?
    GROUP BY DATE(created_at)
    ORDER BY date ASC`,
    [daysAgoISO]
  );

  // 日別新規ユーザー数
  const usersByDay = await query<{ date: string; count: number }>(
    db,
    `SELECT
      DATE(created_at) as date,
      COUNT(*) as count
    FROM users
    WHERE created_at >= ? AND is_deleted = 0
    GROUP BY DATE(created_at)
    ORDER BY date ASC`,
    [daysAgoISO]
  );

  return c.json({
    clicks: clicksByDay,
    favorites: favoritesByDay,
    users: usersByDay,
  });
});

export default app;

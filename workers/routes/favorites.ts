/**
 * Favorites API Routes
 * お気に入り関連のAPIエンドポイント
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../types/env';
import { getUserFromSession } from '../lib/auth';

const app = new Hono<{ Bindings: Env }>();

const SESSION_COOKIE_NAME = 'session_token';

/**
 * POST /api/favorites
 * お気に入り追加
 */
app.post('/', async (c) => {
  try {
    const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

    if (!sessionToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const db = c.env.DB;
    const user = await getUserFromSession(db, sessionToken);

    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const body = await c.req.json<{ gpt_id: string }>();
    const { gpt_id } = body;

    if (!gpt_id) {
      return c.json({ error: 'gpt_id is required' }, 400);
    }

    // GPTsが存在するか確認
    const gpt = await db
      .prepare('SELECT * FROM gpts WHERE id = ? AND is_deleted = 0')
      .bind(gpt_id)
      .first();

    if (!gpt) {
      return c.json({ error: 'GPT not found' }, 404);
    }

    // 既にお気に入り登録されているか確認
    const existing = await db
      .prepare('SELECT * FROM favorites WHERE user_id = ? AND gpt_id = ?')
      .bind(user.id, gpt_id)
      .first();

    if (existing) {
      return c.json({ error: 'Already favorited' }, 409);
    }

    // お気に入り追加
    const favoriteId = crypto.randomUUID();
    const now = Math.floor(Date.now() / 1000);

    await db
      .prepare('INSERT INTO favorites (id, user_id, gpt_id, created_at) VALUES (?, ?, ?, ?)')
      .bind(favoriteId, user.id, gpt_id, now)
      .run();

    // GPTsのfavorite_countをインクリメント
    await db
      .prepare('UPDATE gpts SET favorite_count = favorite_count + 1 WHERE id = ?')
      .bind(gpt_id)
      .run();

    // 新しいfavorite_countを取得
    const updatedGpt = await db
      .prepare('SELECT favorite_count FROM gpts WHERE id = ?')
      .bind(gpt_id)
      .first<{ favorite_count: number }>();

    return c.json({
      success: true,
      new_favorite_count: updatedGpt?.favorite_count || 0,
    });
  } catch (error) {
    console.error('Add favorite error:', error);
    return c.json({ error: 'Failed to add favorite' }, 500);
  }
});

/**
 * DELETE /api/favorites
 * お気に入り削除
 */
app.delete('/', async (c) => {
  try {
    const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

    if (!sessionToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const db = c.env.DB;
    const user = await getUserFromSession(db, sessionToken);

    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const body = await c.req.json<{ gpt_id: string }>();
    const { gpt_id } = body;

    if (!gpt_id) {
      return c.json({ error: 'gpt_id is required' }, 400);
    }

    // お気に入りが存在するか確認
    const existing = await db
      .prepare('SELECT * FROM favorites WHERE user_id = ? AND gpt_id = ?')
      .bind(user.id, gpt_id)
      .first();

    if (!existing) {
      return c.json({ error: 'Favorite not found' }, 404);
    }

    // お気に入り削除
    await db
      .prepare('DELETE FROM favorites WHERE user_id = ? AND gpt_id = ?')
      .bind(user.id, gpt_id)
      .run();

    // GPTsのfavorite_countをデクリメント
    await db
      .prepare('UPDATE gpts SET favorite_count = CASE WHEN favorite_count > 0 THEN favorite_count - 1 ELSE 0 END WHERE id = ?')
      .bind(gpt_id)
      .run();

    // 新しいfavorite_countを取得
    const updatedGpt = await db
      .prepare('SELECT favorite_count FROM gpts WHERE id = ?')
      .bind(gpt_id)
      .first<{ favorite_count: number }>();

    return c.json({
      success: true,
      new_favorite_count: updatedGpt?.favorite_count || 0,
    });
  } catch (error) {
    console.error('Remove favorite error:', error);
    return c.json({ error: 'Failed to remove favorite' }, 500);
  }
});

/**
 * GET /api/favorites/check/:gpt_id
 * お気に入り登録済みかチェック
 */
app.get('/check/:gpt_id', async (c) => {
  try {
    const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
    const gpt_id = c.req.param('gpt_id');

    if (!sessionToken) {
      return c.json({ is_favorited: false });
    }

    const db = c.env.DB;
    const user = await getUserFromSession(db, sessionToken);

    if (!user) {
      return c.json({ is_favorited: false });
    }

    const favorite = await db
      .prepare('SELECT * FROM favorites WHERE user_id = ? AND gpt_id = ?')
      .bind(user.id, gpt_id)
      .first();

    return c.json({ is_favorited: !!favorite });
  } catch (error) {
    console.error('Check favorite error:', error);
    return c.json({ is_favorited: false });
  }
});

/**
 * GET /api/favorites/gpts
 * 自分のお気に入りGPTs一覧取得
 */
app.get('/gpts', async (c) => {
  try {
    const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

    if (!sessionToken) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    const db = c.env.DB;
    const user = await getUserFromSession(db, sessionToken);

    if (!user) {
      return c.json({ error: 'Unauthorized' }, 401);
    }

    // ページネーション
    const page = parseInt(c.req.query('page') || '1', 10);
    const limit = parseInt(c.req.query('limit') || '20', 10);
    const offset = (page - 1) * limit;

    // お気に入りGPTs一覧取得
    const favorites = await db
      .prepare(
        `SELECT
          f.id as favorite_id,
          f.created_at as favorited_at,
          g.id,
          g.title,
          g.description,
          g.url,
          g.thumbnail_url,
          g.is_premium,
          g.credit_cost,
          g.favorite_count,
          g.click_count,
          g.created_at
        FROM favorites f
        INNER JOIN gpts g ON f.gpt_id = g.id
        WHERE f.user_id = ? AND g.is_deleted = 0
        ORDER BY f.created_at DESC
        LIMIT ? OFFSET ?`
      )
      .bind(user.id, limit, offset)
      .all();

    // 総件数取得
    const countResult = await db
      .prepare(
        `SELECT COUNT(*) as count
        FROM favorites f
        INNER JOIN gpts g ON f.gpt_id = g.id
        WHERE f.user_id = ? AND g.is_deleted = 0`
      )
      .bind(user.id)
      .first<{ count: number }>();

    const total = countResult?.count || 0;
    const total_pages = Math.ceil(total / limit);

    // 各GPTのカテゴリ取得
    const results = favorites.results || [];
    const gptsWithCategories = await Promise.all(
      results.map(async (row: any) => {
        const categories = await db
          .prepare(
            `SELECT c.id, c.name
            FROM categories c
            INNER JOIN gpt_categories gc ON c.id = gc.category_id
            WHERE gc.gpt_id = ? AND c.is_deleted = 0
            ORDER BY c.display_order`
          )
          .bind(row.id)
          .all();

        return {
          id: row.id,
          title: row.title,
          description: row.description,
          url: row.url,
          thumbnail_url: row.thumbnail_url,
          is_premium: row.is_premium === 1,
          credit_cost: row.credit_cost,
          favorite_count: row.favorite_count,
          click_count: row.click_count,
          categories: (categories.results || []).map((cat: any) => ({
            id: cat.id,
            name: cat.name,
          })),
          favorited_at: row.favorited_at,
          created_at: row.created_at,
        };
      })
    );

    return c.json({
      gpts: gptsWithCategories,
      pagination: {
        total,
        page,
        limit,
        total_pages,
      },
    });
  } catch (error) {
    console.error('Get favorite GPTs error:', error);
    return c.json({ error: 'Failed to get favorite GPTs' }, 500);
  }
});

export default app;

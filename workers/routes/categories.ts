/**
 * Categories API Routes
 * カテゴリ一覧取得API
 */

import { Hono } from 'hono';
import type { Env } from '../types/env';
import { query } from '../lib/db';
import type { Category } from '../../app/types/database';
import type { CategoryWithCount } from '../../app/types/category';

const app = new Hono<{ Bindings: Env }>();

/**
 * GET /api/categories
 * カテゴリ一覧取得（GPTs数付き）
 */
app.get('/', async (c) => {
  const db = c.env.DB;

  // カテゴリ一覧取得
  const categories = await query<Category>(
    db,
    `SELECT * FROM categories
     WHERE is_deleted = 0
     ORDER BY display_order ASC`
  );

  // 各カテゴリのGPTs数を取得
  const categoriesWithCount: CategoryWithCount[] = await Promise.all(
    categories.map(async (category) => {
      const countResult = await db
        .prepare(
          `SELECT COUNT(DISTINCT gc.gpt_id) as count
           FROM gpt_categories gc
           INNER JOIN gpts g ON gc.gpt_id = g.id
           WHERE gc.category_id = ? AND g.is_deleted = 0`
        )
        .bind(category.id)
        .first<{ count: number }>();

      return {
        id: category.id,
        name: category.name,
        display_order: category.display_order,
        gpts_count: countResult?.count || 0,
      };
    })
  );

  return c.json({
    categories: categoriesWithCount,
  });
});

export default app;

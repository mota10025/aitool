/**
 * Database Utilities
 * D1データベース操作のヘルパー関数
 */

import type { D1Database } from '@cloudflare/workers-types';

/**
 * クエリ実行ヘルパー
 */
export async function query<T = unknown>(
  db: D1Database,
  sql: string,
  params: unknown[] = []
): Promise<T[]> {
  const result = await db.prepare(sql).bind(...params).all<T>();
  return result.results || [];
}

/**
 * 単一行取得
 */
export async function queryOne<T = unknown>(
  db: D1Database,
  sql: string,
  params: unknown[] = []
): Promise<T | null> {
  const result = await db.prepare(sql).bind(...params).first<T>();
  return result || null;
}

/**
 * INSERT/UPDATE/DELETE実行
 */
export async function execute(
  db: D1Database,
  sql: string,
  params: unknown[] = []
): Promise<D1Result> {
  return await db.prepare(sql).bind(...params).run();
}

/**
 * トランザクション実行（バッチ）
 */
export async function transaction(
  db: D1Database,
  statements: Array<{ sql: string; params?: unknown[] }>
): Promise<D1Result[]> {
  const prepared = statements.map(({ sql, params = [] }) =>
    db.prepare(sql).bind(...params)
  );
  return await db.batch(prepared);
}

/**
 * UUIDv4生成
 */
export function generateId(): string {
  return crypto.randomUUID();
}

/**
 * 現在のUNIXタイムスタンプ取得
 */
export function getCurrentTimestamp(): number {
  return Math.floor(Date.now() / 1000);
}

/**
 * ページネーション計算
 */
export function calculatePagination(
  total: number,
  page: number,
  limit: number
) {
  const total_pages = Math.ceil(total / limit);
  const offset = (page - 1) * limit;

  return {
    total,
    page,
    limit,
    total_pages,
    offset,
  };
}

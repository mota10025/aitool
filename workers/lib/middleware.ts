/**
 * Middleware Utilities
 * 認証ガードなどのミドルウェア
 */

import { getCookie } from 'hono/cookie';
import { getUserFromSession, getAdminFromSession } from './auth';
import type { Context } from 'hono';

const SESSION_COOKIE_NAME = 'session_token';

/**
 * 認証が必要なページ用ミドルウェア
 */
export async function requireAuth(c: Context, next: () => Promise<void>) {
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

  if (!sessionToken) {
    return c.redirect('/');
  }

  const user = await getUserFromSession(c.env.DB, sessionToken);

  if (!user) {
    return c.redirect('/');
  }

  c.set('user', user);
  await next();
}

/**
 * 管理者認証が必要なページ用ミドルウェア
 */
export async function requireAdmin(c: Context, next: () => Promise<void>) {
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

  if (!sessionToken) {
    return c.redirect('/');
  }

  const admin = await getAdminFromSession(c.env.DB, sessionToken);

  if (!admin) {
    return c.redirect('/');
  }

  c.set('admin', admin);
  await next();
}

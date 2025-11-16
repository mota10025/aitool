/**
 * Authentication API Routes
 * 認証関連のAPIエンドポイント
 */

import { Hono } from 'hono';
import { setCookie, deleteCookie, getCookie } from 'hono/cookie';
import type { Env } from '../types/env';
import {
  getGoogleOAuthUrl,
  getGoogleTokens,
  verifyGoogleToken,
  findOrCreateUser,
  createSession,
  deleteSession,
  getUserFromSession,
  getAdminFromSession,
  generatePinCode,
  savePinCode,
  verifyPinCode,
  sendEmail,
} from '../lib/auth';

const app = new Hono<{ Bindings: Env }>();

const SESSION_COOKIE_NAME = 'session_token';
const SESSION_DURATION = 30 * 24 * 60 * 60; // 30日（秒）

/**
 * GET /api/auth/google
 * Google OAuth認証開始
 */
app.get('/google', (c) => {
  const authUrl = getGoogleOAuthUrl(c.env);
  return c.redirect(authUrl);
});

/**
 * GET /api/auth/google/callback
 * Google OAuthコールバック
 */
app.get('/google/callback', async (c) => {
  const code = c.req.query('code');

  if (!code) {
    return c.json({ error: 'Authorization code not found' }, 400);
  }

  try {
    const db = c.env.DB;

    // Google トークンを取得
    const tokens = await getGoogleTokens(code, c.env);

    // IDトークンを検証してユーザー情報を取得
    const googleUser = await verifyGoogleToken(tokens.id_token);

    // ユーザーを作成または取得
    const user = await findOrCreateUser(db, googleUser.email, googleUser.name);

    // セッションを作成
    const sessionToken = await createSession(db, user.id);

    // クッキーに保存
    setCookie(c, SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: c.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: SESSION_DURATION,
      path: '/',
    });

    // ホームページにリダイレクト
    return c.redirect('/');
  } catch (error) {
    console.error('Google OAuth error:', error);
    return c.json({ error: 'Authentication failed' }, 500);
  }
});

/**
 * POST /api/auth/pin/send
 * PINコード送信
 */
app.post('/pin/send', async (c) => {
  try {
    const body = await c.req.json<{ email: string }>();
    const { email } = body;

    if (!email || !email.includes('@')) {
      return c.json({ error: 'Invalid email address' }, 400);
    }

    const db = c.env.DB;

    // PINコードを生成
    const pinCode = generatePinCode();

    // PINコードを保存
    await savePinCode(db, email, pinCode, c.env);

    // メールを送信
    await sendEmail(
      email,
      'GPTs Directory - ログイン認証コード',
      `あなたの認証コードは: ${pinCode}\n\nこのコードは10分間有効です。`,
      c.env
    );

    // 開発モードの場合はPINコードをレスポンスに含める
    if (c.env.DEV_MODE === 'true') {
      return c.json({ success: true, pinCode });
    }

    return c.json({ success: true });
  } catch (error) {
    console.error('PIN send error:', error);
    return c.json({ error: 'Failed to send PIN code' }, 500);
  }
});

/**
 * POST /api/auth/pin/verify
 * PINコード検証
 */
app.post('/pin/verify', async (c) => {
  try {
    const body = await c.req.json<{ email: string; pinCode: string }>();
    const { email, pinCode } = body;

    if (!email || !pinCode) {
      return c.json({ error: 'Email and PIN code are required' }, 400);
    }

    const db = c.env.DB;

    // PINコードを検証
    const isValid = await verifyPinCode(db, email, pinCode, c.env);

    if (!isValid) {
      return c.json({ error: 'Invalid or expired PIN code' }, 401);
    }

    // ユーザーを作成または取得（名前は空でOK、後で更新可能）
    const user = await findOrCreateUser(db, email, email.split('@')[0]);

    // セッションを作成
    const sessionToken = await createSession(db, user.id);

    // クッキーに保存
    setCookie(c, SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: c.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: SESSION_DURATION,
      path: '/',
    });

    return c.json({ success: true, user });
  } catch (error) {
    console.error('PIN verify error:', error);
    return c.json({ error: 'Failed to verify PIN code' }, 500);
  }
});

/**
 * POST /api/auth/logout
 * ログアウト
 */
app.post('/logout', async (c) => {
  try {
    const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

    if (sessionToken) {
      const db = c.env.DB;
      await deleteSession(db, sessionToken);
    }

    // クッキーを削除
    deleteCookie(c, SESSION_COOKIE_NAME, {
      path: '/',
    });

    return c.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return c.json({ error: 'Failed to logout' }, 500);
  }
});

/**
 * GET /api/auth/me
 * 現在のユーザー情報を取得
 */
app.get('/me', async (c) => {
  try {
    const sessionToken = getCookie(c, SESSION_COOKIE_NAME);

    if (!sessionToken) {
      return c.json({ user: null });
    }

    const db = c.env.DB;
    const user = await getUserFromSession(db, sessionToken);

    return c.json({ user });
  } catch (error) {
    console.error('Get user error:', error);
    return c.json({ error: 'Failed to get user' }, 500);
  }
});

/**
 * GET /api/auth/admin/google
 * 管理者用Google OAuth認証開始
 */
app.get('/admin/google', (c) => {
  const authUrl = getGoogleOAuthUrl(c.env, '/api/auth/admin/google/callback');
  return c.redirect(authUrl);
});

/**
 * GET /api/auth/admin/google/callback
 * 管理者用Google OAuthコールバック
 */
app.get('/admin/google/callback', async (c) => {
  const code = c.req.query('code');
  console.log('[Admin OAuth] Received code:', code ? 'present' : 'missing');

  if (!code) {
    return c.redirect('/admin/login?error=no_code');
  }

  try {
    const db = c.env.DB;

    // Google トークンを取得
    console.log('[Admin OAuth] Fetching Google tokens...');
    const tokens = await getGoogleTokens(code, c.env, '/api/auth/admin/google/callback');
    console.log('[Admin OAuth] Tokens received');

    // IDトークンを検証してユーザー情報を取得
    console.log('[Admin OAuth] Verifying Google token...');
    const googleUser = await verifyGoogleToken(tokens.id_token);
    console.log('[Admin OAuth] Google user email:', googleUser.email);

    // 管理者テーブルにメールアドレスが存在するか確認
    const { queryOne } = await import('../lib/db');
    console.log('[Admin OAuth] Checking admin table for email:', googleUser.email);
    const existingAdmin = await queryOne<{ id: string; email: string }>(
      db,
      'SELECT id, email FROM admins WHERE email = ? AND is_deleted = 0',
      [googleUser.email]
    );
    console.log('[Admin OAuth] Admin found:', existingAdmin ? 'yes' : 'no');

    if (!existingAdmin) {
      console.log('[Admin OAuth] Admin not found, redirecting to error page');
      return c.redirect('/admin/login?error=not_authorized');
    }

    // ユーザーを作成または取得（管理者もusersテーブルに存在する必要がある）
    console.log('[Admin OAuth] Creating or finding user...');
    const user = await findOrCreateUser(db, googleUser.email, googleUser.name);
    console.log('[Admin OAuth] User found/created with ID:', user.id);

    // セッションを作成（ユーザーIDを使用）
    console.log('[Admin OAuth] Creating session...');
    const sessionToken = await createSession(db, user.id);
    console.log('[Admin OAuth] Session created');

    // クッキーに保存
    setCookie(c, SESSION_COOKIE_NAME, sessionToken, {
      httpOnly: true,
      secure: c.env.NODE_ENV === 'production',
      sameSite: 'Lax',
      maxAge: SESSION_DURATION,
      path: '/',
    });
    console.log('[Admin OAuth] Cookie set, redirecting to /admin');

    // 管理画面にリダイレクト
    return c.redirect('/admin');
  } catch (error) {
    console.error('[Admin OAuth] Error occurred:', error);
    return c.redirect('/admin/login?error=auth_failed');
  }
});

export default app;

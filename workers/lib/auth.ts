/**
 * Authentication Utilities
 * 認証関連のユーティリティ関数（Cloudflare Workers用）
 */

import type { D1Database } from '@cloudflare/workers-types';
import type { User, Session, Admin } from '../../app/types/database';

const SESSION_DURATION = 30 * 24 * 60 * 60; // 30日（秒）

/**
 * 開発モード用のPINコードストレージ（メモリ内）
 */
const DEV_PIN_STORAGE = new Map<string, { pinCode: string; expiresAt: number }>();

/**
 * セッショントークンを生成
 */
export function generateSessionToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * PINコードを生成（6桁）
 */
export function generatePinCode(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

/**
 * セッションを作成してDBに保存
 */
export async function createSession(
  db: D1Database,
  userId: string
): Promise<string> {
  const sessionToken = generateSessionToken();
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;

  await db
    .prepare(
      'INSERT INTO sessions (id, user_id, expires_at) VALUES (?, ?, ?)'
    )
    .bind(sessionToken, userId, expiresAt)
    .run();

  return sessionToken;
}

/**
 * セッションを削除
 */
export async function deleteSession(
  db: D1Database,
  sessionToken: string
): Promise<void> {
  await db
    .prepare('DELETE FROM sessions WHERE id = ?')
    .bind(sessionToken)
    .run();
}

/**
 * セッショントークンからユーザーを取得
 */
export async function getUserFromSession(
  db: D1Database,
  sessionToken: string
): Promise<User | null> {
  const now = Math.floor(Date.now() / 1000);

  // セッションを取得
  const session = await db
    .prepare(
      'SELECT * FROM sessions WHERE id = ? AND expires_at > ?'
    )
    .bind(sessionToken, now)
    .first<Session>();

  if (!session) {
    return null;
  }

  // ユーザーを取得
  const user = await db
    .prepare('SELECT * FROM users WHERE id = ? AND is_deleted = 0')
    .bind(session.user_id)
    .first<User>();

  if (!user) {
    return null;
  }

  // 削除予約されているアカウントのチェック
  if (user.deleted_at) {
    const now = new Date();
    const deletedAt = new Date(user.deleted_at);

    // 無料プランは即座に削除扱い
    if (user.plan_type === 'free') {
      return null;
    }

    // 有料プランはサブスクリプション期限をチェック
    if (user.plan_type === 'premium' && user.subscription_end_date) {
      const endDate = new Date(user.subscription_end_date);
      if (now > endDate) {
        return null;
      }
      return user;
    }

    return null;
  }

  return user;
}

/**
 * Google OAuthのリダイレクトURLを生成
 */
export function getGoogleOAuthUrl(
  env: {
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_REDIRECT_URI?: string;
  },
  callbackPath?: string
): string {
  const clientId = env.GOOGLE_CLIENT_ID || '';
  const baseRedirectUri = env.GOOGLE_REDIRECT_URI || 'http://localhost:5173';
  const redirectUri = callbackPath
    ? `${baseRedirectUri.replace(/\/+$/, '')}${callbackPath}`
    : `${baseRedirectUri}/api/auth/google/callback`;
  const scope = 'openid email profile';

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'code',
    scope,
    access_type: 'offline',
    prompt: 'consent',
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Google OAuthトークンを取得
 */
export async function getGoogleTokens(
  code: string,
  env: {
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
    GOOGLE_REDIRECT_URI?: string;
  },
  callbackPath?: string
): Promise<{
  access_token: string;
  id_token: string;
}> {
  const clientId = env.GOOGLE_CLIENT_ID || '';
  const clientSecret = env.GOOGLE_CLIENT_SECRET || '';
  const baseRedirectUri = env.GOOGLE_REDIRECT_URI || 'http://localhost:5173';
  const redirectUri = callbackPath
    ? `${baseRedirectUri.replace(/\/+$/, '')}${callbackPath}`
    : `${baseRedirectUri}/api/auth/google/callback`;

  const response = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      code,
      client_id: clientId,
      client_secret: clientSecret,
      redirect_uri: redirectUri,
      grant_type: 'authorization_code',
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to get Google tokens');
  }

  return response.json();
}

/**
 * Google IDトークンを検証してユーザー情報を取得
 */
export async function verifyGoogleToken(idToken: string): Promise<{
  email: string;
  name: string;
  picture?: string;
}> {
  const response = await fetch(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${idToken}`
  );

  if (!response.ok) {
    throw new Error('Failed to verify Google token');
  }

  const data = await response.json();
  return {
    email: data.email,
    name: data.name,
    picture: data.picture,
  };
}

/**
 * ユーザーを作成または取得
 */
export async function findOrCreateUser(
  db: D1Database,
  email: string,
  name: string
): Promise<User> {
  // 既存ユーザーを検索
  const existingUser = await db
    .prepare('SELECT * FROM users WHERE email = ? AND is_deleted = 0')
    .bind(email)
    .first<User>();

  if (existingUser) {
    return existingUser;
  }

  // 新規ユーザーを作成
  const userId = crypto.randomUUID();
  const now = Math.floor(Date.now() / 1000);

  await db
    .prepare(
      `INSERT INTO users (id, email, name, plan_type, credits_remaining, is_deleted, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(userId, email, name, 'free', 0, 0, now, now)
    .run();

  const newUser = await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(userId)
    .first<User>();

  if (!newUser) {
    throw new Error('Failed to create user');
  }

  return newUser;
}

/**
 * PINコードを保存
 */
export async function savePinCode(
  db: D1Database,
  email: string,
  pinCode: string,
  env?: { DEV_MODE?: string }
): Promise<void> {
  const expiresAt = Math.floor(Date.now() / 1000) + 600; // 10分

  // 開発モードではメモリに保存
  if (env?.DEV_MODE === 'true') {
    DEV_PIN_STORAGE.set(email, { pinCode, expiresAt });
    console.log(`📝 [DEV MODE] PIN code stored in memory for ${email}: ${pinCode}`);
    return;
  }

  // 本番モードではデータベースに保存
  const pinId = crypto.randomUUID();

  // 既存のPINコードを削除
  await db
    .prepare('DELETE FROM pin_codes WHERE email = ?')
    .bind(email)
    .run();

  // 新しいPINコードを保存
  await db
    .prepare(
      'INSERT INTO pin_codes (id, email, pin_code, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
    )
    .bind(pinId, email, pinCode, expiresAt, Math.floor(Date.now() / 1000))
    .run();
}

/**
 * PINコードを検証
 */
export async function verifyPinCode(
  db: D1Database,
  email: string,
  pinCode: string,
  env?: { DEV_MODE?: string }
): Promise<boolean> {
  const now = Math.floor(Date.now() / 1000);

  // 開発モードではメモリから検証
  if (env?.DEV_MODE === 'true') {
    const stored = DEV_PIN_STORAGE.get(email);
    console.log(`🔍 [DEV MODE] Verifying PIN for ${email}:`, {
      provided: pinCode,
      stored: stored?.pinCode,
      expiresAt: stored?.expiresAt,
      now,
      isExpired: stored ? stored.expiresAt <= now : 'N/A'
    });

    if (!stored) {
      console.log('❌ [DEV MODE] No PIN found in storage');
      return false;
    }

    if (stored.expiresAt <= now) {
      console.log('❌ [DEV MODE] PIN expired');
      DEV_PIN_STORAGE.delete(email);
      return false;
    }

    if (stored.pinCode !== pinCode) {
      console.log('❌ [DEV MODE] PIN mismatch');
      return false;
    }

    console.log('✅ [DEV MODE] PIN verified successfully');
    DEV_PIN_STORAGE.delete(email);
    return true;
  }

  // 本番モードではデータベースから検証
  const storedPin = await db
    .prepare(
      'SELECT * FROM pin_codes WHERE email = ? AND pin_code = ? AND expires_at > ?'
    )
    .bind(email, pinCode, now)
    .first<{ id: string; email: string; pin_code: string; expires_at: number }>();

  if (!storedPin) {
    return false;
  }

  // 使用済みPINコードを削除
  await db
    .prepare('DELETE FROM pin_codes WHERE id = ?')
    .bind(storedPin.id)
    .run();

  return true;
}

/**
 * 管理者かどうかをチェック
 */
export async function isAdmin(db: D1Database, email: string): Promise<boolean> {
  const admin = await db
    .prepare('SELECT * FROM admins WHERE email = ? AND is_deleted = 0')
    .bind(email)
    .first();

  return !!admin;
}

/**
 * セッショントークンから管理者を取得
 */
export async function getAdminFromSession(
  db: D1Database,
  sessionToken: string
): Promise<Admin | null> {
  const now = Math.floor(Date.now() / 1000);

  // セッションを取得
  const session = await db
    .prepare(
      'SELECT * FROM sessions WHERE id = ? AND expires_at > ?'
    )
    .bind(sessionToken, now)
    .first<Session>();

  if (!session) {
    return null;
  }

  // ユーザーを取得
  const user = await db
    .prepare('SELECT * FROM users WHERE id = ?')
    .bind(session.user_id)
    .first<User>();

  if (!user) {
    return null;
  }

  // 管理者かどうかをチェック
  const admin = await db
    .prepare('SELECT * FROM admins WHERE email = ? AND is_deleted = 0')
    .bind(user.email)
    .first<Admin>();

  if (!admin) {
    return null;
  }

  return admin;
}

/**
 * メール送信（MailChannels使用）
 */
export async function sendEmail(
  to: string,
  subject: string,
  body: string,
  env: {
    DEV_MODE?: string;
    MAIL_FROM_ADDRESS?: string;
    MAIL_FROM_NAME?: string;
  }
): Promise<void> {
  // 開発モードではコンソールに出力するだけ
  if (env.DEV_MODE === 'true') {
    console.log('📧 [DEV MODE] Email would be sent:');
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body: ${body}`);
    return;
  }

  // MailChannelsを使用してメール送信
  const response = await fetch('https://api.mailchannels.net/tx/v1/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      personalizations: [{ to: [{ email: to }] }],
      from: {
        email: env.MAIL_FROM_ADDRESS || 'noreply@yourdomain.com',
        name: env.MAIL_FROM_NAME || 'GPTs Directory',
      },
      subject,
      content: [{ type: 'text/plain', value: body }],
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to send email: ${response.statusText}`);
  }
}

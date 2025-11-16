/**
 * Image Upload API Routes
 * 画像アップロードAPI（Cloudflare R2）
 */

import { Hono } from 'hono';
import { getCookie } from 'hono/cookie';
import type { Env } from '../types/env';
import { getAdminFromSession } from '../lib/auth';

const app = new Hono<{ Bindings: Env }>();
const SESSION_COOKIE_NAME = 'session_token';

/**
 * POST /api/upload/image
 * 画像アップロード（管理者のみ）
 */
app.post('/image', async (c) => {
  // 管理者認証
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!sessionToken) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const admin = await getAdminFromSession(c.env.DB, sessionToken);
  if (!admin) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  // フォームデータ取得
  const formData = await c.req.formData();
  const file = formData.get('file') as File;

  if (!file) {
    return c.json({ error: 'No file provided' }, 400);
  }

  // ファイルバリデーション
  const allowedTypes = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
  if (!allowedTypes.includes(file.type)) {
    return c.json({ error: 'Invalid file type. Only images are allowed' }, 400);
  }

  const maxSize = 5 * 1024 * 1024; // 5MB
  if (file.size > maxSize) {
    return c.json({ error: 'File too large. Max size is 5MB' }, 400);
  }

  // ファイル名生成（UUID + 拡張子）
  const ext = file.name.split('.').pop() || 'jpg';
  const fileName = `${crypto.randomUUID()}.${ext}`;
  const filePath = `gpts/${fileName}`;

  try {
    // R2にアップロード
    const arrayBuffer = await file.arrayBuffer();
    await c.env.IMAGES.put(filePath, arrayBuffer, {
      httpMetadata: {
        contentType: file.type,
      },
    });

    // 公開URLを生成（環境変数から取得するか、デフォルト値を使用）
    const publicUrl = c.env.R2_PUBLIC_URL
      ? `${c.env.R2_PUBLIC_URL}/${filePath}`
      : `https://images.yourdomain.com/${filePath}`;

    return c.json({
      url: publicUrl,
      fileName,
      filePath,
      size: file.size,
      type: file.type,
    });
  } catch (error) {
    console.error('Image upload error:', error);
    return c.json({ error: 'Failed to upload image' }, 500);
  }
});

/**
 * DELETE /api/upload/image
 * 画像削除（管理者のみ）
 */
app.delete('/image', async (c) => {
  // 管理者認証
  const sessionToken = getCookie(c, SESSION_COOKIE_NAME);
  if (!sessionToken) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const admin = await getAdminFromSession(c.env.DB, sessionToken);
  if (!admin) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  const body = await c.req.json();
  const { filePath } = body;

  if (!filePath) {
    return c.json({ error: 'No file path provided' }, 400);
  }

  try {
    await c.env.IMAGES.delete(filePath);
    return c.json({ message: 'Image deleted successfully' });
  } catch (error) {
    console.error('Image delete error:', error);
    return c.json({ error: 'Failed to delete image' }, 500);
  }
});

export default app;

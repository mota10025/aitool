/**
 * Cloudflare Workers Environment Types
 */

export interface Env {
  // D1 Database
  DB: D1Database;

  // R2 Object Storage
  IMAGES: R2Bucket;

  // Environment Variables
  VALUE_FROM_CLOUDFLARE?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  GOOGLE_REDIRECT_URI?: string;
  SESSION_SECRET?: string;
  INITIAL_ADMIN_EMAIL?: string;
  MAIL_FROM_ADDRESS?: string;
  MAIL_FROM_NAME?: string;
  R2_PUBLIC_URL?: string;
}

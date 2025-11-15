/**
 * Cloudflare Workers Environment Types
 */

export interface Env {
  // D1 Database
  DB: D1Database;

  // Environment Variables
  VALUE_FROM_CLOUDFLARE?: string;
  USE_MOCK_DATA?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  SESSION_SECRET?: string;
  INITIAL_ADMIN_EMAIL?: string;
}

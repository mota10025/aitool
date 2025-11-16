/**
 * Database Type Definitions
 * Cloudflare D1 (SQLite) のテーブルスキーマに対応した型定義
 */

// ========================================
// User Types
// ========================================

export interface User {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  google_id: string | null;
  plan_type: 'free' | 'premium';
  credits_remaining: number;
  is_deleted: 0 | 1;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface Session {
  id: string;
  user_id: string;
  expires_at: number;
}

export interface PinCode {
  id: string;
  email: string;
  pin_code: string;
  expires_at: number;
  is_used: 0 | 1;
  created_at: number;
}

// ========================================
// Admin Types
// ========================================

export interface Admin {
  id: string;
  email: string;
  name: string | null;
  google_id: string | null;
  avatar_url: string | null;
  invited_by: string | null;
  invited_at: number | null;
  is_deleted: 0 | 1;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface AdminInvitation {
  id: string;
  email: string;
  token: string;
  invited_by: string;
  expires_at: number;
  is_used: 0 | 1;
  used_at: number | null;
  created_at: number;
}

// ========================================
// Content Types
// ========================================

export interface Category {
  id: string;
  name: string;
  display_order: number;
  is_deleted: 0 | 1;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
}

export interface GPT {
  id: string;
  title: string;
  description: string;
  usage_example: string;
  url: string;
  thumbnail_url: string;
  is_premium: 0 | 1;
  credit_cost: number | null;
  favorite_count: number;
  click_count: number;
  is_deleted: 0 | 1;
  deleted_at: number | null;
  created_at: number | string; // データベースからはstring(ISO)またはnumberで返される可能性がある
  updated_at: number | string;
}

export interface GPTCategory {
  gpt_id: string;
  category_id: string;
  created_at: number;
}

// ========================================
// User Action Types
// ========================================

export interface Favorite {
  id: string;
  user_id: string;
  gpt_id: string;
  created_at: number;
}

export interface Click {
  id: string;
  gpt_id: string;
  user_id: string | null;
  clicked_at: number;
}

export interface Review {
  id: string;
  gpt_id: string;
  user_id: string;
  rating: number; // 1-5
  comment: string | null;
  is_deleted: 0 | 1;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
}

// ========================================
// Security Types
// ========================================

export interface BannedIP {
  id: string;
  ip_address: string;
  reason: string | null;
  banned_by: string | null;
  banned_at: number;
  expires_at: number | null;
}

// ========================================
// Extended Types (with relations)
// ========================================

export interface GPTWithCategories extends GPT {
  categories: Category[];
}

export interface GPTWithRelations extends GPT {
  categories: Category[];
  is_favorited?: boolean; // ログインユーザーがお気に入り登録しているか
}

export interface UserWithStats extends User {
  favorites_count: number;
  clicks_count: number;
}

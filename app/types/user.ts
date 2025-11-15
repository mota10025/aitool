/**
 * User Type Definitions
 * ユーザー関連の型定義（API レスポンス用）
 */

import type { GPTListItem } from './gpt';

// ========================================
// User Types (API Response)
// ========================================

export interface UserInfo {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  plan_type: 'free' | 'premium';
  credits_remaining: number;
}

export interface UserProfile extends UserInfo {
  created_at: number;
  favorites_count: number;
}

// ========================================
// Authentication Types
// ========================================

export interface AuthSession {
  user: UserInfo;
  session_id: string;
}

export interface GoogleAuthResponse {
  success: boolean;
  user?: UserInfo;
  session_id?: string;
  error?: string;
}

export interface EmailAuthRequest {
  email: string;
}

export interface EmailAuthResponse {
  success: boolean;
  message: string;
}

export interface PinVerifyRequest {
  email: string;
  pin_code: string;
}

export interface PinVerifyResponse {
  success: boolean;
  user?: UserInfo;
  session_id?: string;
  error?: string;
}

// ========================================
// Favorites Types
// ========================================

export interface FavoriteItem {
  id: string;
  gpt: GPTListItem;
  created_at: number;
}

export interface FavoritesResponse {
  favorites: FavoriteItem[];
  total: number;
}

export interface AddFavoriteRequest {
  gpt_id: string;
}

export interface AddFavoriteResponse {
  success: boolean;
  favorite_id?: string;
  error?: string;
}

export interface RemoveFavoriteResponse {
  success: boolean;
  error?: string;
}

// ========================================
// User Settings Types
// ========================================

export interface UserSettingsUpdate {
  name?: string;
  avatar_url?: string;
}

// ========================================
// Premium Plan Types
// ========================================

export interface PremiumPlan {
  name: 'free' | 'premium';
  price: number; // 月額料金（円）
  credits_per_month: number;
  features: string[];
}

export const PLANS: Record<'free' | 'premium', PremiumPlan> = {
  free: {
    name: 'free',
    price: 0,
    credits_per_month: 0,
    features: [
      '無料GPTsの閲覧・使用',
      'お気に入り機能',
      '検索・フィルター機能',
    ],
  },
  premium: {
    name: 'premium',
    price: 980,
    credits_per_month: 100,
    features: [
      '全ての機能（無料プラン含む）',
      'プレミアムGPTsへのアクセス',
      '月100クレジット付与',
      '優先サポート',
    ],
  },
} as const;

/**
 * GPT Type Definitions
 * GPTs関連の型定義（API レスポンス用）
 */

import type { Category } from './database';

// ========================================
// GPT Types (API Response)
// ========================================

export interface GPTListItem {
  id: string;
  title: string;
  description: string;
  url: string;
  thumbnail_url: string;
  is_premium: boolean;
  credit_cost: number | null;
  favorite_count: number;
  click_count: number;
  categories: CategoryInfo[];
  is_favorited?: boolean; // ログインユーザーのお気に入り状態
  created_at: number;
}

export interface GPTDetail extends GPTListItem {
  usage_example: string; // Markdown形式
}

export interface CategoryInfo {
  id: string;
  name: string;
}

// ========================================
// GPT Query Parameters
// ========================================

export type SortOption = 'favorites' | 'clicks' | 'newest' | 'title';

export interface GPTListQuery {
  search?: string; // タイトル・説明文の検索
  categories?: string[]; // カテゴリIDの配列
  sort?: SortOption;
  page?: number;
  limit?: number; // 20 | 50 | 100
  is_premium?: boolean; // プレミアムGPTsのみ
}

export interface GPTListResponse {
  gpts: GPTListItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

// ========================================
// GPT Form Data (Admin)
// ========================================

export interface GPTFormData {
  title: string;
  description: string;
  usage_example: string;
  url: string;
  thumbnail_url?: string;
  is_premium: boolean;
  credit_cost: number | null;
  category_ids: string[];
}

export interface GPTUpdateData extends Partial<GPTFormData> {
  id: string;
}

// ========================================
// Validation
// ========================================

export const GPT_VALIDATION = {
  title: {
    minLength: 1,
    maxLength: 100,
  },
  description: {
    minLength: 10,
    maxLength: 500,
  },
  usage_example: {
    minLength: 10,
    maxLength: 2000,
  },
  url: {
    pattern: /^https:\/\/chat\.openai\.com\/g\/g-[a-zA-Z0-9_-]+$/,
  },
} as const;

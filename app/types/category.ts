/**
 * Category Type Definitions
 * カテゴリ関連の型定義（API レスポンス用）
 */

// ========================================
// Category Types (API Response)
// ========================================

export interface CategoryInfo {
  id: string;
  name: string;
  display_order: number;
}

export interface CategoryWithCount extends CategoryInfo {
  gpts_count: number; // このカテゴリに属するGPTs数
}

export interface CategoriesResponse {
  categories: CategoryWithCount[];
}

// ========================================
// Category Form Data (Admin)
// ========================================

export interface CategoryFormData {
  name: string;
  display_order: number;
}

export interface CategoryUpdateData extends Partial<CategoryFormData> {
  id: string;
}

// ========================================
// Validation
// ========================================

export const CATEGORY_VALIDATION = {
  name: {
    minLength: 1,
    maxLength: 50,
  },
  display_order: {
    min: 0,
    max: 9999,
  },
} as const;

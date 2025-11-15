/**
 * Admin Type Definitions
 * 管理者関連の型定義（API レスポンス用）
 */

import type { GPTListItem } from './gpt';
import type { UserInfo } from './user';

// ========================================
// Admin Types (API Response)
// ========================================

export interface AdminInfo {
  id: string;
  email: string;
  name: string | null;
  avatar_url: string | null;
  invited_by: string | null;
  invited_at: number | null;
  created_at: number;
}

export interface AdminListItem extends AdminInfo {
  inviter_name?: string; // 招待者の名前
}

// ========================================
// Admin Authentication Types
// ========================================

export interface AdminSession {
  admin: AdminInfo;
  session_id: string;
}

export interface AdminAuthResponse {
  success: boolean;
  admin?: AdminInfo;
  session_id?: string;
  error?: string;
}

// ========================================
// Admin Invitation Types
// ========================================

export interface AdminInvitationRequest {
  email: string;
}

export interface AdminInvitationResponse {
  success: boolean;
  invitation_id?: string;
  token?: string;
  error?: string;
}

export interface AdminInvitationInfo {
  id: string;
  email: string;
  token: string;
  invited_by: string;
  inviter_name: string;
  expires_at: number;
  is_used: boolean;
  used_at: number | null;
  created_at: number;
}

// ========================================
// Admin Dashboard Types
// ========================================

export interface DashboardStats {
  total_gpts: number;
  total_users: number;
  total_clicks_today: number;
  total_favorites: number;
  new_users_this_week: number;
  new_gpts_this_week: number;
}

export interface AnalyticsData {
  gpt_id: string;
  gpt_title: string;
  clicks_count: number;
  favorites_count: number;
  unique_users_count: number;
}

export interface AnalyticsResponse {
  period: 'day' | 'week' | 'month' | 'all';
  data: AnalyticsData[];
}

// ========================================
// User Management Types (Admin)
// ========================================

export interface UserListItem extends UserInfo {
  favorites_count: number;
  clicks_count: number;
  created_at: number;
}

export interface UserListResponse {
  users: UserListItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export interface UserUpdateRequest {
  user_id: string;
  plan_type?: 'free' | 'premium';
  credits_remaining?: number;
}

// ========================================
// GPT Management Types (Admin)
// ========================================

export interface GPTManagementListItem extends GPTListItem {
  updated_at: number;
}

export interface GPTManagementResponse {
  gpts: GPTManagementListItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

// ========================================
// Ban Management Types
// ========================================

export interface BanIPRequest {
  ip_address: string;
  reason: string;
  expires_at?: number; // UNIX timestamp、nullの場合は永久BAN
}

export interface BanIPResponse {
  success: boolean;
  ban_id?: string;
  error?: string;
}

export interface BannedIPInfo {
  id: string;
  ip_address: string;
  reason: string | null;
  banned_by: string | null;
  banned_by_name?: string;
  banned_at: number;
  expires_at: number | null;
}

export interface BannedIPsResponse {
  banned_ips: BannedIPInfo[];
  total: number;
}

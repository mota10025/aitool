/**
 * Admin Routes Layout
 * 管理ページ用レイアウト（空 - 各ページが自分でAdminLayoutを使う）
 */

import { Outlet } from 'react-router';

export default function AdminLayout() {
  return <Outlet />;
}

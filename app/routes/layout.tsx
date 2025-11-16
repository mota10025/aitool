/**
 * Public Pages Layout
 * 公開ページ用レイアウト（ヘッダー + サイドバー + コンテンツ）
 */

import { Outlet } from 'react-router';
import { Header } from '../components/Header';
import { Sidebar } from '../components/Sidebar';

export default function Layout() {
  return (
    <div className="flex h-screen">
      {/* 左サイドバー（カテゴリメニュー） */}
      <Sidebar />

      {/* メインコンテンツエリア */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* ヘッダー */}
        <Header />

        {/* メインコンテンツ */}
        <main className="flex-1 overflow-y-auto bg-gray-50">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

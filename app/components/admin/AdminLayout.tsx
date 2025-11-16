/**
 * Admin Layout Component
 * 管理画面共通レイアウト
 */

import { Link } from 'react-router';

interface AdminLayoutProps {
  children: React.ReactNode;
  currentPath?: string;
}

export function AdminLayout({ children, currentPath = '' }: AdminLayoutProps) {
  const navItems = [
    { path: '/admin', label: 'ダッシュボード', icon: '📊' },
    { path: '/admin/gpts', label: 'GPTs管理', icon: '🤖' },
    { path: '/admin/categories', label: 'カテゴリ管理', icon: '📁' },
    { path: '/admin/users', label: 'ユーザー管理', icon: '👥' },
    { path: '/admin/analytics', label: '分析', icon: '📈' },
  ];

  return (
    <div className="flex h-screen">
      {/* Sidebar Navigation */}
      <aside className="flex h-full w-64 flex-col bg-[#1e293b] text-gray-100">
        {/* Logo Section */}
        <div className="flex h-16 items-center border-b border-slate-700 px-4">
          <Link to="/admin" className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
              <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span className="text-lg font-bold text-white">管理画面</span>
          </Link>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 space-y-1 p-4">
          {navItems.map((item) => {
            const isActive = currentPath === item.path ||
              (item.path !== '/admin' && currentPath.startsWith(item.path));
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-blue-600 text-white'
                    : 'text-gray-300 hover:bg-slate-700 hover:text-white'
                }`}
              >
                <span className="text-lg">{item.icon}</span>
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Header */}
        <header className="border-b border-gray-200 bg-white">
          <div className="flex h-16 items-center justify-end px-6">
            <Link
              to="/"
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              サイトに戻る →
            </Link>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto bg-gray-50">
          <div className="p-6">{children}</div>
        </main>
      </div>
    </div>
  );
}

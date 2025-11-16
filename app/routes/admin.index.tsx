/**
 * Admin Dashboard
 * 管理画面ダッシュボード
 */

import type { Route } from './+types/admin.index';
import { AdminLayout } from '../components/admin/AdminLayout';

export function meta({}: Route.MetaArgs) {
  return [
    { title: '管理画面 - ダッシュボード' },
    { name: 'robots', content: 'noindex' },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);

  // 統計情報を取得
  const response = await fetch(`${url.origin}/api/admin/analytics/overview`, {
    headers: { Cookie: request.headers.get('Cookie') || '' },
  });

  if (!response.ok) {
    throw new Error('Failed to fetch analytics');
  }

  const stats = await response.json();

  return { stats };
}

export default function AdminDashboard({ loaderData }: Route.ComponentProps) {
  const { stats } = loaderData;

  const statCards = [
    {
      label: '総GPTs数',
      value: stats.totalGpts,
      icon: '🤖',
      color: 'bg-blue-50 text-blue-700',
    },
    {
      label: '総ユーザー数',
      value: stats.totalUsers,
      icon: '👥',
      color: 'bg-green-50 text-green-700',
    },
    {
      label: 'プレミアムユーザー',
      value: stats.premiumUsers,
      icon: '⭐',
      color: 'bg-yellow-50 text-yellow-700',
    },
    {
      label: '総クリック数',
      value: stats.totalClicks,
      icon: '🖱️',
      color: 'bg-purple-50 text-purple-700',
    },
    {
      label: '総お気に入り数',
      value: stats.totalFavorites,
      icon: '❤️',
      color: 'bg-red-50 text-red-700',
    },
    {
      label: 'カテゴリ数',
      value: stats.totalCategories,
      icon: '📁',
      color: 'bg-indigo-50 text-indigo-700',
    },
  ];

  return (
    <AdminLayout currentPath="/admin">
      <div className="space-y-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">ダッシュボード</h2>
          <p className="mt-1 text-sm text-gray-600">
            サービス全体の統計情報を表示しています
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {statCards.map((card) => (
            <div
              key={card.label}
              className="overflow-hidden rounded-lg bg-white shadow"
            >
              <div className="p-5">
                <div className="flex items-center">
                  <div className={`flex-shrink-0 rounded-md p-3 ${card.color}`}>
                    <span className="text-2xl">{card.icon}</span>
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="truncate text-sm font-medium text-gray-500">
                        {card.label}
                      </dt>
                      <dd className="mt-1 text-3xl font-semibold text-gray-900">
                        {card.value.toLocaleString()}
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Quick Links */}
        <div className="mt-8">
          <h3 className="text-lg font-medium text-gray-900">クイックアクション</h3>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <a
              href="/admin/gpts/new"
              className="block rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-gray-400"
            >
              <span className="text-3xl">➕</span>
              <p className="mt-2 text-sm font-medium text-gray-900">
                新規GPT追加
              </p>
            </a>
            <a
              href="/admin/categories"
              className="block rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-gray-400"
            >
              <span className="text-3xl">📁</span>
              <p className="mt-2 text-sm font-medium text-gray-900">
                カテゴリ管理
              </p>
            </a>
            <a
              href="/admin/users"
              className="block rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-gray-400"
            >
              <span className="text-3xl">👥</span>
              <p className="mt-2 text-sm font-medium text-gray-900">
                ユーザー管理
              </p>
            </a>
            <a
              href="/admin/analytics"
              className="block rounded-lg border-2 border-dashed border-gray-300 p-6 text-center hover:border-gray-400"
            >
              <span className="text-3xl">📈</span>
              <p className="mt-2 text-sm font-medium text-gray-900">
                分析データ
              </p>
            </a>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

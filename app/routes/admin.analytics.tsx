/**
 * Admin Analytics
 * 分析画面
 */

import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import type { Route } from './+types/admin.analytics';
import { AdminLayout } from '../components/admin/AdminLayout';

export function meta({}: Route.MetaArgs) {
  return [{ title: '分析 - 管理画面' }, { name: 'robots', content: 'noindex' }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);

  // クエリパラメータを取得
  const sort = url.searchParams.get('sort') || 'clicks';
  const excludeDeleted = url.searchParams.get('excludeDeleted') === 'true';
  const period = url.searchParams.get('period') || 'all';

  // APIリクエスト用のURLを構築
  const apiUrl = new URL(`${url.origin}/api/admin/analytics/gpts`);
  apiUrl.searchParams.set('sort', sort);
  apiUrl.searchParams.set('excludeDeleted', String(excludeDeleted));
  apiUrl.searchParams.set('period', period);

  const response = await fetch(apiUrl.toString(), {
    headers: { Cookie: request.headers.get('Cookie') || '' },
  });

  if (!response.ok) throw new Error('Failed to fetch analytics');

  return response.json();
}

export default function AdminAnalytics({ loaderData }: Route.ComponentProps) {
  const { gpts } = loaderData;
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [sort, setSort] = useState(searchParams.get('sort') || 'clicks');
  const [excludeDeleted, setExcludeDeleted] = useState(searchParams.get('excludeDeleted') === 'true');
  const [period, setPeriod] = useState(searchParams.get('period') || 'all');

  const handleFilterChange = (newSort?: string, newExcludeDeleted?: boolean, newPeriod?: string) => {
    const params = new URLSearchParams();
    params.set('sort', newSort ?? sort);
    params.set('excludeDeleted', String(newExcludeDeleted ?? excludeDeleted));
    params.set('period', newPeriod ?? period);
    navigate(`/admin/analytics?${params.toString()}`);
  };

  return (
    <AdminLayout currentPath="/admin/analytics">
      <div className="space-y-6">
        <h2 className="text-2xl font-bold text-gray-900">分析データ</h2>

        {/* フィルター */}
        <div className="rounded-lg bg-white p-4 shadow">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {/* ソート */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">ソート</label>
              <select
                value={sort}
                onChange={(e) => {
                  setSort(e.target.value);
                  handleFilterChange(e.target.value, undefined, undefined);
                }}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="clicks">クリック数</option>
                <option value="favorites">お気に入り数</option>
              </select>
            </div>

            {/* 期間 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">期間</label>
              <select
                value={period}
                onChange={(e) => {
                  setPeriod(e.target.value);
                  handleFilterChange(undefined, undefined, e.target.value);
                }}
                className="block w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
              >
                <option value="all">全期間</option>
                <option value="7days">過去7日間</option>
                <option value="30days">過去30日間</option>
                <option value="90days">過去90日間</option>
              </select>
            </div>

            {/* 削除済み除外 */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">表示設定</label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={excludeDeleted}
                  onChange={(e) => {
                    setExcludeDeleted(e.target.checked);
                    handleFilterChange(undefined, e.target.checked, undefined);
                  }}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm text-gray-700">削除済みを除く</span>
              </label>
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">人気GPTsランキング</h3>
          <div className="overflow-hidden rounded-lg bg-white shadow">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-black">
                <tr>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                    順位
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                    タイトル
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                    クリック数
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                    お気に入り数
                  </th>
                  <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                    ステータス
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-white">
                {gpts.map((gpt: any, index: number) => {
                  const isDeleted = gpt.is_deleted === 1 || gpt.is_deleted === '1' || gpt.is_deleted === true;
                  return (
                    <tr key={gpt.id ?? `gpt-${index}`} className="hover:bg-gray-50">
                      <td className="whitespace-nowrap px-6 py-4">
                        <span className="text-lg font-bold text-gray-900">#{index + 1}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-900">{gpt.title}</span>
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                        {gpt.click_count.toLocaleString()}
                      </td>
                      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-900">
                        {gpt.favorite_count.toLocaleString()}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            isDeleted
                              ? 'bg-red-100 text-red-800'
                              : 'bg-green-100 text-green-800'
                          }`}
                        >
                          {isDeleted ? '削除済み' : '公開中'}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}

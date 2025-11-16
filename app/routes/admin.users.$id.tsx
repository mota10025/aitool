/**
 * Admin User Detail
 * ユーザー詳細ページ
 */

import { Link, useNavigate } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.users.$id';
import { AdminLayout } from '../components/admin/AdminLayout';

export function meta({}: Route.MetaArgs) {
  return [{ title: 'ユーザー詳細 - 管理画面' }, { name: 'robots', content: 'noindex' }];
}

export async function loader({ request, params }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const response = await fetch(`${url.origin}/api/admin/users/${params.id}`, {
    headers: { Cookie: request.headers.get('Cookie') || '' },
  });

  if (!response.ok) throw new Error('Failed to fetch user');

  return response.json();
}

interface User {
  id: string;
  email: string;
  name: string | null;
  plan_type: string;
  credits_remaining: number;
  deleted_at: string | null;
  created_at: number;
  updated_at: number;
  favorites: Array<{ gpt_id: string; title: string }>;
  clicks: Array<{ gpt_id: string; title: string; clicked_at: string }>;
}

export default function AdminUserDetail({ loaderData }: Route.ComponentProps) {
  const user = loaderData as User;
  const navigate = useNavigate();
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({
    plan_type: user.plan_type,
  });
  const [error, setError] = useState<string | null>(null);

  const handleUpdate = async () => {
    try {
      setError(null);
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '更新に失敗しました');
      }

      setIsEditing(false);
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました');
    }
  };

  return (
    <AdminLayout currentPath="/admin/users">
      <div className="space-y-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <Link to="/admin/users" className="text-sm text-blue-600 hover:text-blue-800">
              ← ユーザー一覧に戻る
            </Link>
            <h2 className="mt-2 text-2xl font-bold text-gray-900">ユーザー詳細</h2>
          </div>
        </div>

        {/* エラー表示 */}
        {error && (
          <div className="rounded-md bg-red-50 p-4 border border-red-200">
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        {/* ユーザー情報 */}
        <div className="bg-white shadow rounded-lg p-6 space-y-6">
          <div className="grid grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700">名前</label>
              <p className="mt-1 text-sm text-gray-900">{user.name || '未設定'}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">メールアドレス</label>
              <p className="mt-1 text-sm text-gray-900">{user.email}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">プラン</label>
              {isEditing ? (
                <select
                  value={formData.plan_type}
                  onChange={(e) => setFormData({ ...formData, plan_type: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900"
                >
                  <option value="free">無料</option>
                  <option value="premium">プレミアム</option>
                </select>
              ) : (
                <p className="mt-1 text-sm text-gray-900">
                  {user.plan_type === 'premium' ? 'プレミアム' : '無料'}
                </p>
              )}
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">クレジット保有数</label>
              <p className="mt-1 text-sm text-gray-900">{user.credits_remaining || 0}</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">登録日</label>
              <p className="mt-1 text-sm text-gray-900">
                {new Date(user.created_at).toLocaleString('ja-JP')}
              </p>
            </div>
          </div>

          <div className="flex gap-3">
            {isEditing ? (
              <>
                <button
                  onClick={handleUpdate}
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  保存
                </button>
                <button
                  onClick={() => setIsEditing(false)}
                  className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  キャンセル
                </button>
              </>
            ) : (
              <button
                onClick={() => setIsEditing(true)}
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                編集
              </button>
            )}
          </div>
        </div>

        {/* お気に入りGPTs */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">お気に入りGPTs</h3>
          {user.favorites && user.favorites.length > 0 ? (
            <ul className="divide-y divide-gray-200">
              {user.favorites.map((fav) => (
                <li key={fav.gpt_id} className="py-3">
                  <Link
                    to={`/admin/gpts/${fav.gpt_id}`}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    {fav.title}
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">お気に入りがありません</p>
          )}
        </div>

        {/* クリック履歴 */}
        <div className="bg-white shadow rounded-lg p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">最近のクリック履歴</h3>
          {user.clicks && user.clicks.length > 0 ? (
            <ul className="divide-y divide-gray-200">
              {user.clicks.map((click, index) => (
                <li key={`${click.gpt_id}-${index}`} className="py-3 flex justify-between">
                  <Link
                    to={`/admin/gpts/${click.gpt_id}`}
                    className="text-sm text-blue-600 hover:text-blue-800"
                  >
                    {click.title}
                  </Link>
                  <span className="text-sm text-gray-500">
                    {new Date(click.clicked_at).toLocaleString('ja-JP')}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-gray-500">クリック履歴がありません</p>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

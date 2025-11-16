/**
 * Admin Categories Management
 * カテゴリ管理ページ
 */

import { Link, useNavigate } from 'react-router';
import { useState, useEffect } from 'react';
import type { Route } from './+types/admin.categories';
import { AdminLayout } from '../components/admin/AdminLayout';

export function meta({}: Route.MetaArgs) {
  return [{ title: 'カテゴリ管理 - 管理画面' }, { name: 'robots', content: 'noindex' }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const response = await fetch(`${url.origin}/api/admin/categories`, {
    headers: { Cookie: request.headers.get('Cookie') || '' },
  });

  if (!response.ok) throw new Error('Failed to fetch categories');

  return response.json();
}

interface Category {
  id: string;
  name: string;
  display_order: number;
  gpt_count: number;
  is_deleted: number;
  deleted_at: number | null;
  created_at: number;
  updated_at: number;
}

export default function AdminCategories({ loaderData }: Route.ComponentProps) {
  const { categories: initialCategories } = loaderData as { categories: Category[] };
  const navigate = useNavigate();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    display_order: 0,
  });
  const [error, setError] = useState<string | null>(null);
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  useEffect(() => {
    setCategories(initialCategories);
  }, [initialCategories]);

  const handleCreate = async () => {
    try {
      setError(null);
      const response = await fetch('/api/admin/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '作成に失敗しました');
      }

      // フォームをリセット
      setFormData({ name: '', display_order: 0 });
      setIsCreating(false);

      // ページをリロードして最新データを取得
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '作成に失敗しました');
    }
  };

  const handleUpdate = async (id: string) => {
    try {
      setError(null);
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(formData),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '更新に失敗しました');
      }

      // 編集モードを解除
      setEditingId(null);
      setFormData({ name: '', display_order: 0 });

      // ページをリロードして最新データを取得
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '更新に失敗しました');
    }
  };

  const handleDelete = async (id: string, name: string) => {
    try {
      setError(null);
      const response = await fetch(`/api/admin/categories/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || '削除に失敗しました');
      }

      // モーダルを閉じる
      closeModal();

      // ページをリロードして最新データを取得
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : '削除に失敗しました');
    }
  };

  const startEdit = (category: Category) => {
    setEditingId(category.id);
    setFormData({
      name: category.name,
      display_order: category.display_order || 0,
    });
    setIsCreating(false);
    setError(null);
    setIsModalOpen(true);
  };

  const startCreate = () => {
    setIsCreating(true);
    setEditingId(null);
    setFormData({ name: '', display_order: 0 });
    setError(null);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingId(null);
    setIsCreating(false);
    setFormData({ name: '', display_order: 0 });
    setError(null);
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === index) return;

    const newCategories = [...categories];
    const draggedItem = newCategories[draggedIndex];
    newCategories.splice(draggedIndex, 1);
    newCategories.splice(index, 0, draggedItem);

    setCategories(newCategories);
    setDraggedIndex(index);
  };

  const handleDragEnd = async () => {
    if (draggedIndex === null) return;

    // 表示順序を更新
    const updatedCategories = categories.map((cat, idx) => ({
      ...cat,
      display_order: idx,
    }));

    // サーバーに順序を保存
    try {
      for (const cat of updatedCategories) {
        await fetch(`/api/admin/categories/${cat.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            name: cat.name,
            display_order: cat.display_order,
          }),
        });
      }
      setCategories(updatedCategories);
    } catch (err) {
      console.error('Failed to update order:', err);
      // エラー時は元に戻す
      setCategories(initialCategories);
    }

    setDraggedIndex(null);
  };

  return (
    <>
      {/* モーダル */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{ position: 'fixed' }}>
          {/* 背景オーバーレイ */}
          <div
            className="fixed inset-0 bg-black/60 transition-opacity"
            onClick={closeModal}
          />

          {/* モーダルコンテンツ */}
          <div className="relative bg-white rounded-lg px-4 pt-5 pb-4 shadow-xl w-full max-w-lg p-6 z-10">
              <div>
                <h3 className="text-lg font-medium leading-6 text-gray-900 mb-4">
                  {isCreating ? '新規カテゴリ作成' : 'カテゴリ編集'}
                </h3>

                {/* エラー表示 */}
                {error && (
                  <div className="mb-4 rounded-md bg-red-50 p-4 border border-red-200">
                    <p className="text-sm text-red-800">{error}</p>
                  </div>
                )}

                <div className="space-y-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700">
                      カテゴリ名 *
                    </label>
                    <input
                      type="text"
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 text-gray-900"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="display_order" className="block text-sm font-medium text-gray-700">
                      表示順序
                    </label>
                    <input
                      type="number"
                      id="display_order"
                      value={formData.display_order}
                      onChange={(e) => setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })}
                      className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500 text-gray-900"
                      min="0"
                    />
                    <p className="mt-1 text-xs text-gray-500">数値が小さいほど上位に表示されます</p>
                  </div>
                </div>
              </div>

              <div className="mt-5 sm:mt-6 flex items-center justify-between">
                <div className="flex gap-3">
                  {isCreating ? (
                    <button
                      onClick={handleCreate}
                      className="inline-flex justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      作成
                    </button>
                  ) : (
                    <button
                      onClick={() => editingId && handleUpdate(editingId)}
                      className="inline-flex justify-center rounded-md border border-transparent bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                    >
                      更新
                    </button>
                  )}
                  <button
                    onClick={closeModal}
                    className="inline-flex justify-center rounded-md border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2"
                  >
                    キャンセル
                  </button>
                </div>
                {editingId && (
                  <button
                    onClick={() => {
                      const category = categories.find(c => c.id === editingId);
                      if (category) {
                        handleDelete(category.id, category.name);
                      }
                    }}
                    className="inline-flex justify-center rounded-md border border-transparent bg-red-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2"
                  >
                    削除
                  </button>
                )}
              </div>
            </div>
        </div>
      )}

      <AdminLayout currentPath="/admin/categories">
        <div className="space-y-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">カテゴリ管理</h2>
            <p className="mt-1 text-sm text-gray-500">全 {categories.length} 件のカテゴリ</p>
          </div>
          <button
            onClick={startCreate}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新規作成
          </button>
        </div>

        {/* エラー表示 */}
        {error && (
          <div className="rounded-md bg-red-50 p-4 border border-red-200">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </div>
              <div className="ml-3">
                <h3 className="text-sm font-medium text-red-800">{error}</h3>
              </div>
              <div className="ml-auto pl-3">
                <button
                  onClick={() => setError(null)}
                  className="inline-flex rounded-md bg-red-50 p-1.5 text-red-500 hover:bg-red-100"
                >
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* リスト */}
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <div className="px-6 py-3 bg-gray-50 border-b border-gray-200">
            <p className="text-xs text-gray-500">ドラッグ&ドロップで並び替えできます</p>
          </div>
          <ul className="divide-y divide-gray-200">
            {categories.map((category, index) => (
              <li
                key={category.id}
                draggable
                onDragStart={() => handleDragStart(index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDragEnd={handleDragEnd}
                onClick={() => startEdit(category)}
                className={`cursor-move transition-colors hover:bg-gray-50 ${
                  draggedIndex === index ? 'opacity-50' : ''
                }`}
              >
                <div className="flex items-center px-6 py-4">
                  {/* ドラッグハンドル */}
                  <div className="mr-4 text-gray-400">
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                    </svg>
                  </div>

                  {/* カテゴリ情報 */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {category.name}
                      </p>
                      <div className="ml-4 flex items-center gap-4">
                        <span className="text-sm text-gray-500">
                          GPT数: {category.gpt_count}
                        </span>
                        <span className="text-sm text-gray-500">
                          順序: {category.display_order}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 編集ボタン */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      startEdit(category);
                    }}
                    className="ml-4 text-blue-600 hover:text-blue-900"
                  >
                    <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                    </svg>
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>

        {/* 空状態 */}
        {categories.length === 0 && (
          <div className="rounded-lg border-2 border-dashed border-gray-300 bg-white p-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">カテゴリがありません</h3>
            <p className="mt-1 text-sm text-gray-500">新しいカテゴリを作成してください</p>
            <div className="mt-6">
              <button
                onClick={startCreate}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                新規作成
              </button>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
    </>
  );
}

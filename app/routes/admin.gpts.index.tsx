/**
 * Admin GPTs List
 * GPTs管理一覧
 */

import { Link, useNavigate } from 'react-router';
import { useState } from 'react';
import type { Route } from './+types/admin.gpts.index';
import { AdminLayout } from '../components/admin/AdminLayout';

export function meta({}: Route.MetaArgs) {
  return [{ title: 'GPTs管理 - 管理画面' }, { name: 'robots', content: 'noindex' }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const response = await fetch(`${url.origin}/api/admin/gpts`, {
    headers: { Cookie: request.headers.get('Cookie') || '' },
  });

  if (!response.ok) throw new Error('Failed to fetch GPTs');

  return response.json();
}

export default function AdminGptsList({ loaderData }: Route.ComponentProps) {
  const { gpts, pagination } = loaderData;
  const navigate = useNavigate();
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [restoreModalOpen, setRestoreModalOpen] = useState(false);
  const [gptToDelete, setGptToDelete] = useState<{ id: string; title: string } | null>(null);
  const [gptToRestore, setGptToRestore] = useState<{ id: string; title: string } | null>(null);

  // デバッグ用: GPTsのデータを確認
  console.log('GPTs data:', gpts.slice(0, 2));
  console.log('First GPT ID:', gpts[0]?.id);
  console.log('First GPT keys:', gpts[0] ? Object.keys(gpts[0]) : 'no data');

  const handleDeleteClick = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    console.log('Delete click - ID:', id, 'Title:', title);
    setGptToDelete({ id, title });
    setDeleteModalOpen(true);
  };

  const handleDelete = async () => {
    if (!gptToDelete) return;

    try {
      const response = await fetch(`/api/admin/gpts/${gptToDelete.id}`, {
        method: 'DELETE',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('削除に失敗しました');
      }

      setDeleteModalOpen(false);
      setGptToDelete(null);
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : '削除に失敗しました');
    }
  };

  const handleRestoreClick = (id: string, title: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setGptToRestore({ id, title });
    setRestoreModalOpen(true);
  };

  const handleRestore = async () => {
    if (!gptToRestore) return;

    try {
      const response = await fetch(`/api/admin/gpts/${gptToRestore.id}/restore`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('復活に失敗しました');
      }

      setRestoreModalOpen(false);
      setGptToRestore(null);
      window.location.reload();
    } catch (error) {
      alert(error instanceof Error ? error.message : '復活に失敗しました');
    }
  };

  return (
    <AdminLayout currentPath="/admin/gpts">
      <div className="space-y-6">
        {/* ヘッダー */}
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">GPTs管理</h2>
            <p className="mt-1 text-sm text-gray-500">全 {gpts.length} 件のGPTs</p>
          </div>
          <Link
            to="/admin/gpts/new"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-blue-700"
          >
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            新規作成
          </Link>
        </div>

        {/* テーブル */}
        <div className="overflow-hidden rounded-lg bg-white shadow">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-black">
              <tr>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                  タイトル
                </th>
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                  カテゴリ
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
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-white">
                  作成日
                </th>
                <th scope="col" className="px-6 py-3 text-right text-xs font-medium uppercase tracking-wider text-white">
                  操作
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {gpts.map((gpt: any) => {
                const isDeleted = gpt.is_deleted === 1 || gpt.is_deleted === '1' || gpt.is_deleted === true;
                return (
                <tr
                  key={gpt.id}
                  onClick={() => !isDeleted && navigate(`/admin/gpts/${gpt.id}`)}
                  className={`transition-colors ${isDeleted ? 'bg-gray-100 opacity-60' : 'cursor-pointer hover:bg-gray-50'}`}
                >
                  <td className="px-6 py-4">
                    <div className="flex items-center">
                      <div className="h-10 w-10 flex-shrink-0">
                        {gpt.image_url ? (
                          <img
                            src={gpt.image_url}
                            alt={gpt.title}
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-purple-600">
                            <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                            </svg>
                          </div>
                        )}
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">{gpt.title}</div>
                        <div className="text-sm text-gray-500 line-clamp-1">
                          {gpt.description || '説明なし'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-wrap gap-1">
                      {gpt.categories && gpt.categories.length > 0 ? (
                        gpt.categories.map((category: string, index: number) => (
                          <span
                            key={index}
                            className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-medium text-blue-800"
                          >
                            {category}
                          </span>
                        ))
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </div>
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
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
                    {new Date(gpt.created_at).toLocaleDateString('ja-JP')}
                  </td>
                  <td className="whitespace-nowrap px-6 py-4 text-right text-sm font-medium">
                    {isDeleted ? (
                      <button
                        onClick={(e) => handleRestoreClick(gpt.id, gpt.title, e)}
                        className="text-green-600 hover:text-green-900"
                      >
                        復活
                      </button>
                    ) : (
                      <div className="flex items-center justify-end gap-3">
                        <Link
                          to={`/admin/gpts/${gpt.id}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-blue-600 hover:text-blue-900"
                        >
                          編集
                        </Link>
                        <button
                          onClick={(e) => handleDeleteClick(gpt.id, gpt.title, e)}
                          className="text-red-600 hover:text-red-900"
                        >
                          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                          </svg>
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              );
              })}
            </tbody>
          </table>
        </div>

        {/* 空状態 */}
        {gpts.length === 0 && (
          <div className="rounded-lg border-2 border-dashed border-gray-300 bg-white p-12 text-center">
            <svg className="mx-auto h-12 w-12 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
            </svg>
            <h3 className="mt-2 text-sm font-medium text-gray-900">GPTsがありません</h3>
            <p className="mt-1 text-sm text-gray-500">新しいGPTを作成してください</p>
            <div className="mt-6">
              <Link
                to="/admin/gpts/new"
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                新規作成
              </Link>
            </div>
          </div>
        )}

        {/* 削除確認モーダル */}
        {deleteModalOpen && gptToDelete && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{ position: 'fixed' }}>
            {/* 背景オーバーレイ */}
            <div
              className="fixed inset-0 bg-black/60 transition-opacity"
              onClick={() => setDeleteModalOpen(false)}
            />

            {/* モーダルコンテンツ */}
            <div className="relative bg-white rounded-lg px-4 pt-5 pb-4 shadow-xl w-full max-w-lg p-6 z-10">
              <div className="flex items-start">
                <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-red-100">
                  <svg className="h-6 w-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                  </svg>
                </div>
                <div className="ml-4 text-left flex-1">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    GPTを削除しますか？
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    「{gptToDelete.title}」を削除します。削除したGPTは後で復活させることができます。
                  </p>
                  <div className="flex gap-3 justify-end">
                    <button
                      onClick={() => setDeleteModalOpen(false)}
                      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      いいえ
                    </button>
                    <button
                      onClick={handleDelete}
                      className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
                    >
                      はい
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* 復活確認モーダル */}
        {restoreModalOpen && gptToRestore && (
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4" style={{ position: 'fixed' }}>
            {/* 背景オーバーレイ */}
            <div
              className="fixed inset-0 bg-black/60 transition-opacity"
              onClick={() => setRestoreModalOpen(false)}
            />

            {/* モーダルコンテンツ */}
            <div className="relative bg-white rounded-lg px-4 pt-5 pb-4 shadow-xl w-full max-w-lg p-6 z-10">
              <div className="flex items-start">
                <div className="mx-auto flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-full bg-green-100">
                  <svg className="h-6 w-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
                <div className="ml-4 text-left flex-1">
                  <h3 className="text-lg font-medium text-gray-900 mb-2">
                    GPTを復活させますか？
                  </h3>
                  <p className="text-sm text-gray-500 mb-4">
                    「{gptToRestore.title}」を復活させます。
                  </p>
                  <div className="flex gap-3 justify-end">
                    <button
                      onClick={() => setRestoreModalOpen(false)}
                      className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
                    >
                      いいえ
                    </button>
                    <button
                      onClick={handleRestore}
                      className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white hover:bg-green-700"
                    >
                      はい
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminLayout>
  );
}

/**
 * GPT Detail Page
 * GPT詳細ページ
 */

import { useState } from 'react';
import type { Route } from './+types/gpts.$id';
import { LoginModal } from '../components/LoginModal';
import type { GPTDetail } from '../types/gpt';

interface GPTDetailResponse {
  gpt: GPTDetail;
  is_favorited: boolean;
}

export function meta({ data }: Route.MetaArgs) {
  const gptData = data as GPTDetailResponse | null;
  const gpt = gptData?.gpt;

  if (!gpt) {
    return [
      { title: 'GPT not found - GPTs Directory' },
      { name: 'description', content: 'The requested GPT was not found' },
    ];
  }

  return [
    { title: `${gpt.title} - GPTs Directory` },
    { name: 'description', content: gpt.description },
  ];
}

export async function loader({ params, request }: Route.LoaderArgs) {
  const { id } = params;

  const response = await fetch(
    new URL(`/api/gpts/${id}`, request.url),
    {
      headers: {
        Cookie: request.headers.get('Cookie') || '',
      },
    }
  );

  if (!response.ok) {
    throw new Response('GPT not found', { status: 404 });
  }

  const data: GPTDetailResponse = await response.json();
  return data;
}

export default function GPTDetail({ loaderData }: Route.ComponentProps) {
  const { gpt, is_favorited: initialIsFavorited } = loaderData;
  const [isFavorited, setIsFavorited] = useState(initialIsFavorited);
  const [favoriteCount, setFavoriteCount] = useState(gpt.favorite_count);
  const [isLoading, setIsLoading] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const handleFavoriteClick = async () => {
    setIsLoading(true);

    try {
      const method = isFavorited ? 'DELETE' : 'POST';
      const response = await fetch('/api/favorites', {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ gpt_id: gpt.id }),
      });

      if (response.status === 401) {
        // 未ログイン
        setShowLoginModal(true);
        return;
      }

      if (!response.ok) {
        throw new Error('Failed to update favorite');
      }

      const data = await response.json();
      setIsFavorited(!isFavorited);
      setFavoriteCount(data.new_favorite_count);
    } catch (error) {
      console.error('Favorite error:', error);
      alert('お気に入りの更新に失敗しました');
    } finally {
      setIsLoading(false);
    }
  };

  const handleGPTClick = async () => {
    // クリック記録
    try {
      await fetch(`/api/gpts/${gpt.id}/click`, {
        method: 'POST',
      });
    } catch (error) {
      console.error('Click record error:', error);
    }

    // GPTのURLを開く
    window.open(gpt.url, '_blank');
  };

  return (
    <>
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        {/* パンくずリスト */}
        <nav className="mb-6 text-sm text-gray-600">
          <a href="/" className="hover:text-blue-600">
            トップ
          </a>
          <span className="mx-2">/</span>
          <span>{gpt.title}</span>
        </nav>

        {/* メインコンテンツ */}
        <div className="rounded-lg border border-gray-200 bg-white p-6 shadow-sm">
          {/* ヘッダー */}
          <div className="mb-6 flex items-start gap-4">
            {/* サムネイル */}
            <div className="h-32 w-32 flex-shrink-0 overflow-hidden rounded-lg bg-gray-100">
              {gpt.thumbnail_url && gpt.thumbnail_url.trim() ? (
                <img
                  src={gpt.thumbnail_url}
                  alt={gpt.title}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-400 to-blue-600">
                  <svg
                    className="h-16 w-16 text-white opacity-50"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M13 10V3L4 14h7v7l9-11h-7z"
                    />
                  </svg>
                </div>
              )}
            </div>

            {/* タイトルとメタ情報 */}
            <div className="flex-1">
              <div className="mb-2 flex items-center gap-2">
                <h1 className="text-3xl font-bold text-gray-900">{gpt.title}</h1>
                {gpt.is_premium && (
                  <span className="rounded-full bg-yellow-400 px-3 py-1 text-sm font-semibold text-yellow-900">
                    Premium
                  </span>
                )}
              </div>

              {/* メタ情報 */}
              <div className="mb-4 flex items-center gap-4 text-sm text-gray-500">
                <div className="flex items-center gap-1">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                  <span>{favoriteCount}</span>
                </div>

                <div className="flex items-center gap-1">
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                    />
                  </svg>
                  <span>{gpt.click_count}</span>
                </div>
              </div>

              {/* カテゴリタグ */}
              {gpt.categories.length > 0 && (
                <div className="mb-4 flex flex-wrap gap-2">
                  {gpt.categories.map((category) => (
                    <span
                      key={category.id}
                      className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-600"
                    >
                      {category.name}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* 説明文 */}
          <div className="mb-6">
            <h2 className="mb-2 text-lg font-semibold text-gray-900">説明</h2>
            <p className="text-gray-700">{gpt.description}</p>
          </div>

          {/* 使い方サンプル */}
          <div className="mb-6">
            <h2 className="mb-2 text-lg font-semibold text-gray-900">
              使い方サンプル
            </h2>
            <div className="prose max-w-none rounded-lg bg-gray-50 p-4">
              <pre className="whitespace-pre-wrap text-sm text-gray-700">
                {gpt.usage_example}
              </pre>
            </div>
          </div>

          {/* アクションボタン */}
          <div className="flex gap-4">
            <button
              onClick={handleGPTClick}
              className="flex-1 rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
            >
              このGPTを使う
            </button>

            <button
              onClick={handleFavoriteClick}
              disabled={isLoading}
              className={`rounded-lg border px-6 py-3 font-semibold transition disabled:opacity-50 ${
                isFavorited
                  ? 'border-red-500 bg-red-50 text-red-600 hover:bg-red-100'
                  : 'border-gray-300 bg-white text-gray-700 hover:bg-gray-50'
              }`}
            >
              <div className="flex items-center gap-2">
                <svg
                  className={`h-5 w-5 ${
                    isFavorited ? 'fill-red-500 text-red-500' : 'fill-none'
                  }`}
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                  />
                </svg>
                {isFavorited ? 'お気に入り解除' : 'お気に入り'}
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* ログインモーダル */}
      <LoginModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
      />
    </>
  );
}

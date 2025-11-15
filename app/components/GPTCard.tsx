/**
 * GPT Card Component
 * GPT情報を表示するカードコンポーネント
 */

import { useState } from 'react';
import { Link } from 'react-router';
import type { GPTListItem } from '../types/gpt';

interface GPTCardProps {
  gpt: GPTListItem;
  isFavorited?: boolean;
}

export function GPTCard({ gpt, isFavorited = false }: GPTCardProps) {
  const [isFavorite, setIsFavorite] = useState(isFavorited);
  const [favoriteCount, setFavoriteCount] = useState(gpt.favorite_count);
  const [isLoading, setIsLoading] = useState(false);

  const handleFavoriteClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsLoading(true);
    try {
      if (isFavorite) {
        setIsFavorite(false);
        setFavoriteCount((prev) => Math.max(0, prev - 1));
      } else {
        setIsFavorite(true);
        setFavoriteCount((prev) => prev + 1);
      }
    } catch (error) {
      console.error('Favorite error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Link
      to={`/gpts/${gpt.id}`}
      className="group block rounded-lg border border-gray-200 bg-white p-4 shadow-sm transition-all hover:shadow-md hover:border-blue-300"
    >
      {/* サムネイル */}
      <div className="relative mb-3 aspect-video w-full overflow-hidden rounded-lg bg-gray-100">
        {gpt.thumbnail_url && gpt.thumbnail_url.trim() ? (
          <img
            src={gpt.thumbnail_url}
            alt={gpt.title}
            className="h-full w-full object-cover transition-transform group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-400 to-blue-600">
            <svg
              className="h-12 w-12 text-white opacity-50"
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

        {/* お気に入りボタン */}
        <button
          onClick={handleFavoriteClick}
          disabled={isLoading}
          className="absolute top-2 left-2 rounded-full bg-white/90 p-2 shadow-md transition-all hover:bg-white hover:scale-110 disabled:opacity-50"
        >
          <svg
            className={`h-5 w-5 transition-colors ${
              isFavorite ? 'fill-red-500 text-red-500' : 'fill-none text-gray-600'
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
        </button>

        {/* プレミアムバッジ */}
        {gpt.is_premium && (
          <div className="absolute top-2 right-2 rounded-full bg-yellow-400 px-2 py-1 text-xs font-semibold text-yellow-900">
            Premium
          </div>
        )}
      </div>

      {/* タイトル */}
      <h3 className="mb-2 line-clamp-2 text-lg font-semibold text-gray-900 group-hover:text-blue-600">
        {gpt.title}
      </h3>

      {/* メタ情報 */}
      <div className="mb-3 flex items-center gap-4 text-sm text-gray-500">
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

      {/* 説明 */}
      <p className="mb-3 line-clamp-2 text-sm text-gray-600">
        {gpt.description}
      </p>

      {/* カテゴリタグ */}
      {gpt.categories.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {gpt.categories.slice(0, 2).map((category) => (
            <span
              key={category.id}
              className="rounded-full bg-blue-50 px-2 py-1 text-xs text-blue-600"
            >
              {category.name}
            </span>
          ))}
          {gpt.categories.length > 2 && (
            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-600">
              +{gpt.categories.length - 2}
            </span>
          )}
        </div>
      )}
    </Link>
  );
}

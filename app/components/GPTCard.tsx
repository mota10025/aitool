/**
 * GPT Card Component
 * GPT情報を表示するカードコンポーネント
 */

import type { GPTListItem } from '../types/gpt';

interface GPTCardProps {
  gpt: GPTListItem;
}

export function GPTCard({ gpt }: GPTCardProps) {
  return (
    <div className="bg-white rounded-lg shadow-md hover:shadow-lg transition-shadow duration-200 overflow-hidden">
      {/* Thumbnail */}
      <div className="aspect-video bg-gray-200 relative">
        {gpt.is_premium && (
          <span className="absolute top-2 right-2 bg-yellow-500 text-white text-xs font-bold px-2 py-1 rounded">
            PREMIUM
          </span>
        )}
        <img
          src={gpt.thumbnail_url}
          alt={gpt.title}
          className="w-full h-full object-cover"
          onError={(e) => {
            // デフォルト画像にフォールバック
            e.currentTarget.src = '/images/default-thumbnail.png';
          }}
        />
      </div>

      {/* Content */}
      <div className="p-4">
        {/* Title */}
        <h3 className="text-lg font-semibold text-gray-900 mb-2 line-clamp-2">
          {gpt.title}
        </h3>

        {/* Description */}
        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
          {gpt.description}
        </p>

        {/* Categories */}
        {gpt.categories.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-3">
            {gpt.categories.map((category) => (
              <span
                key={category.id}
                className="inline-block bg-blue-100 text-blue-800 text-xs px-2 py-1 rounded"
              >
                {category.name}
              </span>
            ))}
          </div>
        )}

        {/* Stats */}
        <div className="flex items-center gap-4 text-sm text-gray-500 mb-3">
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" />
            </svg>
            <span>{gpt.favorite_count}</span>
          </div>
          <div className="flex items-center gap-1">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
              <path fillRule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clipRule="evenodd" />
            </svg>
            <span>{gpt.click_count}</span>
          </div>
          {gpt.is_premium && gpt.credit_cost && (
            <div className="ml-auto text-yellow-600 font-semibold">
              {gpt.credit_cost} credits
            </div>
          )}
        </div>

        {/* Link Button */}
        <a
          href={gpt.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block w-full text-center bg-blue-600 hover:bg-blue-700 text-white font-medium py-2 px-4 rounded transition-colors duration-200"
        >
          GPTsを開く
        </a>
      </div>
    </div>
  );
}

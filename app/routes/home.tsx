/**
 * Home Page
 * トップページ - GPTs一覧表示
 */

import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { Route } from "./+types/home";
import { GPTCard } from "../components/GPTCard";
import type { GPTListResponse } from "../types/gpt";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "GPTs Directory - ChatGPTのGPTsを集めたリンク集" },
    {
      name: "description",
      content: "ChatGPTのGPTsを検索・発見できるディレクトリサービス"
    },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  // URLからクエリパラメータを取得
  const url = new URL(request.url);
  const search = url.searchParams.get('search') || '';
  const category = url.searchParams.get('category') || '';
  const sort = url.searchParams.get('sort') || 'favorites';
  const page = url.searchParams.get('page') || '1';
  const limit = url.searchParams.get('limit') || '20';

  // APIエンドポイント構築
  const apiUrl = new URL('/api/gpts', url.origin);
  if (search) apiUrl.searchParams.set('search', search);
  if (category) apiUrl.searchParams.set('categories', category);
  apiUrl.searchParams.set('sort', sort);
  apiUrl.searchParams.set('page', page);
  apiUrl.searchParams.set('limit', limit);

  // GPTs一覧を取得
  const gptsResponse = await fetch(apiUrl.toString());
  const gptsData: GPTListResponse = await gptsResponse.json();

  return {
    gpts: gptsData.gpts,
    pagination: gptsData.pagination,
    search,
    category,
    sort,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { gpts, pagination, search: initialSearch, category: initialCategory, sort: initialSort } = loaderData;
  const navigate = useNavigate();
  const [sortBy, setSortBy] = useState(initialSort);

  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    const params = new URLSearchParams();
    if (initialSearch) params.set('search', initialSearch);
    if (initialCategory) params.set('category', initialCategory);
    params.set('sort', newSort);
    navigate(`/?${params.toString()}`);
  };

  return (
    <>
      {/* ヒーローセクション */}
      <section className="bg-gradient-to-b from-primary/10 to-transparent py-8">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-lg font-bold text-gray-900">
            お気に入りのGPTsを見つけて、AIをもっと便利に使いこなそう
          </p>
        </div>
      </section>

      {/* GPTsリストセクション */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* ソートセレクト */}
        <div className="mb-6 flex justify-end">
          <select
            value={sortBy}
            onChange={(e) => handleSortChange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-md bg-white text-sm"
          >
            <option value="favorites">お気に入り数順</option>
            <option value="clicks">クリック数順</option>
            <option value="newest">新着順</option>
            <option value="title">タイトル順</option>
          </select>
        </div>

        {/* GPTs Grid */}
        {gpts.length > 0 ? (
          <>
            <div className="mb-4 text-sm text-gray-600">
              全{pagination.total}件
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
              {gpts.map((gpt) => (
                <GPTCard key={gpt.id} gpt={gpt} />
              ))}
            </div>

            {/* Pagination */}
            {pagination.total_pages > 1 && (
              <div className="flex justify-center items-center gap-2 mt-8">
                <a
                  href={`/?${new URLSearchParams({
                    ...(initialSearch && { search: initialSearch }),
                    ...(initialCategory && { category: initialCategory }),
                    sort: sortBy,
                    page: String(pagination.page - 1),
                  }).toString()}`}
                  className={`px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 ${
                    pagination.page === 1 ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                  }`}
                >
                  前へ
                </a>
                <span className="px-4 py-2 text-gray-700">
                  {pagination.page} / {pagination.total_pages}
                </span>
                <a
                  href={`/?${new URLSearchParams({
                    ...(initialSearch && { search: initialSearch }),
                    ...(initialCategory && { category: initialCategory }),
                    sort: sortBy,
                    page: String(pagination.page + 1),
                  }).toString()}`}
                  className={`px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 ${
                    pagination.page === pagination.total_pages ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                  }`}
                >
                  次へ
                </a>
              </div>
            )}
          </>
        ) : (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">GPTsが見つかりませんでした</p>
            {(initialSearch || initialCategory) && (
              <button
                onClick={() => navigate('/')}
                className="mt-4 text-blue-600 hover:underline"
              >
                フィルターをクリア
              </button>
            )}
          </div>
        )}
      </section>
    </>
  );
}

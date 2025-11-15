/**
 * Home Page
 * トップページ - GPTs一覧表示
 */

import type { Route } from "./+types/home";
import { Layout } from "../components/Layout";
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
  const sort = url.searchParams.get('sort') || 'favorites';
  const page = url.searchParams.get('page') || '1';
  const limit = url.searchParams.get('limit') || '20';

  // APIエンドポイント構築
  const apiUrl = new URL('/api/gpts', url.origin);
  if (search) apiUrl.searchParams.set('search', search);
  apiUrl.searchParams.set('sort', sort);
  apiUrl.searchParams.set('page', page);
  apiUrl.searchParams.set('limit', limit);

  // GPTs一覧を取得
  const response = await fetch(apiUrl.toString());
  const data: GPTListResponse = await response.json();

  return {
    gpts: data.gpts,
    pagination: data.pagination,
    search,
    sort,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { gpts, pagination } = loaderData;

  return (
    <Layout>
      {/* Page Title */}
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-gray-900 mb-2">
          GPTs一覧
        </h2>
        <p className="text-gray-600">
          {pagination.total}件のGPTsが見つかりました
        </p>
      </div>

      {/* GPTs Grid */}
      {gpts.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {gpts.map((gpt) => (
              <GPTCard key={gpt.id} gpt={gpt} />
            ))}
          </div>

          {/* Pagination */}
          {pagination.total_pages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <button
                disabled={pagination.page === 1}
                className="px-4 py-2 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                前へ
              </button>
              <span className="px-4 py-2 text-gray-700">
                {pagination.page} / {pagination.total_pages}
              </span>
              <button
                disabled={pagination.page === pagination.total_pages}
                className="px-4 py-2 bg-white border border-gray-300 rounded-md disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                次へ
              </button>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">GPTsが見つかりませんでした</p>
        </div>
      )}
    </Layout>
  );
}

/**
 * My Page
 * マイページ - お気に入りGPTs一覧
 */

import type { Route } from './+types/mypage';
import { GPTCard } from '../components/GPTCard';
import type { GPTListItem } from '../types/gpt';

interface MyPageData {
  gpts: GPTListItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    total_pages: number;
  };
}

export function meta({}: Route.MetaArgs) {
  return [
    { title: 'マイページ - お気に入りGPTs | GPTs Directory' },
    {
      name: 'description',
      content: 'お気に入り登録したGPTsの一覧',
    },
  ];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const page = url.searchParams.get('page') || '1';
  const limit = url.searchParams.get('limit') || '20';

  const response = await fetch(
    new URL(`/api/favorites/gpts?page=${page}&limit=${limit}`, request.url),
    {
      headers: {
        Cookie: request.headers.get('Cookie') || '',
      },
    }
  );

  if (response.status === 401) {
    // 未ログインの場合、トップページにリダイレクト
    throw new Response('Unauthorized', {
      status: 302,
      headers: {
        Location: '/',
      },
    });
  }

  if (!response.ok) {
    throw new Response('Failed to load favorites', { status: 500 });
  }

  const data: MyPageData = await response.json();
  return data;
}

export default function MyPage({ loaderData }: Route.ComponentProps) {
  const { gpts, pagination } = loaderData;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      {/* ヘッダー */}
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">マイページ</h1>
        <p className="text-gray-600">お気に入り登録したGPTs一覧</p>
      </div>

      {/* お気に入りGPTs */}
      {gpts.length > 0 ? (
        <>
          <div className="mb-4 text-sm text-gray-600">
            全{pagination.total}件
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 mb-8">
            {gpts.map((gpt) => (
              <GPTCard key={gpt.id} gpt={gpt} isFavorited={true} />
            ))}
          </div>

          {/* ページネーション */}
          {pagination.total_pages > 1 && (
            <div className="flex justify-center items-center gap-2 mt-8">
              <a
                href={`/mypage?page=${pagination.page - 1}&limit=${pagination.limit}`}
                className={`px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 ${
                  pagination.page === 1
                    ? 'opacity-50 cursor-not-allowed pointer-events-none'
                    : ''
                }`}
              >
                前へ
              </a>
              <span className="px-4 py-2 text-gray-700">
                {pagination.page} / {pagination.total_pages}
              </span>
              <a
                href={`/mypage?page=${pagination.page + 1}&limit=${pagination.limit}`}
                className={`px-4 py-2 bg-white border border-gray-300 rounded-md hover:bg-gray-50 ${
                  pagination.page === pagination.total_pages
                    ? 'opacity-50 cursor-not-allowed pointer-events-none'
                    : ''
                }`}
              >
                次へ
              </a>
            </div>
          )}
        </>
      ) : (
        <div className="text-center py-12">
          <svg
            className="mx-auto h-16 w-16 text-gray-400 mb-4"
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
          <p className="text-gray-500 text-lg mb-4">
            お気に入り登録したGPTsがありません
          </p>
          <a
            href="/"
            className="inline-block rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white transition hover:bg-blue-700"
          >
            GPTsを探す
          </a>
        </div>
      )}
    </div>
  );
}

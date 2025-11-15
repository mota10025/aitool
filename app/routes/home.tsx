/**
 * Home Page
 * トップページ - GPTs一覧表示
 */

import { useState, useEffect } from 'react';
import { Form, useNavigate } from 'react-router';
import type { Route } from "./+types/home";
import { GPTCard } from "../components/GPTCard";
import type { GPTListResponse } from "../types/gpt";
import type { Category } from "../types/database";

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
  const categories = url.searchParams.get('categories') || '';
  const sort = url.searchParams.get('sort') || 'favorites';
  const page = url.searchParams.get('page') || '1';
  const limit = url.searchParams.get('limit') || '20';

  // APIエンドポイント構築
  const apiUrl = new URL('/api/gpts', url.origin);
  if (search) apiUrl.searchParams.set('search', search);
  if (categories) apiUrl.searchParams.set('categories', categories);
  apiUrl.searchParams.set('sort', sort);
  apiUrl.searchParams.set('page', page);
  apiUrl.searchParams.set('limit', limit);

  // GPTs一覧を取得
  const gptsResponse = await fetch(apiUrl.toString());
  const gptsData: GPTListResponse = await gptsResponse.json();

  // カテゴリ一覧を取得
  const categoriesResponse = await fetch(new URL('/api/categories', url.origin));
  const categoriesData = await categoriesResponse.json();

  return {
    gpts: gptsData.gpts,
    pagination: gptsData.pagination,
    categories: categoriesData.categories || [],
    search,
    selectedCategories: categories,
    sort,
  };
}

export default function Home({ loaderData }: Route.ComponentProps) {
  const { gpts, pagination, categories, search: initialSearch, selectedCategories: initialCategories, sort: initialSort } = loaderData;
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState(initialSearch);
  const [selectedCats, setSelectedCats] = useState<string[]>(initialCategories ? initialCategories.split(',') : []);
  const [sortBy, setSortBy] = useState(initialSort);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    updateFilters();
  };

  const handleCategoryToggle = (categoryId: string) => {
    const newSelectedCats = selectedCats.includes(categoryId)
      ? selectedCats.filter(id => id !== categoryId)
      : [...selectedCats, categoryId];
    setSelectedCats(newSelectedCats);
    updateFiltersWithCategories(newSelectedCats);
  };

  const handleSortChange = (newSort: string) => {
    setSortBy(newSort);
    updateFiltersWithSort(newSort);
  };

  const updateFilters = () => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedCats.length > 0) params.set('categories', selectedCats.join(','));
    if (sortBy) params.set('sort', sortBy);
    navigate(`/?${params.toString()}`);
  };

  const updateFiltersWithCategories = (cats: string[]) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (cats.length > 0) params.set('categories', cats.join(','));
    if (sortBy) params.set('sort', sortBy);
    navigate(`/?${params.toString()}`);
  };

  const updateFiltersWithSort = (newSort: string) => {
    const params = new URLSearchParams();
    if (searchQuery) params.set('search', searchQuery);
    if (selectedCats.length > 0) params.set('categories', selectedCats.join(','));
    params.set('sort', newSort);
    navigate(`/?${params.toString()}`);
  };

  return (
    <>
      {/* ヒーローセクション */}
      <section className="bg-gradient-to-b from-primary/10 to-transparent py-8">
        <div className="mx-auto max-w-7xl px-4 text-center sm:px-6 lg:px-8">
          <p className="text-lg font-bold text-gray-900 mb-4">
            お気に入りのGPTsを見つけて、AIをもっと便利に使いこなそう
          </p>

          {/* 検索バー */}
          <form onSubmit={handleSearch} className="mx-auto max-w-2xl">
            <div className="flex gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="GPTsを検索..."
                className="flex-1 rounded-lg border border-gray-300 px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="rounded-lg bg-blue-600 px-6 py-2 font-semibold text-white transition hover:bg-blue-700"
              >
                検索
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* GPTsリストセクション */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {/* フィルターとソート */}
        <div className="mb-6 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          {/* カテゴリフィルター */}
          {categories.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {categories.map((category: Category) => (
                <button
                  key={category.id}
                  onClick={() => handleCategoryToggle(category.id)}
                  className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                    selectedCats.includes(category.id)
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          )}

          {/* ソートセレクト */}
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
                    ...(searchQuery && { search: searchQuery }),
                    ...(selectedCats.length > 0 && { categories: selectedCats.join(',') }),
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
                    ...(searchQuery && { search: searchQuery }),
                    ...(selectedCats.length > 0 && { categories: selectedCats.join(',') }),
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
            {(searchQuery || selectedCats.length > 0) && (
              <button
                onClick={() => {
                  setSearchQuery('');
                  setSelectedCats([]);
                  navigate('/');
                }}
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

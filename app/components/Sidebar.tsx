/**
 * Sidebar Component
 * 左サイドバー - カテゴリ一覧
 */

import { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router';
import type { Category } from '../types/category';

// アイコンコンポーネント
const FolderIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
  </svg>
);

const DefaultIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
  </svg>
);

export function Sidebar() {
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setIsLoadingCategories(true);
      const response = await fetch('/api/categories');
      const data = await response.json();
      setCategories(data.categories || []);
    } catch (error) {
      console.error('Failed to load categories:', error);
    } finally {
      setIsLoadingCategories(false);
    }
  };

  const selectedCategory = searchParams.get('category');

  return (
    <aside className="flex h-full w-64 flex-col bg-[#1e293b] text-gray-100">
      {/* ロゴセクション */}
      <div className="flex h-16 items-center border-b border-slate-700 px-4">
        <Link to="/" className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
            <svg className="h-5 w-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
            </svg>
          </div>
          <span className="text-lg font-bold text-white">GPTs Directory</span>
        </Link>
      </div>

      {/* カテゴリ一覧 */}
      <div className="flex-1 overflow-y-auto p-4">
        <h2 className="mb-4 text-xs font-semibold text-gray-400 uppercase tracking-wide">
          カテゴリ
        </h2>
        <nav className="space-y-1">
          {/* すべてカテゴリ（固定） */}
          <Link
            to="/"
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
              !selectedCategory
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-slate-700 hover:text-white'
            }`}
          >
            <FolderIcon />
            <span>すべて</span>
          </Link>

          {/* ローディング中 */}
          {isLoadingCategories ? (
            <>
              {[...Array(3)].map((_, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 animate-pulse"
                >
                  <div className="w-5 h-5 bg-slate-600 rounded" />
                  <div className="h-4 w-24 bg-slate-600 rounded" />
                </div>
              ))}
            </>
          ) : (
            <>
              {/* APIから取得したカテゴリ */}
              {categories.map((category) => {
                const isActive = selectedCategory === category.name;
                return (
                  <Link
                    key={category.id}
                    to={`/?category=${encodeURIComponent(category.name)}`}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-slate-700 hover:text-white'
                    }`}
                  >
                    {/* アイコン（絵文字またはデフォルトアイコン） */}
                    {category.icon ? (
                      <span className="text-lg">{category.icon}</span>
                    ) : (
                      <DefaultIcon />
                    )}
                    <span>{category.name}</span>
                  </Link>
                );
              })}
            </>
          )}
        </nav>
      </div>
    </aside>
  );
}

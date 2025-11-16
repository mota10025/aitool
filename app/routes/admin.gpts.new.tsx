/**
 * Admin GPT New
 * GPT新規作成ページ
 */

import { useState } from 'react';
import { useNavigate } from 'react-router';
import type { Route } from './+types/admin.gpts.new';
import { AdminLayout } from '../components/admin/AdminLayout';

export function meta({}: Route.MetaArgs) {
  return [{ title: 'GPT新規作成 - 管理画面' }, { name: 'robots', content: 'noindex' }];
}

export async function loader({ request }: Route.LoaderArgs) {
  const url = new URL(request.url);

  // カテゴリ一覧を取得
  const categoriesResponse = await fetch(`${url.origin}/api/categories`);

  if (!categoriesResponse.ok) throw new Error('Failed to fetch categories');

  const { categories } = await categoriesResponse.json();

  return { categories };
}

export default function AdminGptNew({ loaderData }: Route.ComponentProps) {
  const { categories } = loaderData;
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    chatgpt_url: '',
    image_url: '',
    is_premium: false,
    credit_cost: '0',
  });
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setError(null);

    // バリデーション
    const creditCost = parseInt(formData.credit_cost);
    if (isNaN(creditCost) || creditCost < 0) {
      setError('クレジット消費数は0以上の数値を入力してください');
      setIsSaving(false);
      return;
    }

    if (formData.is_premium && creditCost < 1) {
      setError('有料プランの場合、クレジット消費数は1以上を設定してください');
      setIsSaving(false);
      return;
    }

    if (!formData.is_premium && creditCost !== 0) {
      setError('無料プランの場合、クレジット消費数は0にしてください');
      setIsSaving(false);
      return;
    }

    try {
      const response = await fetch('/api/admin/gpts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description,
          url: formData.chatgpt_url,
          thumbnail_url: formData.image_url || '',
          usage_example: '',
          categories: selectedCategories,
          is_premium: formData.is_premium,
          credit_cost: creditCost,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ message: '作成に失敗しました' }));
        throw new Error(errorData.message || '作成に失敗しました');
      }

      navigate('/admin/gpts');
    } catch (error) {
      console.error('Create error:', error);
      setError(error instanceof Error ? error.message : '作成に失敗しました');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <AdminLayout currentPath="/admin/gpts">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-gray-900">GPT新規作成</h2>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="rounded-lg bg-white p-6 shadow">
            <div className="space-y-4">
              {/* タイトル */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium text-gray-700">
                  タイトル <span className="text-red-600">*</span>
                </label>
                <input
                  type="text"
                  id="title"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* 説明 */}
              <div>
                <label htmlFor="description" className="block text-sm font-medium text-gray-700">
                  説明 <span className="text-red-600">*</span>
                </label>
                <textarea
                  id="description"
                  required
                  rows={4}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>

              {/* ChatGPT URL */}
              <div>
                <label htmlFor="chatgpt_url" className="block text-sm font-medium text-gray-700">
                  ChatGPT URL <span className="text-red-600">*</span>
                </label>
                <input
                  type="url"
                  id="chatgpt_url"
                  required
                  value={formData.chatgpt_url}
                  onChange={(e) => setFormData({ ...formData, chatgpt_url: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://chatgpt.com/g/..."
                />
              </div>

              {/* 画像URL */}
              <div>
                <label htmlFor="image_url" className="block text-sm font-medium text-gray-700">
                  画像URL
                </label>
                <input
                  type="url"
                  id="image_url"
                  value={formData.image_url}
                  onChange={(e) => setFormData({ ...formData, image_url: e.target.value })}
                  className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="https://..."
                />
                {formData.image_url && (
                  <img
                    src={formData.image_url}
                    alt="Preview"
                    className="mt-2 h-32 w-32 rounded-lg object-cover"
                  />
                )}
              </div>

              {/* プラン設定 */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="plan_type" className="block text-sm font-medium text-gray-700">
                    プラン <span className="text-red-600">*</span>
                  </label>
                  <select
                    id="plan_type"
                    value={formData.is_premium ? 'premium' : 'free'}
                    onChange={(e) => {
                      const isPremium = e.target.value === 'premium';
                      setFormData({
                        ...formData,
                        is_premium: isPremium,
                        credit_cost: isPremium ? (formData.credit_cost === '0' ? '1' : formData.credit_cost) : '0'
                      });
                    }}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="free">無料</option>
                    <option value="premium">有料</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="credit_cost" className="block text-sm font-medium text-gray-700">
                    クレジット消費数 <span className="text-red-600">*</span>
                  </label>
                  <input
                    type="number"
                    id="credit_cost"
                    min="0"
                    required
                    value={formData.credit_cost}
                    onChange={(e) => setFormData({ ...formData, credit_cost: e.target.value })}
                    className="mt-1 block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    placeholder="0"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    {formData.is_premium ? '有料プランの場合は1以上を設定してください' : '無料プランの場合は0を設定してください'}
                  </p>
                </div>
              </div>

              {/* カテゴリー選択 */}
              <div>
                <label className="block text-sm font-medium text-gray-700">
                  カテゴリー <span className="text-red-600">*</span>
                </label>

                {/* 選択済みカテゴリタグ */}
                {selectedCategories.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedCategories.map((categoryId) => {
                      const category = categories.find((c: any) => c.id === categoryId);
                      return category ? (
                        <span
                          key={categoryId}
                          className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-3 py-1 text-sm font-medium text-blue-800"
                        >
                          {category.name}
                          <button
                            type="button"
                            onClick={() => setSelectedCategories(selectedCategories.filter(id => id !== categoryId))}
                            className="ml-1 inline-flex h-4 w-4 items-center justify-center rounded-full hover:bg-blue-200"
                          >
                            <svg className="h-3 w-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                            </svg>
                          </button>
                        </span>
                      ) : null;
                    })}
                  </div>
                )}

                {/* ドロップダウン */}
                <div className="relative mt-2">
                  <select
                    value=""
                    onChange={(e) => {
                      const categoryId = e.target.value;
                      if (categoryId && !selectedCategories.includes(categoryId)) {
                        setSelectedCategories([...selectedCategories, categoryId]);
                      }
                    }}
                    className="block w-full rounded-md border border-gray-300 px-3 py-2 text-gray-900 shadow-sm focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">カテゴリーを選択...</option>
                    {categories
                      .filter((category: any) => !selectedCategories.includes(category.id))
                      .map((category: any) => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* アクションボタン */}
          <div className="space-y-3">
            <div className="flex gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="rounded-md bg-blue-600 px-6 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
              >
                {isSaving ? '作成中...' : '作成'}
              </button>
              <button
                type="button"
                onClick={() => navigate('/admin/gpts')}
                className="rounded-md border border-gray-300 px-6 py-2 text-gray-700 hover:bg-gray-50"
              >
                キャンセル
              </button>
            </div>
            {error && (
              <div className="rounded-md bg-red-50 p-4 border border-red-200">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-red-800">エラー</h3>
                    <div className="mt-2 text-sm text-red-700">{error}</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </form>
      </div>
    </AdminLayout>
  );
}

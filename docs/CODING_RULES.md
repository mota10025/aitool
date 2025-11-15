# コーディング規約

このプロジェクトのコーディング規約とベストプラクティスをまとめたドキュメントです。

---

## 基本方針

- **TypeScript** を使用し、型安全性を最優先
- **関数型プログラミング** のアプローチを推奨
- **明示的なコード** を書き、暗黙的な動作を避ける
- **テスト可能** なコードを書く
- **セキュリティ** を常に意識する

---

## TypeScript

### 型定義

- `any` の使用を避ける
- 可能な限り型推論を活用
- インターフェースより `type` を優先（Union型を使う場合）
- 必須でない場合は `!` (non-null assertion) を使わない

```typescript
// ❌ Bad
const user: any = getUser();

// ✅ Good
type User = {
  id: string;
  email: string;
  name: string | null;
};

const user: User = getUser();
```

### 関数の型定義

- 引数と戻り値の型を明示
- オプショナル引数は末尾に配置

```typescript
// ✅ Good
function getUserById(id: string): Promise<User | null> {
  // ...
}

function updateUser(id: string, data: Partial<User>): Promise<void> {
  // ...
}
```

### Enum vs Union Types

- 文字列の列挙には Union Types を優先

```typescript
// ✅ Good
type PlanType = 'free' | 'premium';

// ❌ Avoid (Enumは使わない)
enum PlanType {
  Free = 'free',
  Premium = 'premium',
}
```

---

## Next.js / React

### コンポーネント設計

- **Server Components** をデフォルトとする
- インタラクティブな部分のみ `'use client'` を使用
- 1ファイル1コンポーネントの原則

```typescript
// app/components/GPTCard.tsx
type GPTCardProps = {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  favoriteCount: number;
};

export function GPTCard({ id, title, description, thumbnailUrl, favoriteCount }: GPTCardProps) {
  return (
    <div className="...">
      {/* ... */}
    </div>
  );
}
```

### Client Components

- 必要最小限の部分のみ Client Component にする
- イベントハンドラーや useState を使う場合のみ

```typescript
'use client';

import { useState } from 'react';

export function FavoriteButton({ gptId }: { gptId: string }) {
  const [isFavorited, setIsFavorited] = useState(false);

  const handleClick = async () => {
    // API call
  };

  return <button onClick={handleClick}>...</button>;
}
```

### Hooks

- カスタムフックは `use` で始める
- 複雑なロジックはカスタムフックに切り出す

```typescript
// hooks/useAuth.ts
export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // fetch user
  }, []);

  return { user, loading };
}
```

---

## ファイル・ディレクトリ構造

```
gpts-directory/
├── app/
│   ├── (public)/           # 一般ユーザー向け
│   │   ├── page.tsx        # トップページ
│   │   ├── gpts/
│   │   │   └── [id]/
│   │   │       └── page.tsx
│   │   └── mypage/
│   │       └── page.tsx
│   ├── admin/              # 管理画面
│   │   ├── login/
│   │   ├── users/
│   │   ├── gpts/
│   │   └── categories/
│   ├── api/                # API Routes (Next.js)
│   ├── components/         # Reactコンポーネント
│   │   ├── ui/            # shadcn/ui components
│   │   ├── layouts/       # レイアウトコンポーネント
│   │   └── features/      # 機能別コンポーネント
│   └── lib/               # ユーティリティ関数
│       ├── api.ts         # API client
│       ├── utils.ts       # 汎用関数
│       └── constants.ts   # 定数
├── types/                 # 型定義
│   ├── api.ts
│   ├── database.ts
│   └── index.ts
└── public/                # 静的ファイル
```

### 命名規則

- **ファイル名**: kebab-case（`user-profile.tsx`）
- **コンポーネント**: PascalCase（`UserProfile`）
- **関数・変数**: camelCase（`getUserById`）
- **定数**: UPPER_SNAKE_CASE（`API_BASE_URL`）
- **型・インターフェース**: PascalCase（`User`, `APIResponse`）

---

## スタイリング（Tailwind CSS）

### 基本方針

- Tailwind CSS のユーティリティクラスを使用
- カスタムCSSは最小限に
- `cn()` ユーティリティで条件付きクラスを結合

```typescript
import { cn } from '@/lib/utils';

<button
  className={cn(
    'px-4 py-2 rounded-md',
    isPrimary ? 'bg-blue-500 text-white' : 'bg-gray-200 text-gray-900',
    disabled && 'opacity-50 cursor-not-allowed'
  )}
>
  Click me
</button>
```

### レスポンシブデザイン

- モバイルファーストで実装
- Tailwind のブレークポイントを活用

```typescript
<div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
  {/* ... */}
</div>
```

---

## API通信

### fetch vs ライブラリ

- 基本的に `fetch` を使用
- 共通処理は API client に集約

```typescript
// lib/api.ts
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL;

export async function fetchAPI<T>(
  endpoint: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });

  if (!response.ok) {
    throw new Error(`API Error: ${response.statusText}`);
  }

  return response.json();
}
```

### エラーハンドリング

- try-catch で適切にエラーをキャッチ
- ユーザーにわかりやすいエラーメッセージを表示

```typescript
try {
  await updateUser(id, data);
  toast.success('ユーザー情報を更新しました');
} catch (error) {
  console.error('Failed to update user:', error);
  toast.error('更新に失敗しました。もう一度お試しください。');
}
```

---

## セキュリティ

### 必須対策

1. **XSS対策**
   - ユーザー入力は必ずエスケープ（Reactが自動で行う）
   - `dangerouslySetInnerHTML` は使用禁止（Markdown表示時は除く）

2. **CSRF対策**
   - API呼び出しに CSRF トークンを含める
   - SameSite Cookie を使用

3. **認証**
   - セッショントークンは httpOnly Cookie に保存
   - 機密情報を localStorage に保存しない

4. **入力バリデーション**
   - クライアント側とサーバー側の両方で検証
   - Zod などのスキーマバリデーションライブラリを使用

```typescript
import { z } from 'zod';

const userSchema = z.object({
  email: z.string().email(),
  name: z.string().min(1).max(100),
});

// バリデーション
const result = userSchema.safeParse(data);
if (!result.success) {
  // エラー処理
}
```

---

## Git

### コミットメッセージ

プレフィックスを使用：

- `feat:` 新機能
- `fix:` バグ修正
- `docs:` ドキュメント
- `style:` フォーマット変更
- `refactor:` リファクタリング
- `test:` テスト追加
- `chore:` ビルド・設定変更

```bash
# 例
feat: トップページにGPTs一覧表示を実装
fix: お気に入りボタンのクリックイベントが動作しない問題を修正
docs: README.mdにセットアップ手順を追加
```

### ブランチ戦略

- `main`: 本番環境
- `develop`: 開発環境
- `feature/機能名`: 機能開発
- `fix/バグ名`: バグ修正

---

## テスト（将来実装）

### テストフレームワーク

- **Jest** + **React Testing Library**
- **Playwright** (E2Eテスト)

### テストの書き方

```typescript
// __tests__/components/GPTCard.test.tsx
import { render, screen } from '@testing-library/react';
import { GPTCard } from '@/components/GPTCard';

describe('GPTCard', () => {
  it('renders GPT information correctly', () => {
    render(
      <GPTCard
        id="1"
        title="Test GPT"
        description="Test description"
        thumbnailUrl="/test.png"
        favoriteCount={10}
      />
    );

    expect(screen.getByText('Test GPT')).toBeInTheDocument();
    expect(screen.getByText('Test description')).toBeInTheDocument();
  });
});
```

---

## パフォーマンス

### 最適化の方針

1. **画像最適化**
   - Next.js の `<Image>` コンポーネントを使用
   - WebP形式を優先

2. **コード分割**
   - Dynamic Import を活用
   - 重いコンポーネントは遅延ロード

```typescript
import dynamic from 'next/dynamic';

const HeavyComponent = dynamic(() => import('./HeavyComponent'), {
  loading: () => <p>Loading...</p>,
});
```

3. **メモ化**
   - 重い計算は `useMemo` でキャッシュ
   - コンポーネントの再レンダリングを防ぐために `memo` を使用

---

## アクセシビリティ

- セマンティックHTMLを使用
- ARIA属性を適切に設定
- キーボード操作をサポート
- カラーコントラストを確保（WCAG AA準拠）

```typescript
<button
  aria-label="お気に入りに追加"
  aria-pressed={isFavorited}
  onClick={handleFavorite}
>
  <HeartIcon />
</button>
```

---

## 参考リンク

- [Next.js Documentation](https://nextjs.org/docs)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com/)

/**
 * Login/Register Modal Component
 * ログイン/登録モーダルコンポーネント（PIN Code認証）
 */

import { useState, useEffect } from 'react';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialMode?: 'login' | 'register';
}

type AuthStep = 'select' | 'pin-email' | 'pin-verify';
type AuthMode = 'login' | 'register';

export function LoginModal({ isOpen, onClose, initialMode = 'login' }: LoginModalProps) {
  const [authMode, setAuthMode] = useState<AuthMode>(initialMode);
  const [authStep, setAuthStep] = useState<AuthStep>(initialMode === 'register' ? 'pin-email' : 'select');
  const [email, setEmail] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setAuthMode(initialMode);
      setAuthStep(initialMode === 'register' ? 'pin-email' : 'select');
      setEmail('');
      setPinCode('');
      setIsLoading(false);
    }
  }, [isOpen, initialMode]);

  if (!isOpen) {
    return null;
  }

  const handleGoogleLogin = async () => {
    setIsLoading(true);
    window.location.href = '/api/auth/google';
  };

  const handlePinEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/pin/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('API Error Response:', errorData);
        throw new Error(`Failed to send PIN code: ${response.status} ${JSON.stringify(errorData)}`);
      }

      const data = await response.json();

      // 開発環境: PINコードをコンソールに表示
      if (data.pinCode) {
        console.log('========================================');
        console.log('🔐 開発環境用PINコード');
        console.log('========================================');
        console.log(`メールアドレス: ${email}`);
        console.log(`PINコード: ${data.pinCode}`);
        console.log('有効期限: 10分間');
        console.log('========================================');
      }

      setAuthStep('pin-verify');
    } catch (error) {
      console.error('PIN send error:', error);
      alert('PINコードの送信に失敗しました。コンソールでエラー詳細を確認してください。');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePinVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/pin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, pinCode }),
      });

      if (!response.ok) {
        throw new Error('Failed to verify PIN code');
      }

      onClose();
      window.location.reload();
    } catch (error) {
      console.error('PIN verify error:', error);
      alert('PINコードが正しくありません');
    } finally {
      setIsLoading(false);
    }
  };

  const resetModal = () => {
    setAuthStep('select');
    setEmail('');
    setPinCode('');
    setIsLoading(false);
  };

  const handleClose = () => {
    resetModal();
    onClose();
  };

  return (
    <>
      {/* 背景オーバーレイ */}
      <div
        className="fixed inset-0 z-40 transition-opacity"
        style={{ backgroundColor: 'rgba(0, 0, 0, 0.6)' }}
        onClick={handleClose}
      />

      {/* モーダル */}
      <div className="fixed left-1/2 top-1/2 z-50 w-full max-w-md -translate-x-1/2 -translate-y-1/2 transform">
        <div className="mx-4 rounded-lg bg-white p-6 shadow-2xl sm:mx-0 sm:p-8">
          {/* ヘッダー */}
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-bold text-gray-900">
              {authMode === 'login' ? 'ログイン' : 'アカウント登録'}
            </h2>
            <button
              onClick={handleClose}
              className="rounded-lg p-2 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
            >
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* 認証方法選択 */}
          {authStep === 'select' && (
            <div className="space-y-4">
              <p className="text-center text-sm text-gray-600">
                {authMode === 'login'
                  ? 'メールアドレスでログインしてください'
                  : 'メールアドレスでアカウントを登録してください'}
              </p>

              {/* PIN Code認証 */}
              <button
                onClick={() => setAuthStep('pin-email')}
                className="flex w-full items-center justify-center gap-3 rounded-lg border-2 border-blue-600 bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700"
              >
                <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                  />
                </svg>
                {authMode === 'login' ? 'メールアドレスでログイン' : 'メールアドレスで登録'}
              </button>

              {/* モード切り替え */}
              <div className="text-center">
                <button
                  onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                  className="text-sm text-blue-600 hover:underline"
                >
                  {authMode === 'login'
                    ? 'アカウントをお持ちでない方はこちら'
                    : 'すでにアカウントをお持ちの方はこちら'}
                </button>
              </div>

              <p className="text-center text-xs text-gray-500">
                {authMode === 'login' ? 'ログイン' : '登録'}することで、利用規約とプライバシーポリシーに同意したものとみなされます。
              </p>
            </div>
          )}

          {/* PIN Code: メールアドレス入力 */}
          {authStep === 'pin-email' && (
            <div>
              <button
                onClick={() => setAuthStep('select')}
                className="mb-4 flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                戻る
              </button>

              <p className="mb-4 text-sm text-gray-600">
                メールアドレスを入力すると、6桁のPINコードが送信されます。
              </p>

              <form onSubmit={handlePinEmailSubmit} className="space-y-4">
                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-gray-700 mb-1">
                    メールアドレス
                  </label>
                  <input
                    type="email"
                    id="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {isLoading ? '送信中...' : 'PINコードを送信'}
                </button>
              </form>
            </div>
          )}

          {/* PIN Code: コード入力 */}
          {authStep === 'pin-verify' && (
            <div>
              <button
                onClick={() => setAuthStep('pin-email')}
                className="mb-4 flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
                戻る
              </button>

              <p className="mb-4 text-sm text-gray-600">
                <span className="font-semibold">{email}</span> に送信された6桁のPINコードを入力してください。
              </p>

              <form onSubmit={handlePinVerify} className="space-y-4">
                <div>
                  <label htmlFor="pin" className="block text-sm font-medium text-gray-700 mb-1">
                    PINコード
                  </label>
                  <input
                    type="text"
                    id="pin"
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="123456"
                    maxLength={6}
                    required
                    className="w-full rounded-lg border border-gray-300 px-4 py-2 text-center text-2xl tracking-widest text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading || pinCode.length !== 6}
                  className="w-full rounded-lg bg-blue-600 px-4 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                >
                  {isLoading ? 'ログイン中...' : 'ログイン'}
                </button>

                <button
                  type="button"
                  onClick={() => setAuthStep('pin-email')}
                  className="w-full text-center text-sm text-blue-600 hover:underline"
                >
                  PINコードを再送信
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </>
  );
}

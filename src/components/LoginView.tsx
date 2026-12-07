import { useState } from 'react';
import { KeyRound, Loader2 } from 'lucide-react';
import {
  DEMO_ACCOUNTS,
  registerWithIdPasswordFirebase,
  signInWithGoogleFirebase,
  signInWithIdPasswordFirebase,
} from '../lib/auth';
import { isFirebaseConfigured } from '../lib/firebase';
import type { UserAccount } from '../types/curriculum';

interface LoginViewProps {
  onDemoLogin: (user: UserAccount) => void;
}

export function LoginView({ onDemoLogin }: LoginViewProps) {
  const [authTab, setAuthTab] = useState<'idpass' | 'google'>('idpass');
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const handleIdPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (signingIn) return;
    setSigningIn(true);
    setAuthError(null);
    try {
      if (isRegisterMode) {
        await registerWithIdPasswordFirebase(loginId, password);
      } else {
        await signInWithIdPasswordFirebase(loginId, password);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'ログインに失敗しました。時間をおいて再度お試しください。'
      );
      setSigningIn(false);
    }
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogleFirebase();
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'ログインに失敗しました。時間をおいて再度お試しください。'
      );
      setSigningIn(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F4] px-4 py-12">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-[0_2px_12px_rgba(15,23,42,0.06)]">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-700 text-base font-bold tracking-tight text-white">
            M
          </div>
          <h1 className="mt-4 text-lg font-bold tracking-tight text-slate-900">
            マスステップ
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            ステップアップ式 デジタル数学学習
          </p>
        </div>

        {isFirebaseConfigured ? (
          <div className="mt-7">
            {/* Login Method Tabs */}
            <div className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('idpass');
                  setAuthError(null);
                }}
                className={`rounded-lg py-2 transition ${
                  authTab === 'idpass'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                ID・パスワード
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('google');
                  setAuthError(null);
                }}
                className={`rounded-lg py-2 transition ${
                  authTab === 'google'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Googleアカウント
              </button>
            </div>

            {authTab === 'idpass' ? (
              <form onSubmit={handleIdPasswordSubmit} className="mt-5 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800">
                    {isRegisterMode ? '新規アカウント作成' : 'IDでログイン'}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsRegisterMode((prev) => !prev);
                      setAuthError(null);
                    }}
                    className="font-semibold text-teal-700 hover:underline"
                  >
                    {isRegisterMode ? '登録済みの方はこちら' : 'はじめての方（新規登録）'}
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    ログインID または 学校メールアドレス
                  </label>
                  <input
                    type="text"
                    autoComplete="username"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    placeholder="例：1-2-15 または xxx@kiryo.ac.jp"
                    disabled={signingIn}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    パスワード（6文字以上）
                  </label>
                  <input
                    type="password"
                    autoComplete={isRegisterMode ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="6文字以上の英数字"
                    disabled={signingIn}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={signingIn || !loginId.trim() || !password}
                  className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4" />
                  )}
                  <span>{isRegisterMode ? 'このIDで登録してはじめる' : 'ログイン'}</span>
                </button>

                <p className="text-[11px] leading-relaxed text-slate-500">
                  ※ メールへの確認コード送信はありません。Gmailが使えない学校アカウントでもそのまま利用できます。
                </p>
              </form>
            ) : (
              <div className="mt-5 space-y-3">
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={handleGoogleLogin}
                  className="flex w-full items-center justify-center gap-2.5 rounded-xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {signingIn ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#EA4335"
                        d="M12 5c1.6 0 3 .6 4.1 1.6l3.1-3.1C17.3 1.7 14.8 1 12 1 7.4 1 3.5 3.6 1.6 7.4l3.7 2.8C6.2 7.2 8.9 5 12 5z"
                      />
                      <path
                        fill="#4285F4"
                        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.3 14.8c-.2-.8-.4-1.8-.4-2.8s.1-2 .4-2.8L1.6 6.4C.6 8.1 0 10 0 12s.6 3.9 1.6 5.6l3.7-2.8z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3.1 0-5.8-2.1-6.7-5l-3.7 2.8C3.5 20.4 7.4 23 12 23z"
                      />
                    </svg>
                  )}
                  <span>Googleアカウントでログイン</span>
                </button>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  ※ Gmail確認コードが出て進めない場合は、左の「ID・パスワード」タブから登録・ログインしてください。
                </p>
              </div>
            )}

            {authError && (
              <p className="mt-4 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {authError}
              </p>
            )}
          </div>
        ) : (
          <div className="mt-7 space-y-2">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.id}
                type="button"
                onClick={() => onDemoLogin(account)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-left text-xs transition hover:border-slate-400 hover:bg-slate-50"
              >
                <span className="font-semibold text-slate-900">{account.name}</span>
                <span className="text-slate-500">
                  {account.role === 'teacher' ? '教員' : '生徒'}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

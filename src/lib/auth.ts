import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  type User as FirebaseUser,
} from 'firebase/auth';
import type { UserAccount } from '../types/curriculum';
import { auth, googleProvider, isFirebaseConfigured } from './firebase';

export interface FirebaseIdentity {
  uid: string;
  name: string;
  email: string;
}

export const DEMO_ACCOUNTS: UserAccount[] = [
  {
    id: 'stu-001',
    name: '佐藤 健太',
    email: 'k.sato@school.ed.jp',
    role: 'student',
    classLabel: '高校3年 2組',
    initials: '佐',
  },
  {
    id: 'stu-002',
    name: '鈴木 葵',
    email: 'a.suzuki@school.ed.jp',
    role: 'student',
    classLabel: '高校3年 2組',
    initials: '鈴',
  },
  {
    id: 'stu-003',
    name: '高橋 蓮',
    email: 'r.takahashi@school.ed.jp',
    role: 'student',
    classLabel: '高校3年 1組',
    initials: '高',
  },
  {
    id: 'tch-001',
    name: '山田 太郎 先生',
    email: 'tmashiko@kiryo.ac.jp',
    role: 'teacher',
    classLabel: '数学科 担当',
    initials: '山',
  },
];

const AUTH_STORAGE_KEY = 'mathstep_auth_user_id_v1';

function toIdentity(fbUser: FirebaseUser): FirebaseIdentity {
  const email = fbUser.email ?? '';
  const name = fbUser.displayName || email.split('@')[0] || 'ユーザー';
  return {
    uid: fbUser.uid,
    name,
    email,
  };
}

export async function signInWithGoogleFirebase(): Promise<FirebaseIdentity> {
  if (!isFirebaseConfigured || !auth || !googleProvider) {
    throw new Error('クラウド認証が設定されていません。');
  }
  const cred = await signInWithPopup(auth, googleProvider);
  return toIdentity(cred.user);
}

/**
 * 入力されたログインID（例: "s10215"）または学校メールアドレスを Firebase Auth 用のメール形式へ正規化する
 * ※ Gmail への確認コード送信は一切発生しません
 */
function normalizeLoginIdentifier(rawId: string): string {
  const trimmed = rawId.trim().toLowerCase();
  if (!trimmed) {
    throw new Error('ログインID（またはメールアドレス）を入力してください。');
  }
  if (trimmed.includes('@')) {
    if (!/^[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(trimmed)) {
      throw new Error('メールアドレスの形式が正しくありません。');
    }
    return trimmed;
  }
  if (!/^[a-z0-9._+-]{2,40}$/.test(trimmed)) {
    throw new Error('ログインIDは半角英数字・記号（._-）で2文字以上入力してください。');
  }
  return `${trimmed}@mathstep.jp`;
}

function formatAuthError(err: unknown): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  switch (code) {
    case 'auth/email-already-in-use':
      return 'このID（またはメールアドレス）はすでに登録されています。「ログイン」から入ってください。';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'IDまたはパスワードが正しくありません。はじめての方は「新規登録」をお選びください。';
    case 'auth/weak-password':
      return 'パスワードは6文字以上で入力してください。';
    case 'auth/invalid-email':
      return 'ログインIDまたはメールアドレスの形式を確認してください（半角英数字）。';
    case 'auth/too-many-requests':
      return '試行回数が多いため一時的に制限されています。少し時間を置いてお試しください。';
    case 'auth/operation-not-allowed':
      return 'ID・パスワード認証がFirebase側で未有効化です。管理者設定を反映中ですので少しお待ちください。';
    default:
      return err instanceof Error
        ? err.message
        : 'ログインに失敗しました。時間をおいて再度お試しください。';
  }
}

export async function signInWithIdPasswordFirebase(
  rawId: string,
  password: string
): Promise<FirebaseIdentity> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('クラウド認証が設定されていません。');
  }
  const email = normalizeLoginIdentifier(rawId);
  if (!password || password.length < 6) {
    throw new Error('パスワードは6文字以上で入力してください。');
  }
  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    return toIdentity(cred.user);
  } catch (err) {
    throw new Error(formatAuthError(err));
  }
}

export async function registerWithIdPasswordFirebase(
  rawId: string,
  password: string
): Promise<FirebaseIdentity> {
  if (!isFirebaseConfigured || !auth) {
    throw new Error('クラウド認証が設定されていません。');
  }
  const email = normalizeLoginIdentifier(rawId);
  if (!password || password.length < 6) {
    throw new Error('パスワードは6文字以上で入力してください。');
  }
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);
    return toIdentity(cred.user);
  } catch (err) {
    throw new Error(formatAuthError(err));
  }
}

export async function signOutFirebase(): Promise<void> {
  if (isFirebaseConfigured && auth) {
    await signOut(auth);
  }
  clearUserSession();
}

export function subscribeFirebaseAuth(
  cb: (identity: FirebaseIdentity | null) => void
): () => void {
  if (!isFirebaseConfigured || !auth) {
    return () => {};
  }
  return onAuthStateChanged(auth, (fbUser) => {
    cb(fbUser ? toIdentity(fbUser) : null);
  });
}

export function getSavedUser(): UserAccount | null {
  try {
    const savedId = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!savedId) return null;
    return DEMO_ACCOUNTS.find((acc) => acc.id === savedId) ?? null;
  } catch {
    return null;
  }
}

export function saveUserSession(user: UserAccount): void {
  try {
    localStorage.setItem(AUTH_STORAGE_KEY, user.id);
  } catch {
    // Ignore storage errors
  }
}

export function clearUserSession(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getStudentAccounts(): UserAccount[] {
  return DEMO_ACCOUNTS.filter((acc) => acc.role === 'student');
}

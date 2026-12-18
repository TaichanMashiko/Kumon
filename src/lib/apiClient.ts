import { auth } from './firebase';

/**
 * Firebase ログイン中の ID トークンを Authorization: Bearer ヘッダーに自動付与する
 */
export async function buildAuthJsonHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    const token = await auth?.currentUser?.getIdToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  } catch {
    // Ignore token fetch errors; server will return 401 if required
  }
  return headers;
}

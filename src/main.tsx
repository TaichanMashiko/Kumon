import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';

// アップデート直後に古いタブが旧ハッシュのJSチャンク取得に失敗した場合、
// 無限ループしないよう30秒に1回まで安全に最新ページへ再読み込みして自動復旧する
window.addEventListener('vite:preloadError', (event) => {
  event.preventDefault();
  const reloadKey = 'mathstep_last_chunk_reload_at';
  try {
    const last = Number(sessionStorage.getItem(reloadKey) || '0');
    const now = Date.now();
    if (!last || now - last > 30_000) {
      sessionStorage.setItem(reloadKey, String(now));
      window.location.reload();
    }
  } catch {
    window.location.reload();
  }
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>
);

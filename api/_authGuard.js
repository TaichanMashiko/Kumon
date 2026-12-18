// Shared Firebase Auth ID Token verification & sliding-window rate limiter
// Protects all Gemini / GitHub Vercel Serverless Functions from unauthenticated abuse & DDoS

const DEFAULT_FIREBASE_WEB_API_KEY = 'AIzaSyAYgoSCXsyllRQU3rrTC3M-Dh7h4G_FaVc';

// Warm-instance in-memory sliding-window buckets (key -> timestamps[])
const rateBuckets = new Map();
// Short-lived verified token cache (tokenHash -> { uid, email, expMs })
const verifiedTokenCache = new Map();

function getClientIp(req) {
  const xff = req.headers?.['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) {
    return xff.split(',')[0].trim();
  }
  const realIp = req.headers?.['x-real-ip'];
  if (typeof realIp === 'string' && realIp.trim()) {
    return realIp.trim();
  }
  return req.socket?.remoteAddress || 'unknown';
}

function extractBearerToken(req) {
  const authHeader = req.headers?.authorization || req.headers?.Authorization || '';
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  if (req.body && typeof req.body.idToken === 'string' && req.body.idToken.trim()) {
    return req.body.idToken.trim();
  }
  return '';
}

function pruneMapIfLarge(map, maxEntries = 2000) {
  if (map.size <= maxEntries) return;
  const now = Date.now();
  for (const [k, v] of map.entries()) {
    if (Array.isArray(v)) {
      if (v.length === 0 || now - v[v.length - 1] > 15 * 60 * 1000) {
        map.delete(k);
      }
    } else if (v && typeof v.expMs === 'number' && v.expMs <= now) {
      map.delete(k);
    }
  }
}

function checkBucket(key, limit, windowMs) {
  const now = Date.now();
  const cutoff = now - windowMs;
  const list = rateBuckets.get(key) || [];
  const active = list.filter((ts) => ts > cutoff);
  if (active.length >= limit) {
    const oldest = active[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    rateBuckets.set(key, active);
    return { allowed: false, retryAfterSec, remaining: 0 };
  }
  active.push(now);
  rateBuckets.set(key, active);
  pruneMapIfLarge(rateBuckets);
  return { allowed: true, retryAfterSec: 0, remaining: Math.max(0, limit - active.length) };
}

async function verifyFirebaseIdToken(idToken) {
  if (!idToken || idToken.length < 20 || idToken.length > 4096) {
    return { ok: false, reason: 'missing_or_malformed_token' };
  }

  const now = Date.now();
  const cached = verifiedTokenCache.get(idToken);
  if (cached && cached.expMs > now) {
    return { ok: true, uid: cached.uid, email: cached.email };
  }

  const firebaseApiKey = (
    process.env.VITE_FIREBASE_API_KEY ||
    process.env.FIREBASE_WEB_API_KEY ||
    DEFAULT_FIREBASE_WEB_API_KEY
  ).trim();

  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseApiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
        signal: AbortSignal.timeout(4500),
      }
    );

    if (!res.ok) {
      return { ok: false, reason: `invalid_token_${res.status}` };
    }

    const data = await res.json().catch(() => ({}));
    const user = Array.isArray(data?.users) ? data.users[0] : null;
    if (!user?.localId) {
      return { ok: false, reason: 'user_not_found' };
    }

    const entry = {
      uid: String(user.localId),
      email: String(user.email || ''),
      expMs: now + 5 * 60 * 1000, // Cache verified token for 5 min
    };
    verifiedTokenCache.set(idToken, entry);
    pruneMapIfLarge(verifiedTokenCache, 1000);
    return { ok: true, uid: entry.uid, email: entry.email };
  } catch (err) {
    return {
      ok: false,
      reason: `verify_network_error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

/**
 * すべてのAPIエンドポイント先頭で呼び出す認証＆レート制限ガード
 * - 未ログイン・不正トークンは HTTP 401 で即遮断
 * - ユーザー単位＆IP単位のスライディングウィンドウ制限超過は HTTP 429 で遮断
 */
export async function requireAuthAndRateLimit(req, res, options = {}) {
  const {
    route = 'api',
    maxPerUser = 20,
    maxPerIp = 50,
    windowMs = 5 * 60 * 1000,
    maxBodyBytes = 250_000,
  } = options;

  // 1. 過剰なペイロードによる DoS 防止
  try {
    const approxBytes = Buffer.byteLength(JSON.stringify(req.body || {}), 'utf8');
    if (approxBytes > maxBodyBytes) {
      res.status(413).json({
        error: '送信データが大きすぎます。内容を短くしてからお試しください。',
      });
      return null;
    }
  } catch {
    res.status(400).json({ error: 'リクエスト形式が不正です。' });
    return null;
  }

  // 2. IP単位レート制限（認証エンドポイントへの総当たり攻撃も防ぐ）
  const clientIp = getClientIp(req);
  const ipCheck = checkBucket(`${route}:ip:${clientIp}`, maxPerIp, windowMs);
  if (!ipCheck.allowed) {
    res.setHeader('Retry-After', String(ipCheck.retryAfterSec));
    res.status(429).json({
      error: `アクセスが集中しています。${ipCheck.retryAfterSec}秒ほど待ってからもう一度お試しください。`,
    });
    return null;
  }

  // 3. Firebase Auth ID Token 検証（ログイン必須）
  const idToken = extractBearerToken(req);
  if (!idToken) {
    res.status(401).json({
      error: 'ログイン認証が必要です。アプリにログインしてからご利用ください。',
    });
    return null;
  }

  const verified = await verifyFirebaseIdToken(idToken);
  if (!verified.ok) {
    res.status(401).json({
      error: '認証トークンが無効または期限切れです。ページを再読み込みしてお試しください。',
    });
    return null;
  }

  // 4. ユーザー単位レート制限
  const userCheck = checkBucket(`${route}:uid:${verified.uid}`, maxPerUser, windowMs);
  if (!userCheck.allowed) {
    res.setHeader('Retry-After', String(userCheck.retryAfterSec));
    res.status(429).json({
      error: `短時間にリクエストが集中しています。${userCheck.retryAfterSec}秒ほど待ってからもう一度お試しください。`,
    });
    return null;
  }

  res.setHeader('X-RateLimit-Remaining', String(userCheck.remaining));
  return { uid: verified.uid, email: verified.email, clientIp };
}

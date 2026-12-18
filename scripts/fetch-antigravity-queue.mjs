#!/usr/bin/env node
/**
 * Antigravity 実装キュー（GitHub Issue label: antigravity-implement）の未処理一覧を取得するヘルパー
 */
const REPO = process.env.GITHUB_REPO || 'TaichanMashiko/Kumon';
const LABEL = process.env.QUEUE_LABEL || 'antigravity-implement';

async function main() {
  const url = `https://api.github.com/repos/${REPO}/issues?state=open&labels=${encodeURIComponent(
    LABEL
  )}&per_page=30&sort=created&direction=asc`;

  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': 'mathstep-antigravity-queue',
  };
  if (process.env.GITHUB_TOKEN) {
    headers.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  }

  const res = await fetch(url, { headers });
  if (!res.ok) {
    const txt = await res.text().catch(() => '');
    console.error(`[queue] GitHub API エラー (${res.status}): ${txt.slice(0, 200)}`);
    process.exit(1);
  }

  const issues = await res.json();
  const realIssues = (Array.isArray(issues) ? issues : []).filter((i) => !i.pull_request);

  if (realIssues.length === 0) {
    console.log(JSON.stringify({ count: 0, items: [] }, null, 2));
    return;
  }

  const items = realIssues.map((i) => ({
    number: i.number,
    title: i.title,
    url: i.html_url,
    labels: (i.labels || []).map((l) => (typeof l === 'string' ? l : l.name)),
    createdAt: i.created_at,
    body: i.body || '',
  }));

  console.log(JSON.stringify({ count: items.length, items }, null, 2));
}

main().catch((err) => {
  console.error('[queue] 取得エラー:', err);
  process.exit(1);
});

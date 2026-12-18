#!/usr/bin/env node
/**
 * 生徒からの不具合・改善報告 → AI自動修正 → 全704ステップ監査＆ビルド検証 → 自動デプロイ用エンジン
 *
 * - 生徒報告（stepId / category / message）から関連ソースファイルを自動特定
 * - Gemini API（最新3.xモデル自動探索）で最小・安全な修正パッチを生成
 * - 変更適用後、`npm run audit:curriculum` + `npm run build` を必須検証
 * - 検証失敗時はエラー内容をフィードバックして最大3回まで自己修復リトライ
 * - 3回失敗した場合は自動ロールバックし、壊れたコードは絶対に main へ出さない
 * - 成功時は `logs/auto-fix-changelog.md` と `public/auto-fix-changelog.json` へ変更報告を記録
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { execSync } from 'node:child_process';
import {
  callGeminiRobust,
  extractGeminiText,
  getGeminiApiKey,
} from '../api/_gemini.js';

const ROOT_DIR = process.cwd();
const CHANGELOG_MD = path.join(ROOT_DIR, 'logs', 'auto-fix-changelog.md');
const CHANGELOG_JSON = path.join(ROOT_DIR, 'public', 'auto-fix-changelog.json');
const RESULT_PATH = path.join(ROOT_DIR, '.auto-fix-result.json');

const ALLOWED_PATH_PREFIXES = [
  'src/App.tsx',
  'src/components/',
  'src/curriculum/',
  'src/index.css',
  'src/types/curriculum.ts',
  'src/lib/store.ts',
  'src/lib/goalCalculator.ts',
  'src/lib/testScopeUtils.ts',
  'src/lib/primeSearch.ts',
  'src/lib/rankSystem.ts',
  'api/ask-gemini.js',
  'api/diagnose-remediation.js',
];

const BLOCKED_PATH_PATTERNS = [
  /^firestore\.rules$/,
  /^\.github\//,
  /^scripts\//,
  /^package(-lock)?\.json$/,
  /^src\/lib\/(firebase|auth|firestoreSync)\.ts$/,
  /^api\/(_gemini|triage-feedback|trigger-implement)\.js$/,
];

function isAllowedEditPath(relPath) {
  const normalized = String(relPath || '').replace(/\\/g, '/').replace(/^\.\//, '');
  if (!normalized || normalized.includes('..') || path.isAbsolute(normalized)) {
    return false;
  }
  if (BLOCKED_PATH_PATTERNS.some((re) => re.test(normalized))) {
    return false;
  }
  return ALLOWED_PATH_PREFIXES.some(
    (prefix) => normalized === prefix || normalized.startsWith(prefix)
  );
}

function parseArgs() {
  const args = process.argv.slice(2);
  const getFlag = (name) => {
    const idx = args.indexOf(`--${name}`);
    return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : '';
  };
  return {
    category: getFlag('category') || process.env.REPORT_CATEGORY || '不具合報告',
    stepId: getFlag('step-id') || process.env.REPORT_STEP_ID || '',
    stepTitle: getFlag('step-title') || process.env.REPORT_STEP_TITLE || '',
    message: getFlag('message') || process.env.REPORT_MESSAGE || '',
    visualSummary: getFlag('visual-summary') || process.env.REPORT_VISUAL_SUMMARY || '',
    teacherComment: getFlag('teacher-comment') || process.env.REPORT_TEACHER_COMMENT || '',
    triggeredBy: getFlag('triggered-by') || process.env.REPORT_TRIGGERED_BY || 'student-auto',
    issueNumber: getFlag('issue-number') || process.env.REPORT_ISSUE_NUMBER || '',
    dryRun: args.includes('--dry-run') || process.env.DRY_RUN === '1',
  };
}

async function readFileSafe(relPath, maxChars = 28000) {
  try {
    const content = await fs.readFile(path.join(ROOT_DIR, relPath), 'utf8');
    if (content.length <= maxChars) return content;
    return `${content.slice(0, maxChars)}\n/* ... truncated (${content.length} chars total) ... */`;
  } catch {
    return null;
  }
}

function extractMatchingBlocks(source, keywords, maxChars = 18000) {
  if (!source) return '';
  const lines = source.split('\n');
  const hitLineNums = new Set();

  for (let i = 0; i < lines.length; i += 1) {
    const lineLower = lines[i].toLowerCase();
    if (keywords.some((kw) => kw && lineLower.includes(kw.toLowerCase()))) {
      for (let j = Math.max(0, i - 15); j <= Math.min(lines.length - 1, i + 45); j += 1) {
        hitLineNums.add(j);
      }
    }
  }

  if (hitLineNums.size === 0) {
    return source.slice(0, Math.min(maxChars, 8000));
  }

  const sorted = Array.from(hitLineNums).sort((a, b) => a - b);
  let out = '';
  let prev = -2;
  for (const ln of sorted) {
    if (ln > prev + 1) out += `\n// --- line ${ln + 1} ---\n`;
    out += `${lines[ln]}\n`;
    prev = ln;
    if (out.length >= maxChars) break;
  }
  return out;
}

async function collectRelevantContext(report) {
  const combined = `${report.category} ${report.stepId} ${report.stepTitle} ${report.message} ${report.visualSummary} ${report.teacherComment}`;
  const files = new Map();

  const addFull = async (relPath, maxChars = 26000) => {
    if (files.has(relPath)) return;
    const text = await readFileSafe(relPath, maxChars);
    if (text !== null) files.set(relPath, text);
  };

  // UI / CSS / 数式 / SVG / 表示崩れ
  if (/(√|ルート|数式|katex|svg|図|表示|崩れ|画面|見にく|レイアウト|デザイン|色|ボタン)/i.test(combined)) {
    await addFull('src/index.css', 12000);
    await addFull('src/components/MarkdownMath.tsx', 12000);
    await addFull('src/components/StudentDashboard.tsx', 36000);
  }

  // AI先生・チャット
  if (/(ai|質問|チャット|答え|ヒント|対話|誘導|先生.*解説)/i.test(combined)) {
    await addFull('api/ask-gemini.js', 16000);
    await addFull('src/components/AiTutorPanel.tsx', 16000);
  }

  // 教員画面
  if (/(教員|先生画面|生徒一覧|検索|クラス|採点)/i.test(combined)) {
    await addFull('src/components/TeacherDashboard.tsx', 42000);
  }

  // 登録・ログイン・名前・カタカナ
  if (/(登録|ログイン|名前|カタカナ|カナ|学年|組|出席番号)/i.test(combined)) {
    await addFull('src/components/RoleSetupView.tsx', 16000);
    await addFull('src/components/LoginView.tsx', 12000);
  }

  // アバター・ランク・レベル表示
  if (/(レベル|ランク|アバター|キャラ|xp|進度)/i.test(combined)) {
    await addFull('src/components/StudentAvatarCard.tsx', 14000);
    await addFull('src/components/StudentDashboard.tsx', 36000);
  }

  // 問題生成・解説・例題・数学的な誤り
  const needsCurriculum =
    Boolean(report.stepId) ||
    /(問題|解答|答え|解説|例題|重複|同じ|類題|やり直し|計算|有理化|複素数|三角|微分|積分|確率|方程式|因数分解|図形|ベクトル|数列)/i.test(
      combined
    );

  if (needsCurriculum) {
    const searchTokens = [];
    if (report.stepId) searchTokens.push(report.stepId);
    if (report.stepTitle) {
      for (const tok of report.stepTitle.split(/[（）()・\s／/]+/).filter((t) => t.length >= 2)) {
        searchTokens.push(tok);
      }
    }
    for (const kw of [
      '複素数',
      '有理化',
      '簡単化',
      '合成',
      '三角',
      '微分',
      '積分',
      '確率',
      '因数分解',
      '展開',
      '方程式',
      '不等式',
      'ベクトル',
      '数列',
      '円周角',
      '相似',
      'チェバ',
      'メネラウス',
    ]) {
      if (combined.includes(kw)) searchTokens.push(kw);
    }

    // stepId のプレフィックスからカタログファイルを特定
    const catalogCandidates = report.stepId.startsWith('E')
      ? ['src/curriculum/elementaryCatalog.ts']
      : report.stepId.startsWith('J')
      ? ['src/curriculum/juniorHighCatalog.ts']
      : report.stepId.startsWith('H') || report.stepId.startsWith('UNIV')
      ? ['src/curriculum/highSchoolCatalog.ts']
      : [
          'src/curriculum/elementaryCatalog.ts',
          'src/curriculum/juniorHighCatalog.ts',
          'src/curriculum/highSchoolCatalog.ts',
        ];

    for (const catPath of catalogCandidates) {
      const src = await readFileSafe(catPath, 200000);
      if (src) {
        const snippet = extractMatchingBlocks(src, searchTokens, 12000);
        if (snippet) files.set(catPath, snippet);
        // 見つかった template 名も検索トークンに追加
        const tplMatches = snippet.match(/template(?:Fn)?:\s*['"]([a-z0-9_]+)['"]/g) || [];
        for (const tm of tplMatches) {
          const m = tm.match(/['"]([a-z0-9_]+)['"]/);
          if (m) searchTokens.push(m[1]);
        }
      }
    }

    for (const enginePath of [
      'src/curriculum/mathEngine.ts',
      'src/curriculum/examEngine.ts',
      'src/curriculum/workedExamples.ts',
    ]) {
      const src = await readFileSafe(enginePath, 250000);
      if (src) {
        const snippet = extractMatchingBlocks(src, searchTokens, 16000);
        if (snippet) files.set(enginePath, snippet);
      }
    }
  }

  // 何もヒットしなかった場合は主要画面を渡す
  if (files.size === 0) {
    await addFull('src/components/StudentDashboard.tsx', 30000);
    await addFull('src/components/MarkdownMath.tsx', 12000);
    await addFull('src/index.css', 12000);
  }

  return files;
}

function runVerification() {
  const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  try {
    const auditOut = execSync(`${npmCmd} run audit:curriculum`, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 60000,
    });
    const buildOut = execSync(`${npmCmd} run build`, {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      stdio: 'pipe',
      timeout: 180000,
    });
    return { ok: true, output: `${auditOut}\n${buildOut}` };
  } catch (err) {
    const stdout = err?.stdout ? String(err.stdout) : '';
    const stderr = err?.stderr ? String(err.stderr) : '';
    return {
      ok: false,
      output: `${stdout}\n${stderr}`.trim().slice(-3500),
    };
  }
}

function restoreFiles(filePaths) {
  for (const relPath of filePaths) {
    try {
      execSync(`git checkout -- "${relPath}"`, { cwd: ROOT_DIR, stdio: 'pipe' });
    } catch {
      // ignore
    }
  }
}

async function applyEdits(edits) {
  const touched = [];
  for (const edit of edits) {
    if (!edit || !isAllowedEditPath(edit.path)) {
      throw new Error(`許可されていないパスへの変更は拒否されました: ${edit?.path}`);
    }
    if (typeof edit.target !== 'string' || !edit.target || typeof edit.replacement !== 'string') {
      throw new Error(`不正なパッチ形式です: ${edit.path}`);
    }
    const abs = path.join(ROOT_DIR, edit.path);
    const current = await fs.readFile(abs, 'utf8');
    if (!current.includes(edit.target)) {
      throw new Error(
        `パッチ適用失敗 (${edit.path}): target がファイル内に完全一致しませんでした。`
      );
    }
    const next = current.replace(edit.target, edit.replacement);
    await fs.writeFile(abs, next, 'utf8');
    if (!touched.includes(edit.path)) touched.push(edit.path);
  }
  return touched;
}

async function recordChangelog(report, fixInfo, touchedFiles, usedModel) {
  const nowIso = new Date().toISOString();
  const dateJp = new Date().toLocaleString('ja-JP', { timeZone: 'Asia/Tokyo' });

  // 1. public/auto-fix-changelog.json（教員画面からも閲覧可能）
  let history = [];
  try {
    const raw = await fs.readFile(CHANGELOG_JSON, 'utf8');
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) history = parsed;
  } catch {
    history = [];
  }

  const entry = {
    id: `autofix-${Date.now()}`,
    appliedAt: nowIso,
    issueNumber: report.issueNumber || '',
    category: report.category,
    stepId: report.stepId,
    stepTitle: report.stepTitle,
    reportExcerpt: report.message.trim().slice(0, 140),
    teacherComment: report.teacherComment ? report.teacherComment.trim().slice(0, 300) : '',
    triggeredBy: report.triggeredBy || 'student-auto',
    model: usedModel || 'gemini',
    rootCause: fixInfo.rootCause || '',
    summary: fixInfo.summary || '',
    filesChanged: touchedFiles,
    verifiedAudit: true,
    verifiedBuild: true,
  };
  history.unshift(entry);
  await fs.mkdir(path.dirname(CHANGELOG_JSON), { recursive: true });
  await fs.writeFile(CHANGELOG_JSON, JSON.stringify(history.slice(0, 100), null, 2), 'utf8');

  // 2. logs/auto-fix-changelog.md
  await fs.mkdir(path.dirname(CHANGELOG_MD), { recursive: true });
  let existingMd = '';
  try {
    existingMd = await fs.readFile(CHANGELOG_MD, 'utf8');
  } catch {
    existingMd = '# 自動不具合修正・デプロイ履歴\n\n生徒からの報告や教員の実装指示をもとにAIが自動実装・修正し、全880ステップ監査＆ビルド検証を通過して本番デプロイされた変更点の一覧です。\n';
  }

  const block = [
    '',
    `## ${dateJp}${report.issueNumber ? ` (Issue #${report.issueNumber})` : ''}`,
    `- **生徒報告**: ${report.message.trim().replace(/\n/g, ' ')}`,
    report.teacherComment
      ? `- **先生の追加指示**: ${report.teacherComment.trim().replace(/\n/g, ' ')}`
      : null,
    report.stepId ? `- **対象ステップ**: \`${report.stepId}\` ${report.stepTitle}` : null,
    `- **実行モデル**: \`${usedModel || 'gemini'}\``,
    `- **原因・方針**: ${fixInfo.rootCause}`,
    `- **変更内容**: ${fixInfo.summary}`,
    `- **変更ファイル**: ${touchedFiles.map((f) => `\`${f}\``).join(', ')}`,
    `- **自動検証**: \`audit:curriculum\`（全880ステップ 0エラー）＆ \`tsc -b && vite build\` パス`,
  ]
    .filter(Boolean)
    .join('\n');

  await fs.writeFile(CHANGELOG_MD, `${existingMd.trimEnd()}\n${block}\n`, 'utf8');
}

async function main() {
  const report = parseArgs();
  if (!report.message.trim() && !report.teacherComment.trim()) {
    console.log('[auto-fix] 報告内容が空のため終了します。');
    await fs.writeFile(RESULT_PATH, JSON.stringify({ fixed: false, reason: 'empty_message' }, null, 2));
    return;
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    console.error('[auto-fix] GEMINI_API_KEY が未設定です。');
    await fs.writeFile(RESULT_PATH, JSON.stringify({ fixed: false, reason: 'missing_api_key' }, null, 2));
    process.exit(1);
  }

  const contextFiles = await collectRelevantContext(report);
  const fileBundle = Array.from(contextFiles.entries())
    .map(([filePath, content]) => `=== FILE: ${filePath} ===\n${content}`)
    .join('\n\n');

  const basePrompt = `あなたは数学学習アプリ「マスステップ」（React + TypeScript + Vite + Tailwind CSS + KaTeX + Vercel Functions）の自律修正エンジニアAIです。
生徒から届いた以下の不具合・改善報告を調査し、最小限かつ確実なコード修正パッチをJSONで出力してください。

【絶対ルール】
1. 学習の質（自習モード90%合格基準・スモールステップ徹底・AIが答えを直接教えない方針）を絶対に下げないこと。
2. 変更してよいファイルは \`src/components/**\`, \`src/curriculum/**\`, \`src/index.css\`, \`src/lib/store.ts\`, \`api/ask-gemini.js\`, \`api/diagnose-remediation.js\` のみ。
3. \`edits\` の \`target\` は既存ファイル内の**完全一致する一意の文字列**にすること（省略記号 \`...\` は絶対禁止）。
4. すでに修正済みで変更不要な場合や、報告内容が曖昧・再現不能でコード修正すべきでない場合は \`"canFix": false\` を返すこと。
5. すべてのUI文言は自然な日本語にすること。数式は KaTeX 記法（\`$...$\`）を守り、\`src/index.css\` に \`.math-markdown svg\` のような KaTeX の内部SVGを壊すルールを書かないこと。
6. TypeScript/JavaScript のテンプレートリテラル内の \`\${...}\` や波括弧 \`{\` \`}\`、エスケープ \`\\\\\` を絶対に壊さないこと。必要最小限の数行だけを変更する安全なパッチにすること。

【生徒からの報告】
- カテゴリ: ${report.category}
- 対象ステップ: ${report.stepId ? `${report.stepId} (${report.stepTitle})` : '全体'}
- 内容:
${report.message.trim() || '（記載なし）'}${
  report.visualSummary
    ? `\n- 添付スクリーンショットの画像解析結果（実際の画面状態）:\n${report.visualSummary.trim()}`
    : ''
}${
  report.teacherComment
    ? `\n\n【先生からの追加要望・実装指示（最優先で丁寧に反映すること）】\n${report.teacherComment.trim()}`
    : ''
}${
  report.triggeredBy === 'teacher'
    ? '\n\n※ このリクエストは教員が「これを実装する」ボタンで明示的に実装を承認した要望です。実現可能であれば積極的に実装してください。'
    : ''
}

【関連ソースコード】
${fileBundle}

【出力形式（JSONのみ・コードブロック不要）】
{
  "canFix": true,
  "rootCause": "根本原因を日本語で簡潔に説明",
  "summary": "何を変更したかを日本語で1〜2文で説明",
  "edits": [
    {
      "path": "src/...",
      "target": "置換対象の完全一致コード",
      "replacement": "置換後のコード"
    }
  ]
}`;

  let lastFeedback = '';
  const MAX_ATTEMPTS = 4;

  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    console.log(`[auto-fix] Attempt ${attempt}/${MAX_ATTEMPTS}...`);
    const prompt = lastFeedback
      ? `${basePrompt}\n\n【前回(Attempt ${attempt - 1})の検証エラー — このエラーを完全に解消したパッチを出し直してください】\n${lastFeedback}`
      : basePrompt;

    const result = await callGeminiRobust(apiKey, {
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: 'application/json',
        maxOutputTokens: 4096,
      },
    });

    if (!result.ok) {
      lastFeedback = `Gemini API 呼び出し失敗: status=${result.status}`;
      continue;
    }

    let parsed;
    try {
      const rawText = extractGeminiText(result.data)
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();
      parsed = JSON.parse(rawText);
    } catch (e) {
      lastFeedback = `JSONパースエラー: ${e.message}`;
      continue;
    }

    if (!parsed?.canFix || !Array.isArray(parsed.edits) || parsed.edits.length === 0) {
      const reason = parsed?.rootCause || parsed?.summary || '修正不要または再現不能と判定';
      console.log(`[auto-fix] スキップ: ${reason}`);
      await fs.writeFile(
        RESULT_PATH,
        JSON.stringify({ fixed: false, reason, model: result.model }, null, 2)
      );
      return;
    }

    if (report.dryRun) {
      console.log('[auto-fix] DRY RUN 成功:', JSON.stringify(parsed, null, 2));
      await fs.writeFile(
        RESULT_PATH,
        JSON.stringify({ fixed: false, dryRun: true, proposal: parsed }, null, 2)
      );
      return;
    }

    let touchedFiles = [];
    try {
      touchedFiles = await applyEdits(parsed.edits);
    } catch (err) {
      restoreFiles(touchedFiles);
      lastFeedback = `パッチ適用エラー: ${err.message}`;
      console.warn(`[auto-fix] ${lastFeedback}`);
      continue;
    }

    console.log(`[auto-fix] パッチ適用済み (${touchedFiles.join(', ')})。全704ステップ監査＆ビルド検証を実行中...`);
    const verify = runVerification();
    if (!verify.ok) {
      restoreFiles(touchedFiles);
      lastFeedback = `監査またはビルド失敗:\n${verify.output}`;
      console.warn(`[auto-fix] 検証失敗のためロールバックしました (Attempt ${attempt})`);
      continue;
    }

    await recordChangelog(report, parsed, touchedFiles, result.model);
    const finalResult = {
      fixed: true,
      model: result.model,
      attempt,
      rootCause: parsed.rootCause,
      summary: parsed.summary,
      filesChanged: touchedFiles,
    };
    await fs.writeFile(RESULT_PATH, JSON.stringify(finalResult, null, 2));
    console.log('[auto-fix] 修正＆全検証成功！:', JSON.stringify(finalResult, null, 2));
    return;
  }

  console.error('[auto-fix] 最大試行回数に達したためロールバックして終了しました。');
  await fs.writeFile(
    RESULT_PATH,
    JSON.stringify({ fixed: false, reason: `検証失敗: ${lastFeedback.slice(0, 600)}` }, null, 2)
  );
}

main().catch(async (err) => {
  console.error('[auto-fix] 予期せぬエラー:', err);
  await fs
    .writeFile(RESULT_PATH, JSON.stringify({ fixed: false, reason: String(err) }, null, 2))
    .catch(() => {});
  process.exit(1);
});

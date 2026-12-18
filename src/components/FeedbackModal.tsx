import { useCallback, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  MessageSquarePlus,
  Trash2,
  X,
} from 'lucide-react';
import { buildAuthJsonHeaders } from '../lib/apiClient';
import { saveAppFeedbackToFirestore } from '../lib/firestoreSync';
import type { UserAccount } from '../types/curriculum';

interface FeedbackModalProps {
  user: UserAccount;
  currentStepId?: string;
  currentStepTitle?: string;
  onClose: () => void;
}

const CATEGORIES = [
  '問題のミス・解説のズレ',
  '使いにくい・デザイン改善',
  'ほしい機能・要望',
  'その他',
] as const;

const MAX_DATA_URL_LENGTH = 300_000;

/**
 * 貼り付け／選択されたスクリーンショットを安全かつ軽量な JPEG DataURL（最大300KB未満）へ自動圧縮する
 */
function compressScreenshotBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('画像の読み込みに失敗しました。'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('画像ファイルとして読み込めませんでした。'));
      img.onload = () => {
        const attempts: Array<{ maxW: number; quality: number }> = [
          { maxW: 1024, quality: 0.78 },
          { maxW: 840, quality: 0.68 },
          { maxW: 680, quality: 0.56 },
          { maxW: 540, quality: 0.48 },
        ];
        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('画像圧縮に失敗しました。'));
          return;
        }
        for (const { maxW, quality } of attempts) {
          const scale = img.width > maxW ? maxW / img.width : 1;
          canvas.width = Math.max(1, Math.round(img.width * scale));
          canvas.height = Math.max(1, Math.round(img.height * scale));
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
            resolve(dataUrl);
            return;
          }
        }
        reject(new Error('画像サイズが大きすぎます。少し範囲を絞ってスクショしてください。'));
      };
      img.src = String(reader.result || '');
    };
    reader.readAsDataURL(blob);
  });
}

export function FeedbackModal({
  user,
  currentStepId,
  currentStepTitle,
  onClose,
}: FeedbackModalProps) {
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | null>(null);
  const [processingImage, setProcessingImage] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const attachImageBlob = useCallback(async (blob: Blob) => {
    if (!blob.type.startsWith('image/')) {
      setErrorMsg('PNG / JPEG / WebP 形式の画像を選択してください。');
      return;
    }
    setProcessingImage(true);
    setErrorMsg(null);
    try {
      const compressed = await compressScreenshotBlob(blob);
      setScreenshotDataUrl(compressed);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : '画像の添付に失敗しました。'
      );
    } finally {
      setProcessingImage(false);
    }
  }, []);

  // モーダルが開いている間は Ctrl+V / Cmd+V でクリップボードのスクショをそのまま貼り付け可能
  useEffect(() => {
    if (submitted) return;
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (blob) {
            e.preventDefault();
            void attachImageBlob(blob);
            return;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [submitted, attachImageBlob]);

  const validateMessage = (raw: string): string | null => {
    const trimmed = raw.trim();
    const compact = trimmed.replace(/\s+/g, '');
    const minLen = screenshotDataUrl ? 4 : 10;
    if (compact.length < minLen) {
      return screenshotDataUrl
        ? 'スクショとあわせて4文字以上で状況を教えてください（例：√が消えている）。'
        : '改善に活かすため、10文字以上で具体的な内容を入力してください（スクショを貼ると4文字から送信できます）。';
    }
    // 同じ文字の連続（例：「ああああああああああ」）や記号のみのノイズを防止
    if (/^(.)\1{4,}$/.test(compact) || (!screenshotDataUrl && new Set(compact).size <= 2)) {
      return '同じ文字の繰り返しではなく、具体的な気づきや不具合の内容を入力してください。';
    }
    const lastSentAt = Number(localStorage.getItem('mathstep_last_feedback_ts') || '0');
    if (Date.now() - lastSentAt < 60_000) {
      return '連続送信を防ぐため、1分ほど空けてから送信してください。';
    }
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || processingImage) return;
    const validationError = validateMessage(message);
    if (validationError) {
      setErrorMsg(validationError);
      return;
    }
    setErrorMsg(null);

    setSubmitting(true);
    try {
      let aiTriage = undefined;
      // スクショ付き時は画像解析のため少し余裕をもたせたタイムアウト(6.5秒)、テキストのみは4秒
      const controller = new AbortController();
      const timerId = window.setTimeout(
        () => controller.abort(),
        screenshotDataUrl ? 6500 : 4000
      );
      try {
        const headers = await buildAuthJsonHeaders();
        const res = await fetch('/api/triage-feedback', {
          method: 'POST',
          headers,
          signal: controller.signal,
          body: JSON.stringify({
            category,
            message: message.trim(),
            stepId: currentStepId || '',
            stepTitle: currentStepTitle || '',
            ...(screenshotDataUrl ? { screenshotDataUrl } : {}),
          }),
        });
        if (res.ok) {
          const raw = await res.json();
          const validDecisions = ['adopted', 'pending_corroboration', 'rejected', 'ignored'];
          const validPriorities = ['HIGH', 'MEDIUM', 'LOW'];
          const validTargets = [
            'noiseKeywords',
            'policyConflictKeywords',
            'highSignalBugKeywords',
            'none',
          ];
          if (
            raw &&
            validDecisions.includes(raw.decision) &&
            validPriorities.includes(raw.priority) &&
            typeof raw.reason === 'string' &&
            raw.reason.trim().length > 0 &&
            typeof raw.judgedBy === 'string' &&
            raw.judgedBy.trim().length > 0
          ) {
            aiTriage = {
              decision: raw.decision,
              priority: raw.priority,
              reason: raw.reason.trim().slice(0, 1000),
              judgedBy: raw.judgedBy.trim().slice(0, 100),
              ...(typeof raw.visualSummary === 'string' && raw.visualSummary.trim()
                ? { visualSummary: raw.visualSummary.trim().slice(0, 1000) }
                : {}),
              ...(raw.suggestedRuleUpdate &&
              validTargets.includes(raw.suggestedRuleUpdate.target) &&
              typeof raw.suggestedRuleUpdate.pattern === 'string'
                ? {
                    suggestedRuleUpdate: {
                      target: raw.suggestedRuleUpdate.target,
                      pattern: raw.suggestedRuleUpdate.pattern.slice(0, 200),
                    },
                  }
                : {}),
            };
          }
        }
      } catch {
        // Timeout or offline fallback: save feedback immediately without blocking user
      } finally {
        window.clearTimeout(timerId);
      }

      // Firestore保存も6秒タイムアウト付きで安全に完了させる（ローカルにも即時保存済み）
      await Promise.race([
        saveAppFeedbackToFirestore({
          id: `fb-${Date.now()}`,
          userId: user.id,
          userRole: user.role,
          category,
          message: message.trim(),
          stepId: currentStepId || '',
          stepTitle: currentStepTitle || '',
          createdAt: new Date().toISOString(),
          status: 'open',
          ...(screenshotDataUrl ? { screenshotDataUrl } : {}),
          ...(aiTriage ? { aiTriage } : {}),
        }),
        new Promise<void>((resolve) => window.setTimeout(resolve, 6000)),
      ]);
      localStorage.setItem('mathstep_last_feedback_ts', String(Date.now()));
      setSubmitted(true);
    } catch {
      setErrorMsg('送信中にエラーが発生しました。時間をおいて再度お試しください。');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 px-4 py-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="アプリへのご意見・不具合報告"
    >
      <div className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <MessageSquarePlus className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">
              アプリへのご意見・不具合報告
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="py-8 text-center">
            <CheckCircle2 className="mx-auto h-9 w-9 text-emerald-600" />
            <p className="mt-3 text-sm font-bold text-slate-900">
              ご意見を送信しました！
            </p>
            <p className="mt-1 text-xs text-slate-500">
              いただいた内容とスクリーンショットは自動で解析され、改善・修正アップデートに反映されます。
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white hover:bg-teal-800"
            >
              学習に戻る
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <p className="text-xs leading-relaxed text-slate-500">
              気づいたこと（解説のズレ、数式の表示崩れ、使いにくい点など）を送ってください。スクリーンショットを貼り付けるとAIが画面を見て自動で修正しやすくなります。
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700">種類</label>
              <div className="mt-1.5 grid grid-cols-2 gap-1.5">
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`rounded-lg border px-2.5 py-2 text-left text-[11px] font-semibold transition ${
                      category === cat
                        ? 'border-teal-700 bg-teal-50 text-teal-900'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">
                内容{' '}
                <span className="font-normal text-slate-400">
                  （{screenshotDataUrl ? '4文字以上' : '10文字以上・具体的に'}）
                </span>
              </label>
              <textarea
                value={message}
                onChange={(e) => {
                  setMessage(e.target.value);
                  if (errorMsg) setErrorMsg(null);
                }}
                rows={3}
                placeholder="例：問3の√が表示されていない / 解説の図が崩れている / このボタンが見にくい、など"
                className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Screenshot Paste / Drag-and-Drop / Upload Area */}
            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-700">
                  スクリーンショット <span className="font-normal text-slate-400">（任意・おすすめ）</span>
                </label>
                {screenshotDataUrl && (
                  <button
                    type="button"
                    onClick={() => setScreenshotDataUrl(null)}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>画像を削除</span>
                  </button>
                )}
              </div>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void attachImageBlob(file);
                  e.target.value = '';
                }}
              />

              {screenshotDataUrl ? (
                <div className="mt-1.5 overflow-hidden rounded-xl border border-teal-200 bg-slate-50 p-2">
                  <img
                    src={screenshotDataUrl}
                    alt="添付したスクリーンショットのプレビュー"
                    className="max-h-44 w-full rounded-lg object-contain bg-white"
                  />
                  <p className="mt-1.5 text-center text-[10px] text-teal-800">
                    スクリーンショット添付済み（別の画像を Ctrl+V で上書きできます）
                  </p>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const file = e.dataTransfer.files?.[0];
                    if (file) void attachImageBlob(file);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      fileInputRef.current?.click();
                    }
                  }}
                  className={`mt-1.5 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-4 py-4 text-center transition ${
                    dragOver
                      ? 'border-teal-600 bg-teal-50/70'
                      : 'border-slate-200 bg-slate-50/70 hover:border-teal-400 hover:bg-teal-50/30'
                  }`}
                >
                  {processingImage ? (
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Loader2 className="h-4 w-4 animate-spin text-teal-700" />
                      <span>画像を最適化しています...</span>
                    </div>
                  ) : (
                    <>
                      <ImagePlus className="h-5 w-5 text-teal-700" />
                      <p className="mt-1.5 text-xs font-semibold text-slate-700">
                        <kbd className="rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px]">
                          Ctrl + V
                        </kbd>{' '}
                        でスクショをそのまま貼り付け
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        またはクリックして画像ファイルを選択／ドラッグ＆ドロップ
                      </p>
                    </>
                  )}
                </div>
              )}
            </div>

            {errorMsg && (
              <p className="text-[11px] font-semibold text-rose-600">{errorMsg}</p>
            )}

            {currentStepTitle && (
              <p className="text-[11px] text-slate-400">
                ※ 現在のステップ「{currentStepTitle}」の情報が自動で添付されます。
              </p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                キャンセル
              </button>
              <button
                type="submit"
                disabled={submitting || processingImage || !message.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-40"
              >
                {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>送信する</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

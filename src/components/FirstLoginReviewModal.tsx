import { useEffect, useState } from 'react';
import { Check, Compass, Lock, Sparkles, UserCheck, X } from 'lucide-react';
import { ALL_MICRO_STEPS, getStepSummary } from '../lib/contentLoader';
import type { ProgressMap } from '../lib/store';
import type { UserAccount } from '../types/curriculum';

interface FirstLoginReviewModalProps {
  pendingStudents: UserAccount[];
  progressStore: ProgressMap;
  onApplyDecisions: (decisions: Record<string, boolean>) => void;
  onDismissForNow: () => void;
}

/**
 * 初回ログインした生徒（自動でレベル自由選択ONで開始した生徒）を一覧表示し、
 * 教員が各生徒の「自由選択の権利」を ON継続 / OFF（現在位置に固定）で確定できるポップアップ
 */
export function FirstLoginReviewModal({
  pendingStudents,
  progressStore,
  onApplyDecisions,
  onDismissForNow,
}: FirstLoginReviewModalProps) {
  // 各生徒の選択状態（true = 自由選択ONを許可, false = 自由選択OFFにして現在位置に固定）
  // 初期状態は「OFF（現在位置に固定）」をデフォルト提案（初回レベル選択が終わったら固定する運用が多いため）
  const [decisions, setDecisions] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const s of pendingStudents) {
      init[s.id] = false;
    }
    return init;
  });

  // 新しく初回ログイン生徒が増えたら未設定分だけ追加
  useEffect(() => {
    setDecisions((prev) => {
      const next = { ...prev };
      for (const s of pendingStudents) {
        if (!(s.id in next)) {
          next[s.id] = false;
        }
      }
      return next;
    });
  }, [pendingStudents]);

  const setAll = (allowFreeSelect: boolean) => {
    const next: Record<string, boolean> = {};
    for (const s of pendingStudents) {
      next[s.id] = allowFreeSelect;
    }
    setDecisions(next);
  };

  const keepOnCount = pendingStudents.filter((s) => decisions[s.id]).length;
  const lockOffCount = pendingStudents.length - keepOnCount;

  const handleConfirm = () => {
    const scoped: Record<string, boolean> = {};
    for (const s of pendingStudents) {
      scoped[s.id] = Boolean(decisions[s.id]);
    }
    onApplyDecisions(scoped);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="初回ログイン生徒のレベル自由選択 権限確認"
      onClick={onDismissForNow}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-teal-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-gradient-to-r from-teal-700 to-emerald-600 px-5 py-4 text-white">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15">
              <UserCheck className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black tracking-tight">
                  初回ログイン生徒のレベル自由選択・権限確認
                </h2>
                <span className="rounded-full bg-amber-300 px-2 py-0.5 font-mono text-[11px] font-black text-slate-950">
                  {pendingStudents.length}名
                </span>
              </div>
              <p className="mt-0.5 text-xs text-teal-100">
                初回ログインした生徒は、自分で最初のレベルを選べる状態（自由選択ON）で開始しています。
                このまま自由選択を許可するか、現在位置に固定するかを選んで確定してください。
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismissForNow}
            className="rounded-lg p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
            aria-label="一時的に閉じる"
            title="後で確認する"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Bulk Preset Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-2.5 text-xs">
          <span className="font-bold text-slate-600">
            一括選択（現在：固定 {lockOffCount}名 ／ 自由許可 {keepOnCount}名）
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAll(false)}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 transition hover:bg-slate-900 hover:text-white"
            >
              <Lock className="h-3 w-3" />
              <span>全員OFF（現在位置に固定）</span>
            </button>
            <button
              type="button"
              onClick={() => setAll(true)}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-300 bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-700 hover:text-white"
            >
              <Compass className="h-3 w-3" />
              <span>全員ON（自由選択を継続）</span>
            </button>
          </div>
        </div>

        {/* Student List */}
        <div className="flex-1 divide-y divide-slate-100 overflow-y-auto px-5 py-2">
          {pendingStudents.map((stu) => {
            const prog = progressStore[stu.id];
            const sum = prog ? getStepSummary(prog.currentStepId) : null;
            const attempts = prog?.approvals.length ?? 0;
            const allowFree = Boolean(decisions[stu.id]);

            return (
              <div
                key={stu.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-black text-emerald-800">
                      NEW
                    </span>
                    <span className="text-sm font-bold text-slate-900">{stu.name}</span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {stu.classLabel}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                    <span>
                      現在の位置：
                      <strong className="font-mono text-teal-800">
                        STEP {sum ? sum.index + 1 : 1}
                      </strong>
                      /{ALL_MICRO_STEPS.length}（{sum ? `${sum.stage}・${sum.title}` : ''}）
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">
                      提出 {attempts}回
                    </span>
                  </div>
                </div>

                {/* Per-student decision segmented control */}
                <div className="inline-flex shrink-0 rounded-xl border border-slate-200 bg-slate-100 p-0.5 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() =>
                      setDecisions((prev) => ({ ...prev, [stu.id]: false }))
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                      !allowFree
                        ? 'bg-slate-900 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Lock className="h-3 w-3" />
                    <span>固定（OFF）</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setDecisions((prev) => ({ ...prev, [stu.id]: true }))
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition ${
                      allowFree
                        ? 'bg-teal-700 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Compass className="h-3 w-3" />
                    <span>許可（ON）</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-5 py-3.5">
          <button
            type="button"
            onClick={onDismissForNow}
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-100"
          >
            後で確認する（保留）
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
          >
            <Check className="h-4 w-4" />
            <Sparkles className="h-3.5 w-3.5" />
            <span>この内容で {pendingStudents.length} 名の権限を確定する</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { useMemo, useState } from 'react';
import { Calendar, Flag, Sparkles, Target, Trash2, X } from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  resolveStepId,
  STAGE_GROUPS,
  type StageGroup,
} from '../lib/contentLoader';
import {
  addDaysToDateStr,
  computeGoalPace,
  formatGoalDateJa,
  getEndOfMonthDateStr,
  getTodayDateStr,
} from '../lib/goalCalculator';
import type { StudentProgress, StudyGoal } from '../types/curriculum';

interface StudyGoalModalProps {
  studentName: string;
  progress: StudentProgress;
  editorRole: 'student' | 'teacher';
  onSave: (goal: StudyGoal | null) => void;
  onClose: () => void;
}

export function StudyGoalModal({
  studentName,
  progress,
  editorRole,
  onSave,
  onClose,
}: StudyGoalModalProps) {
  const existing = progress.studyGoal;
  const currentSummary = getStepSummary(resolveStepId(progress.currentStepId));

  // デフォルト目標ステップ：既存目標があればそれ、なければ現在位置から10ステップ先（または最終ステップ）
  const defaultTargetSummary = useMemo(() => {
    if (existing?.targetStepId) {
      return getStepSummary(resolveStepId(existing.targetStepId));
    }
    const targetIdx = Math.min(ALL_MICRO_STEPS.length - 1, currentSummary.index + 10);
    return getStepSummary(ALL_MICRO_STEPS[targetIdx].id);
  }, [existing?.targetStepId, currentSummary.index]);

  const [selectedStage, setSelectedStage] = useState<StageGroup>(
    defaultTargetSummary.stage as StageGroup
  );
  const [targetStepId, setTargetStepId] = useState<string>(defaultTargetSummary.id);
  const [targetDate, setTargetDate] = useState<string>(
    existing?.targetDate || addDaysToDateStr(14)
  );
  const [label, setLabel] = useState<string>(existing?.label || '');

  const stageSteps = useMemo(
    () => MICRO_STEPS_BY_STAGE[selectedStage] ?? [],
    [selectedStage]
  );

  const handleStageChange = (nextStage: StageGroup) => {
    setSelectedStage(nextStage);
    const list = MICRO_STEPS_BY_STAGE[nextStage] ?? [];
    if (list.length > 0) {
      // 単元の最後のステップをデフォルト選択すると「〇〇単元を終わらせる」目標が立てやすい
      setTargetStepId(list[list.length - 1].id);
    }
  };

  // ライブシミュレーション：選んだ目標で「今日どこまでやればいいか」を即座にプレビュー
  const previewPace = useMemo(() => {
    if (!targetStepId || !targetDate) return null;
    const draftGoal: StudyGoal = {
      targetStepId,
      targetDate,
      ...(label.trim() ? { label: label.trim().slice(0, 80) } : {}),
      setBy: editorRole,
      updatedAt: new Date().toISOString(),
    };
    return computeGoalPace(progress, draftGoal);
  }, [progress, targetStepId, targetDate, label, editorRole]);

  const todayStr = getTodayDateStr();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStepId || !targetDate) return;
    const trimmed = label.trim().slice(0, 80);
    const goal: StudyGoal = {
      targetStepId,
      targetDate,
      ...(trimmed ? { label: trimmed } : {}),
      setBy: editorRole,
      updatedAt: new Date().toISOString(),
    };
    onSave(goal);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="学習目標の設定"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 bg-gradient-to-r from-teal-700 to-emerald-600 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            <div>
              <h2 className="text-sm font-black tracking-tight">
                学習目標を設定する
                {editorRole === 'teacher' ? `（${studentName}）` : ''}
              </h2>
              <p className="text-[11px] text-teal-100">
                「いつまでに・どこまで」を決めると、今日の目標ステップが自動で計算されます
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-white/80 transition hover:bg-white/15 hover:text-white"
            aria-label="閉じる"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {/* 1. いつまでに（目標日） */}
          <div className="space-y-2">
            <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Calendar className="h-3.5 w-3.5 text-teal-700" />
              <span>いつまでに達成したい？</span>
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                required
                min={todayStr}
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-teal-600 focus:outline-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {[
                  { label: '1週間後', value: addDaysToDateStr(7) },
                  { label: '2週間後', value: addDaysToDateStr(14) },
                  { label: '今月末', value: getEndOfMonthDateStr() },
                  { label: '1ヶ月後', value: addDaysToDateStr(30) },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTargetDate(preset.value)}
                    className={`rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                      targetDate === preset.value
                        ? 'border-teal-700 bg-teal-700 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* 2. どこまで進めたい（目標ステップ） */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                <Flag className="h-3.5 w-3.5 text-teal-700" />
                <span>どこまで進めたい？（目標ステップ）</span>
              </label>
              <span className="font-mono text-[11px] text-slate-500">
                現在：STEP {currentSummary.index + 1}
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-[170px_1fr]">
              <select
                value={selectedStage}
                onChange={(e) => handleStageChange(e.target.value as StageGroup)}
                className="rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {STAGE_GROUPS.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>

              <select
                value={targetStepId}
                onChange={(e) => setTargetStepId(e.target.value)}
                className="min-w-0 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-900 focus:border-teal-600 focus:bg-white focus:outline-none"
              >
                {stageSteps.map((step) => {
                  const globalIdx = ALL_MICRO_STEPS.findIndex((s) => s.id === step.id);
                  return (
                    <option key={step.id} value={step.id}>
                      STEP {globalIdx + 1}：{step.title}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          {/* 3. 目標タイトル（任意） */}
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-slate-700">
              目標メモ（任意）
            </label>
            <input
              type="text"
              maxLength={80}
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              placeholder="例：期末テスト範囲まで ／ 数Ⅰを終わらせる"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
            />
          </div>

          {/* リアルタイム・ペース計算プレビュー */}
          {previewPace && (
            <div className="rounded-xl border border-teal-200 bg-teal-50/80 p-3.5">
              <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-teal-800">
                <Sparkles className="h-3.5 w-3.5" />
                <span>目標ペースの自動計算結果</span>
              </div>
              {previewPace.isGoalAchieved ? (
                <p className="mt-1.5 text-xs font-bold text-emerald-800">
                  このステップはすでにクリア済みです！もう少し先のステップを選んでみよう。
                </p>
              ) : (
                <div className="mt-1.5 space-y-1 text-xs text-slate-800">
                  <p>
                    <strong className="font-mono text-teal-900">
                      {formatGoalDateJa(previewPace.goal.targetDate)}
                    </strong>
                    （あと <strong>{previewPace.daysRemaining}日</strong>）までに残り{' '}
                    <strong className="font-mono text-teal-900">
                      {previewPace.remainingSteps} STEP
                    </strong>{' '}
                    →{' '}
                    <span className="rounded-md bg-teal-700 px-1.5 py-0.5 font-mono text-[11px] font-black text-white">
                      1日 {previewPace.dailyQuota} STEPペース
                    </span>
                  </p>
                  <p className="font-bold text-teal-950">
                    🎯 今日は{' '}
                    <span className="underline decoration-teal-500 decoration-2 underline-offset-2">
                      STEP {previewPace.todayTargetStepNumber}「{previewPace.todayTargetTitle}」
                    </span>{' '}
                    まで進めると達成！
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
            {existing ? (
              <button
                type="button"
                onClick={() => {
                  onSave(null);
                  onClose();
                }}
                className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>目標を解除</span>
              </button>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
              >
                キャンセル
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-black text-white shadow-xs transition hover:bg-teal-800"
              >
                <Target className="h-3.5 w-3.5" />
                <span>この目標を保存する</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

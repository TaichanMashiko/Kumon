import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CornerUpLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  RotateCcw,
  X,
  XCircle,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getRemediationSteps,
  getStepDocument,
  getStepSummary,
  getWorksheetData,
  MICRO_STEPS_BY_ID,
  resolveStepId,
} from '../lib/contentLoader';
import { getGroupColorTheme } from '../lib/groupColors';
import {
  expandStepRangesToStepIds,
  getSelfStudyBlockedStepIdSet,
  getSelfStudyBlockInfo,
  getStudentAssignments,
} from '../lib/testScopeUtils';
import { getOrGenerateVariantSet } from '../lib/variantStore';
import type {
  StudentProgress,
  TeacherGroup,
  UserAccount,
  VariantProblemSet,
} from '../types/curriculum';
import { MarkdownMath } from './MarkdownMath';

interface TeacherNotebookGradingModalProps {
  student: UserAccount;
  progress: StudentProgress;
  teacherGroups: TeacherGroup[];
  preferredGroupId?: string | null;
  onApproveStep: (
    studentId: string,
    stepId: string,
    accuracyPercent: number,
    comment?: string,
    correctCount?: number,
    totalCount?: number,
    variantId?: string,
    wrongProblemNumbers?: number[]
  ) => { passed: boolean };
  onAssignStep?: (
    studentId: string,
    stepId: string,
    remediationMeta?: { fromTargetStepId: string; lastAccuracy: number }
  ) => void;
  onVariantPoolChanged?: () => void;
  onClose: () => void;
}

function splitProblemTag(prompt: string): {
  tag: string | null;
  kind: 'prime' | 'succeed' | 'ai' | null;
  body: string;
} {
  const m = prompt.match(/^\*\*【([^】]+)】\*\*\s*([\s\S]*)$/);
  if (!m) return { tag: null, kind: null, body: prompt };
  const tag = m[1].trim();
  const body = m[2];
  if (tag.startsWith('PRIME ') || tag.startsWith('PRIME　')) {
    return { tag, kind: 'prime', body };
  }
  if (tag.startsWith('サクシード')) {
    return { tag, kind: 'succeed', body };
  }
  if (tag.startsWith('AI類題') || tag.startsWith('類題')) {
    return { tag, kind: 'ai', body };
  }
  return { tag: null, kind: null, body: prompt };
}

export function TeacherNotebookGradingModal({
  student,
  progress,
  teacherGroups,
  preferredGroupId,
  onApproveStep,
  onAssignStep,
  onVariantPoolChanged,
  onClose,
}: TeacherNotebookGradingModalProps) {
  const studentAssignments = useMemo(
    () => getStudentAssignments(progress, teacherGroups),
    [progress, teacherGroups]
  );

  const blockedStepIdSet = useMemo(
    () => getSelfStudyBlockedStepIdSet(progress, studentAssignments),
    [progress, studentAssignments]
  );

  const completedSet = useMemo(
    () => new Set((progress.completedStepIds ?? []).map((id) => resolveStepId(id))),
    [progress.completedStepIds]
  );

  // 初期表示ステップの決定：
  // 1. グループ絞り込み中ならそのグループの未クリア先頭
  // 2. 自習モードONの生徒なら自習禁止区間の未クリア先頭（通常進度が禁止区間なら通常進度）
  // 3. それ以外は通常進度（progress.currentStepId）
  const initialStepId = useMemo(() => {
    const currentResolved = resolveStepId(progress.currentStepId);
    if (preferredGroupId) {
      const matched = studentAssignments.find(
        (a) => a.groupId === preferredGroupId && a.nextUncompletedStepId
      );
      if (matched?.nextUncompletedStepId) {
        return resolveStepId(matched.nextUncompletedStepId);
      }
    }
    if (progress.selfStudyEnabled && !blockedStepIdSet.has(currentResolved)) {
      // 自習禁止の課題・テスト範囲から未クリア先頭を探す
      const blockedAsgn = studentAssignments.find(
        (a) => a.disallowSelfStudy && a.nextUncompletedStepId
      );
      if (blockedAsgn?.nextUncompletedStepId) {
        return resolveStepId(blockedAsgn.nextUncompletedStepId);
      }
      // 単独の自習禁止区間から未クリア先頭を探す
      if (progress.selfStudyBlockedRanges?.length) {
        const ids = expandStepRangesToStepIds(progress.selfStudyBlockedRanges);
        const nextBlocked = ids.find((id) => !completedSet.has(id));
        if (nextBlocked) return resolveStepId(nextBlocked);
      }
    }
    return currentResolved;
  }, [
    preferredGroupId,
    progress.currentStepId,
    progress.selfStudyEnabled,
    progress.selfStudyBlockedRanges,
    studentAssignments,
    blockedStepIdSet,
    completedSet,
  ]);

  const [activeStepId, setActiveStepId] = useState<string>(initialStepId);
  const [stepJumpInput, setStepJumpInput] = useState<string>('');
  const [showPrompts, setShowPrompts] = useState<boolean>(true);
  const [problemMarks, setProblemMarks] = useState<Record<number, 'correct' | 'wrong'>>({});
  const [comment, setComment] = useState<string>('');
  const [lastSubmission, setLastSubmission] = useState<{
    stepId: string;
    stepNumber: number;
    stepTitle: string;
    passed: boolean;
    accuracyPercent: number;
    correctCount: number;
    totalCount: number;
    wrongProblemNumbers: number[];
    nextStepId: string | null;
  } | null>(null);
  const [submittedKey, setSubmittedKey] = useState<string | null>(null);
  const submittedKeyRef = useRef<string | null>(null);
  const [submitStepOpen, setSubmitStepOpen] = useState<boolean>(false);

  // Close on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const activeStep = useMemo(() => getStepDocument(activeStepId, 0), [activeStepId]);
  const resolvedActiveStepId = activeStep.frontmatter.id;
  const stepSummary = useMemo(
    () => getStepSummary(resolvedActiveStepId),
    [resolvedActiveStepId]
  );

  const studentActiveVariantNum =
    progress.activeVariantByStep?.[resolvedActiveStepId] ?? 0;
  const [variantOverride, setVariantOverride] = useState<number | null>(null);
  const activeVariantNum = variantOverride ?? studentActiveVariantNum;

  const activeSpec = MICRO_STEPS_BY_ID[resolvedActiveStepId];
  const isPrimeStep = activeSpec?.template === 'prime_workbook';
  const primeAiCount = Number(activeSpec?.params?.aiSupplementCount ?? 0);
  const shouldLoadSharedVariant =
    (isPrimeStep && primeAiCount > 0) || activeVariantNum > 0;
  const expectedStorageVariantNum = isPrimeStep
    ? activeVariantNum + 1
    : activeVariantNum;

  const baseWorksheet = useMemo(
    () => getWorksheetData(resolvedActiveStepId, 0),
    [resolvedActiveStepId]
  );
  const [loadedVariant, setLoadedVariant] = useState<VariantProblemSet | null>(null);
  const [variantLoading, setVariantLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (!shouldLoadSharedVariant) {
      setLoadedVariant(null);
      setVariantLoading(false);
      return;
    }
    setVariantLoading(true);
    getOrGenerateVariantSet(activeStep, activeVariantNum)
      .then(({ variant }) => {
        if (cancelled) return;
        setLoadedVariant(variant);
        onVariantPoolChanged?.();
      })
      .catch(() => {
        if (!cancelled) setLoadedVariant(null);
      })
      .finally(() => {
        if (!cancelled) setVariantLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [
    activeStep,
    activeVariantNum,
    shouldLoadSharedVariant,
    onVariantPoolChanged,
  ]);

  const worksheet = useMemo(() => {
    if (
      shouldLoadSharedVariant &&
      loadedVariant &&
      loadedVariant.stepId === resolvedActiveStepId &&
      loadedVariant.variantNumber === expectedStorageVariantNum &&
      loadedVariant.problems?.length
    ) {
      return {
        problems: loadedVariant.problems,
        questionCount: loadedVariant.problems.length,
      };
    }
    const ws =
      activeVariantNum > 0
        ? getWorksheetData(resolvedActiveStepId, activeVariantNum)
        : baseWorksheet;
    return {
      problems: ws.problems,
      questionCount: ws.questionCount,
    };
  }, [
    resolvedActiveStepId,
    activeVariantNum,
    baseWorksheet,
    expectedStorageVariantNum,
    loadedVariant,
    shouldLoadSharedVariant,
  ]);

  const questionCount = worksheet.questionCount;
  const currentSubmissionKey = `${resolvedActiveStepId}:${activeVariantNum}`;
  const isAlreadySubmitted = submittedKey === currentSubmissionKey;

  // ステップ・バリアント変更時に丸付けとロックをリセット
  useEffect(() => {
    setProblemMarks({});
    setComment('');
    setSubmitStepOpen(false);
    if (submittedKeyRef.current !== currentSubmissionKey) {
      setSubmittedKey(null);
    }
  }, [currentSubmissionKey, questionCount]);

  const wrongProblemNumbers = useMemo(() => {
    const nums: number[] = [];
    for (let i = 0; i < questionCount; i += 1) {
      if (problemMarks[i] === 'wrong') {
        nums.push(i + 1);
      }
    }
    return nums;
  }, [problemMarks, questionCount]);

  const wrongCount = wrongProblemNumbers.length;
  const correctCount = Math.max(0, questionCount - wrongCount);
  const checkedCorrectCount = useMemo(
    () => Object.values(problemMarks).filter((m) => m === 'correct').length,
    [problemMarks]
  );

  const handleToggleMark = (index: number, mark: 'correct' | 'wrong') => {
    if (isAlreadySubmitted) return;
    setProblemMarks((prev) => {
      const next = { ...prev };
      if (next[index] === mark) {
        delete next[index];
      } else {
        next[index] = mark;
      }
      return next;
    });
  };

  const accuracyPercent =
    questionCount > 0 ? Math.round((correctCount / questionCount) * 100) : 0;
  const passThreshold = progress.passThresholdPercent ?? 90;
  const willPass = accuracyPercent >= passThreshold;

  const selfStudyBlockInfo = useMemo(
    () => getSelfStudyBlockInfo(resolvedActiveStepId, progress, studentAssignments),
    [resolvedActiveStepId, progress, studentAssignments]
  );
  const isSelfStudyRestrictedOnStep =
    !progress.selfStudyEnabled || selfStudyBlockInfo.blocked;

  // クイック切替候補ピル（通常進度 ＋ 各課題/テスト範囲の未クリア先頭 ＋ 自習禁止区間の未クリア先頭）
  const quickStepPills = useMemo(() => {
    const pills: Array<{
      key: string;
      stepId: string;
      stepNumber: number;
      label: string;
      badgeClass: string;
      locked?: boolean;
    }> = [];
    const seenStepIds = new Set<string>();

    const curId = resolveStepId(progress.currentStepId);
    const curSum = getStepSummary(curId);
    seenStepIds.add(curId);
    pills.push({
      key: `current:${curId}`,
      stepId: curId,
      stepNumber: curSum.index + 1,
      label: `通常進度 S${curSum.index + 1}`,
      badgeClass: 'border-teal-300 bg-teal-50 text-teal-900',
      locked: !progress.selfStudyEnabled || blockedStepIdSet.has(curId),
    });

    for (const asgn of studentAssignments) {
      const targetId = asgn.nextUncompletedStepId ?? asgn.stepIds[0];
      if (!targetId) continue;
      const resolved = resolveStepId(targetId);
      if (seenStepIds.has(resolved)) continue;
      seenStepIds.add(resolved);
      const sum = getStepSummary(resolved);
      const theme = getGroupColorTheme(asgn.color);
      pills.push({
        key: asgn.id,
        stepId: resolved,
        stepNumber: sum.index + 1,
        label: `${asgn.groupName} S${sum.index + 1}`,
        badgeClass: `${theme.cardBorder} ${theme.cardBg} ${theme.text}`,
        locked: Boolean(asgn.disallowSelfStudy) || !progress.selfStudyEnabled,
      });
    }

    if (progress.selfStudyBlockedRanges?.length) {
      const ids = expandStepRangesToStepIds(progress.selfStudyBlockedRanges);
      const nextBlocked = ids.find((id) => !completedSet.has(id)) ?? ids[0];
      if (nextBlocked) {
        const resolved = resolveStepId(nextBlocked);
        if (!seenStepIds.has(resolved)) {
          seenStepIds.add(resolved);
          const sum = getStepSummary(resolved);
          pills.push({
            key: `blocked:${resolved}`,
            stepId: resolved,
            stepNumber: sum.index + 1,
            label: `自習禁止区間 S${sum.index + 1}`,
            badgeClass: 'border-rose-300 bg-rose-50 text-rose-900',
            locked: true,
          });
        }
      }
    }

    return pills;
  }, [
    progress.currentStepId,
    progress.selfStudyEnabled,
    progress.selfStudyBlockedRanges,
    studentAssignments,
    blockedStepIdSet,
    completedSet,
  ]);

  const selectStep = (nextId: string) => {
    setActiveStepId(resolveStepId(nextId));
    setVariantOverride(null);
    setLastSubmission(null);
    setSubmitStepOpen(false);
    submittedKeyRef.current = null;
    setSubmittedKey(null);
  };

  const handleJumpByNumber = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = stepJumpInput.replace(/[^\d]/g, '');
    const num = Number(cleaned);
    if (!Number.isFinite(num) || num < 1 || num > ALL_MICRO_STEPS.length) return;
    const target = ALL_MICRO_STEPS[num - 1];
    if (target) {
      selectStep(target.id);
      setStepJumpInput('');
    }
  };

  const computeNextStepAfterPass = (gradedStepId: string): string | null => {
    // 同じ課題・グループ内に次の未クリアがあれば優先
    for (const asgn of studentAssignments) {
      if (!asgn.stepIdSet.has(gradedStepId)) continue;
      const pos = asgn.stepIds.indexOf(gradedStepId);
      if (pos >= 0) {
        for (let i = pos + 1; i < asgn.stepIds.length; i += 1) {
          if (!completedSet.has(asgn.stepIds[i])) {
            return asgn.stepIds[i];
          }
        }
      }
    }
    // そうでなければカリキュラム上の次ステップ
    const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === gradedStepId);
    if (idx >= 0 && idx + 1 < ALL_MICRO_STEPS.length) {
      return ALL_MICRO_STEPS[idx + 1].id;
    }
    return null;
  };

  const handleSubmitGrade = (e: React.FormEvent) => {
    e.preventDefault();
    if (variantLoading) return;
    // 連打防止：同一(ステップ, 版)への二重送信を同期ガードで完全ブロック
    if (submittedKeyRef.current === currentSubmissionKey || isAlreadySubmitted) {
      return;
    }
    submittedKeyRef.current = currentSubmissionKey;
    setSubmittedKey(currentSubmissionKey);

    const variantId =
      activeVariantNum > 0 ? `${resolvedActiveStepId}-v${activeVariantNum}` : undefined;
    const { passed } = onApproveStep(
      student.id,
      resolvedActiveStepId,
      accuracyPercent,
      comment.trim() || undefined,
      correctCount,
      questionCount,
      variantId,
      wrongProblemNumbers
    );
    setSubmitStepOpen(false);
    setLastSubmission({
      stepId: resolvedActiveStepId,
      stepNumber: stepSummary.index + 1,
      stepTitle: stepSummary.title,
      passed,
      accuracyPercent,
      correctCount,
      totalCount: questionCount,
      wrongProblemNumbers: [...wrongProblemNumbers],
      nextStepId: passed ? computeNextStepAfterPass(resolvedActiveStepId) : null,
    });
  };

  const remediationSteps = useMemo(() => {
    if (!lastSubmission || lastSubmission.passed) return [];
    return getRemediationSteps(lastSubmission.stepId);
  }, [lastSubmission]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-2.5 backdrop-blur-xs sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${student.name} の〇付け採点`}
      onClick={onClose}
    >
      <div
        className="flex max-h-[94vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-xs">
              <ClipboardCheck className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="truncate text-base font-black text-slate-900">
                  {student.name}
                </h2>
                <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                  {student.classLabel}
                </span>
                {isSelfStudyRestrictedOnStep && (
                  <span
                    className="inline-flex items-center gap-1 rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white"
                    title={
                      selfStudyBlockInfo.blocked
                        ? selfStudyBlockInfo.reasons.join(' / ')
                        : 'この生徒は自習モードOFFです'
                    }
                  >
                    <Lock className="h-2.5 w-2.5" />
                    {selfStudyBlockInfo.blocked ? '自習禁止区間' : '自習モードOFF'}
                  </span>
                )}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs">
                <span className="rounded bg-teal-700 px-1.5 py-0.5 font-mono text-[11px] font-black text-white">
                  STEP {stepSummary.index + 1}
                </span>
                <span className="font-bold text-slate-800">{stepSummary.title}</span>
                <span className="text-[11px] text-slate-500">
                  （{stepSummary.stage}・全{questionCount}問）
                </span>
                {completedSet.has(resolvedActiveStepId) && (
                  <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                    <CheckCircle2 className="h-2.5 w-2.5" />
                    クリア済
                  </span>
                )}
                {activeVariantNum > 0 && (
                  <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-black text-amber-900">
                    やり直し #{activeVariantNum}
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowPrompts((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                showPrompts
                  ? 'border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
              title="問題文の表示／解答のみ表示を切り替え"
            >
              {showPrompts ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
              <span>{showPrompts ? '問題＋解答' : '解答のみ'}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 transition hover:bg-slate-200 hover:text-slate-800"
              aria-label="閉じる"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Step Quick Switcher Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-white px-5 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {quickStepPills.map((pill) => {
              const active = resolvedActiveStepId === pill.stepId;
              return (
                <button
                  key={pill.key}
                  type="button"
                  onClick={() => selectStep(pill.stepId)}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'border-slate-900 bg-slate-900 text-white shadow-2xs'
                      : `${pill.badgeClass} hover:brightness-95`
                  }`}
                >
                  {pill.locked && <Lock className="h-2.5 w-2.5 shrink-0" />}
                  <span>{pill.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Variant selector (matches student's retry count by default) */}
            {(studentActiveVariantNum > 0 || activeVariantNum > 0) && (
              <div className="flex items-center gap-1 text-[11px]">
                <span className="font-bold text-slate-500">版:</span>
                <select
                  value={activeVariantNum}
                  onChange={(e) => setVariantOverride(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-bold text-slate-800"
                  title="生徒が取り組んでいるやり直し版を切り替え"
                >
                  {Array.from(
                    { length: Math.max(studentActiveVariantNum, activeVariantNum) + 2 },
                    (_, idx) => (
                      <option key={idx} value={idx}>
                        {idx === 0 ? '初回 (v0)' : `やり直し #${idx}`}
                        {idx === studentActiveVariantNum ? '（生徒の現在版）' : ''}
                      </option>
                    )
                  )}
                </select>
              </div>
            )}

            {/* Direct step number jump */}
            <form onSubmit={handleJumpByNumber} className="flex items-center gap-1">
              <span className="text-[11px] font-bold text-slate-500">別STEP:</span>
              <input
                type="text"
                inputMode="numeric"
                value={stepJumpInput}
                onChange={(e) => setStepJumpInput(e.target.value)}
                placeholder={`1〜${ALL_MICRO_STEPS.length}`}
                className="w-20 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 font-mono text-xs font-bold text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-white transition hover:bg-slate-900"
              >
                開く
              </button>
            </form>
          </div>
        </div>

        {/* Submission Result Banner (stays visible after recording so teacher can continue to next step or close) */}
        {lastSubmission && (
          <div
            className={`flex flex-wrap items-center justify-between gap-2.5 border-b px-5 py-3 ${
              lastSubmission.passed
                ? 'border-emerald-200 bg-emerald-50 text-emerald-950'
                : 'border-amber-200 bg-amber-50 text-amber-950'
            }`}
          >
            <div className="flex items-center gap-2 text-xs font-bold">
              {lastSubmission.passed ? (
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              ) : (
                <XCircle className="h-4 w-4 shrink-0 text-amber-600" />
              )}
              <span>
                STEP {lastSubmission.stepNumber}（{lastSubmission.stepTitle}）：
                {lastSubmission.passed
                  ? `合格を送信しました！（${lastSubmission.correctCount}/${lastSubmission.totalCount}問・${lastSubmission.accuracyPercent}%）`
                  : `再挑戦（やり直し類題）を記録しました（${lastSubmission.correctCount}/${lastSubmission.totalCount}問・${lastSubmission.accuracyPercent}%）`}
                {lastSubmission.wrongProblemNumbers.length > 0 && (
                  <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-black text-rose-800">
                    × {lastSubmission.wrongProblemNumbers.map((n) => `問${n}`).join('・')}
                  </span>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {lastSubmission.passed && lastSubmission.nextStepId && (
                <button
                  type="button"
                  onClick={() => selectStep(lastSubmission.nextStepId!)}
                  className="inline-flex items-center gap-1 rounded-xl bg-emerald-700 px-3 py-1.5 text-xs font-black text-white shadow-2xs transition hover:bg-emerald-800"
                >
                  <span>
                    次の STEP {getStepSummary(lastSubmission.nextStepId).index + 1} を続けて〇付け
                  </span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              )}
              {!lastSubmission.passed &&
                onAssignStep &&
                remediationSteps.slice(0, 2).map((rem) => (
                  <button
                    key={rem.id}
                    type="button"
                    onClick={() => {
                      onAssignStep(student.id, rem.id, {
                        fromTargetStepId: lastSubmission.stepId,
                        lastAccuracy: lastSubmission.accuracyPercent,
                      });
                      onClose();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl border border-amber-400 bg-white px-2.5 py-1.5 text-[11px] font-bold text-amber-900 transition hover:bg-amber-600 hover:text-white"
                  >
                    <CornerUpLeft className="h-3 w-3" />
                    <span>戻り学習へ：S{rem.index + 1} {rem.stage}</span>
                  </button>
                ))}
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                閉じる
              </button>
            </div>
          </div>
        )}

        {/* Main Body: Step 1 (Answer Key) OR Step 2 (Wrong Problem Number Selection & Submit) */}
        {submitStepOpen ? (
          <form onSubmit={handleSubmitGrade} className="flex min-h-0 flex-1 flex-col">
            <div className="flex-1 overflow-y-auto bg-slate-50/70 p-5 sm:p-6">
              <div className="mx-auto max-w-2xl space-y-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black text-slate-900">
                        間違えた問題番号を選択してください
                      </h3>
                      <p className="mt-0.5 text-xs font-medium text-slate-500">
                        STEP {stepSummary.index + 1}：{stepSummary.title}（全{questionCount}問）
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setProblemMarks({})}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-black transition ${
                        wrongCount === 0
                          ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-emerald-400 hover:text-emerald-700'
                      }`}
                    >
                      全問正解（間違いなし）
                    </button>
                  </div>

                  {/* Large Tap-Friendly Wrong Problem Number Grid */}
                  <div className="mt-4 grid grid-cols-5 gap-2 sm:grid-cols-10">
                    {Array.from({ length: questionCount }, (_, idx) => {
                      const isWrong = problemMarks[idx] === 'wrong';
                      return (
                        <button
                          key={`submit-num-${idx}`}
                          type="button"
                          onClick={() => handleToggleMark(idx, 'wrong')}
                          className={`flex h-12 items-center justify-center rounded-xl border-2 font-mono text-sm font-black transition active:scale-95 ${
                            isWrong
                              ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                              : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                          }`}
                          title={
                            isWrong
                              ? `問${idx + 1}の選択を解除`
                              : `問${idx + 1}を間違えた問題として選択`
                          }
                        >
                          {idx + 1}
                        </button>
                      );
                    })}
                  </div>

                  <div className="mt-3 text-xs font-bold">
                    {wrongProblemNumbers.length > 0 ? (
                      <span className="text-rose-700">
                        間違えた問題：{wrongProblemNumbers.map((n) => `問${n}`).join('・')}（
                        {wrongProblemNumbers.length}問ミス）
                      </span>
                    ) : (
                      <span className="text-emerald-700">間違えた問題：なし（全問正解）</span>
                    )}
                  </div>
                </div>

                {/* Live Result Preview */}
                <div
                  className={`rounded-2xl border-2 p-4 text-center ${
                    willPass
                      ? 'border-emerald-200 bg-emerald-50/70'
                      : 'border-amber-200 bg-amber-50/80'
                  }`}
                >
                  <div className="text-xs font-bold text-slate-600">送信される採点結果</div>
                  <div className="mt-1 flex items-baseline justify-center gap-2">
                    <span className="font-mono text-2xl font-black text-slate-900">
                      {correctCount} / {questionCount} 問正解
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 font-mono text-lg font-black ${
                        willPass
                          ? 'bg-emerald-600 text-white'
                          : 'bg-amber-600 text-white'
                      }`}
                    >
                      {accuracyPercent}%
                    </span>
                  </div>
                  <p
                    className={`mt-1.5 text-xs font-black ${
                      willPass ? 'text-emerald-800' : 'text-amber-900'
                    }`}
                  >
                    {willPass
                      ? `合格ライン（${passThreshold}%）達成 → 合格として送信します`
                      : `合格ライン（${passThreshold}%）未満 → 不合格（やり直し類題出題）として送信します`}
                  </p>
                </div>

                {/* Optional Teacher Comment */}
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-600">
                    生徒への一言メモ（任意）
                  </label>
                  <input
                    type="text"
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="例：途中式がとても丁寧です！ / 符号ミスに注意しよう"
                    maxLength={120}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Step 2 Sticky Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5">
              <button
                type="button"
                onClick={() => setSubmitStepOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:bg-slate-100"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>解答一覧に戻る</span>
              </button>

              <button
                type="submit"
                disabled={variantLoading || isAlreadySubmitted}
                className={`inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-sm font-black text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-55 ${
                  willPass
                    ? 'bg-teal-700 hover:bg-teal-800'
                    : 'bg-amber-600 hover:bg-amber-700'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>この結果で送信する</span>
              </button>
            </div>
          </form>
        ) : (
          <>
            {/* Step 1: Answer Key & Optional 1-Tap Marking List */}
            <div className="flex-1 overflow-y-auto bg-slate-50/60 p-4 sm:p-5">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 font-bold text-slate-600">
                  <BookOpen className="h-4 w-4 text-teal-700" />
                  <span>
                    解答一覧（解答を確認し、下の「結果を送信する」から間違えた問題番号を選んで送信できます）
                  </span>
                </div>
                {(wrongCount > 0 || checkedCorrectCount > 0) && !isAlreadySubmitted && (
                  <button
                    type="button"
                    onClick={() => setProblemMarks({})}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>マークをリセット</span>
                  </button>
                )}
              </div>

              {variantLoading ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-teal-200 bg-white py-16 text-center">
                  <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
                  <p className="mt-3 text-sm font-bold text-teal-950">
                    生徒が出題中の問題・解答データを読み込んでいます...
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {worksheet.problems.map((prob, idx) => {
                    const parsed = splitProblemTag(prob.prompt);
                    const mark = problemMarks[idx];
                    const isWrong = mark === 'wrong';
                    const isCorrect = mark === 'correct';

                    return (
                      <div
                        key={`${resolvedActiveStepId}-${activeVariantNum}-${idx}`}
                        className={`flex items-start justify-between gap-3 rounded-2xl border-2 bg-white p-3.5 transition ${
                          isWrong
                            ? 'border-rose-400 bg-rose-50/50 shadow-xs'
                            : isCorrect
                              ? 'border-emerald-300 bg-emerald-50/35'
                              : 'border-slate-200/90 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex min-w-0 flex-1 items-start gap-2.5">
                          <span
                            className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-black ${
                              isWrong
                                ? 'bg-rose-600 text-white'
                                : isCorrect
                                  ? 'bg-emerald-600 text-white'
                                  : 'bg-slate-900 text-white'
                            }`}
                          >
                            {idx + 1}
                          </span>

                          <div className="min-w-0 flex-1">
                            {parsed.tag && (
                              <span
                                className={`mb-1 inline-block rounded px-1.5 py-0.5 text-[10px] font-black ${
                                  parsed.kind === 'prime'
                                    ? 'bg-teal-100 text-teal-900'
                                    : parsed.kind === 'succeed'
                                      ? 'bg-indigo-100 text-indigo-900'
                                      : 'bg-amber-100 text-amber-900'
                                }`}
                              >
                                {parsed.tag}
                              </span>
                            )}

                            {showPrompts && (
                              <div className="mb-1.5 text-xs text-slate-500">
                                <MarkdownMath content={parsed.body} />
                              </div>
                            )}

                            <div className="rounded-xl bg-teal-50/70 px-3 py-2 text-sm font-bold text-slate-950 ring-1 ring-teal-100">
                              <span className="mr-1.5 text-[10px] font-black text-teal-700">答</span>
                              <span className="math-inline">
                                <MarkdownMath content={prob.answer} />
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Optional 1-Tap 〇 / × Buttons (pre-fills Step 2 picker) */}
                        <div className="flex shrink-0 flex-col gap-1.5">
                          <button
                            type="button"
                            disabled={isAlreadySubmitted}
                            onClick={() => handleToggleMark(idx, 'correct')}
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border text-sm font-black transition disabled:opacity-45 ${
                              isCorrect
                                ? 'border-emerald-600 bg-emerald-600 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-700'
                            }`}
                            title={`問${idx + 1}を〇にする`}
                            aria-label={`問${idx + 1}を正解`}
                          >
                            〇
                          </button>
                          <button
                            type="button"
                            disabled={isAlreadySubmitted}
                            onClick={() => handleToggleMark(idx, 'wrong')}
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border text-sm font-black transition disabled:opacity-45 ${
                              isWrong
                                ? 'border-rose-600 bg-rose-600 text-white shadow-xs'
                                : 'border-slate-200 bg-white text-slate-400 hover:border-rose-400 hover:bg-rose-50 hover:text-rose-700'
                            }`}
                            title={`問${idx + 1}を×にする`}
                            aria-label={`問${idx + 1}を不正解`}
                          >
                            ×
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Step 1 Clean Sticky Bottom Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-5 py-3.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-slate-600">
                  STEP {stepSummary.index + 1}（全{questionCount}問・合格 {passThreshold}%〜）
                </span>
                {wrongProblemNumbers.length > 0 && (
                  <span className="rounded-md bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700">
                    仮マーク：× {wrongProblemNumbers.map((n) => `問${n}`).join('・')}
                  </span>
                )}
              </div>

              <button
                type="button"
                disabled={variantLoading || isAlreadySubmitted}
                onClick={() => setSubmitStepOpen(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-6 py-2.5 text-sm font-black text-white shadow-sm transition disabled:cursor-not-allowed disabled:opacity-55 ${
                  isAlreadySubmitted
                    ? 'bg-slate-500'
                    : 'bg-teal-700 hover:bg-teal-800'
                }`}
              >
                <Check className="h-4 w-4" />
                <span>
                  {isAlreadySubmitted
                    ? `送信済み（STEP ${stepSummary.index + 1}）`
                    : '結果を送信する'}
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CornerUpLeft,
  Eye,
  EyeOff,
  FlaskConical,
  Layers,
  LayoutGrid,
  Lightbulb,
  Loader2,
  Lock,
  PenLine,
  RotateCw,
  Shuffle,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  getNextStepId,
  getRemediationSteps,
  getStepDocument,
  getStepSummary,
  getWorksheetData,
  MICRO_STEPS_BY_ID,
  resolveStepId,
  STAGE_GROUPS,
  type StageGroup,
} from '../lib/contentLoader';
import {
  getOrGenerateVariantSet,
  type VariantLoadPhase,
} from '../lib/variantStore';
import {
  getAllAssignedStepIdSet,
  getAssignmentsByStepId,
  getSelfStudyBlockInfo,
  getTestScopeProgress,
  getTestScopeStepIdSet,
  isStepInTestScope,
  type StudentAssignmentItem,
} from '../lib/testScopeUtils';
import { getGroupColorTheme } from '../lib/groupColors';
import { getFirstMoveHint } from '../lib/firstMoveHint';
import {
  getClassGroupForStanding,
  type AnonymousStandingEntry,
  type FriendNiceReaction,
  type StudentStandingsSummary,
} from '../lib/standings';
import type {
  ApprovalRecord,
  StudentProgress,
  UserAccount,
  VariantProblemSet,
} from '../types/curriculum';
import { FriendSidebar } from './FriendSidebar';
import { GeometryFigureSvg } from './GeometryFigureSvg';
import {
  FlashcardPracticeView,
  FlipGridPracticeView,
  type ProblemMark,
} from './InteractivePracticeViews';
import { MarkdownMath } from './MarkdownMath';
import { ProblemMathView, isHissanStepSpec } from './ProblemMathView';
import {
  computeStepPortrait,
  computeStudentRankBySteps,
} from '../lib/rankSystem';
import { StepPortraitSvg } from './StepPortraitSvg';
import { computeStudentRank, StudentAvatarCard } from './StudentAvatarCard';

const RemediationDiagnosisModal = lazy(() =>
  import('./RemediationDiagnosisModal').then((m) => ({
    default: m.RemediationDiagnosisModal,
  }))
);
const TestMockExamModal = lazy(() =>
  import('./TestMockExamModal').then((m) => ({ default: m.TestMockExamModal }))
);

interface StudentDashboardProps {
  user: UserAccount;
  progress: StudentProgress;
  /** Firestoreサーバーから最新の進捗スナップショットを受信済みか（キャッシュとの差分で過去採点が誤発火するのを防ぐ） */
  isProgressSyncedFromServer?: boolean;
  studentAssignments?: StudentAssignmentItem[];
  onOpenStepPicker?: () => void;
  standings?: StudentStandingsSummary | null;
  friendEntries?: AnonymousStandingEntry[];
  friendNices?: FriendNiceReaction[];
  onToggleFavoriteFriend?: (friendId: string) => void;
  onToggleFriendNice?: (friend: AnonymousStandingEntry) => void;
  selectedViewStepId?: string | null;
  onSelectViewStepId?: (stepId: string | null) => void;
  /** グループ課題・テスト範囲から開いて取り組んでいる場合の課題ID（通常自習時は null） */
  activeAssignmentId?: string | null;
  onChangeActiveAssignmentId?: (assignmentId: string | null) => void;
  onRateClarity: (stepId: string, score: 1 | 2 | 3 | 4 | 5) => void;
  onAddConfusionNote: (stepId: string, note: string) => void;
  onSelfGradeSubmit: (
    stepId: string,
    correctCount: number,
    totalCount: number,
    variantId?: string,
    wrongProblemNumbers?: number[],
    options?: { groupId?: string; nextStepOverride?: string | null }
  ) => { passed: boolean; nextStepId: string | null };
  onStartRemediation: (
    remediationStepId: string,
    fromTargetStepId: string,
    lastAccuracy: number,
    studentReason: string
  ) => void;
  onSelectVariantNumber: (stepId: string, variantNumber: number) => void;
  onVariantPoolChanged?: () => void;
}

/** 問題文先頭の **【PRIME ...】** / **【サクシード ...】** / **【AI類題...】** タグを視認性の高いバッジへ分離 */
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

export function StudentDashboard({
  user,
  progress,
  isProgressSyncedFromServer = true,
  studentAssignments = [],
  onOpenStepPicker,
  standings,
  friendEntries = [],
  friendNices = [],
  onToggleFavoriteFriend,
  onToggleFriendNice,
  selectedViewStepId: controlledViewStepId,
  onSelectViewStepId,
  activeAssignmentId,
  onChangeActiveAssignmentId,
  onRateClarity,
  onAddConfusionNote,
  onSelfGradeSubmit,
  onStartRemediation,
  onVariantPoolChanged,
}: StudentDashboardProps) {
  const assignedStepId = resolveStepId(progress.currentStepId);
  const assignedStepIndex = Math.max(
    0,
    ALL_MICRO_STEPS.findIndex((s) => s.id === assignedStepId)
  );

  // 最高到達レベル（これまでの復習範囲）を算出
  const highestReachedIndex = useMemo(() => {
    let maxIdx = assignedStepIndex;
    for (const cid of progress.completedStepIds) {
      const idx = ALL_MICRO_STEPS.findIndex((s) => s.id === resolveStepId(cid));
      if (idx > maxIdx) maxIdx = idx;
    }
    return maxIdx;
  }, [assignedStepIndex, progress.completedStepIds]);

  // 復習モード or 自由選択モードで一時的に表示中のステップID（親のNavbarと同期）
  const [internalViewStepId, setInternalViewStepId] = useState<string | null>(null);
  const selectedViewStepId =
    controlledViewStepId !== undefined ? controlledViewStepId : internalViewStepId;
  const setSelectedViewStepId = (next: string | null) => {
    if (onSelectViewStepId) {
      onSelectViewStepId(next);
    } else {
      setInternalViewStepId(next);
    }
  };
  const [reviewPickerOpen, setReviewPickerOpen] = useState(false);

  const isFreeSelectMode = Boolean(progress.freeSelectEnabled);
  const completedSet = useMemo(
    () => new Set(progress.completedStepIds.map((id) => resolveStepId(id))),
    [progress.completedStepIds]
  );
  const testScopeIdSet = useMemo(
    () => getTestScopeStepIdSet(progress.testScope),
    [progress.testScope]
  );
  const allAssignedStepIdSet = useMemo(
    () => getAllAssignedStepIdSet(studentAssignments),
    [studentAssignments]
  );
  const assignmentsByStep = useMemo(
    () => getAssignmentsByStepId(studentAssignments),
    [studentAssignments]
  );
  const testScopeProgress = useMemo(
    () => getTestScopeProgress(progress, selectedViewStepId ?? assignedStepId),
    [progress, selectedViewStepId, assignedStepId]
  );

  // 自由選択がOFFになったとき、未到達かつ課題・テスト範囲外のレベルを見ていたら割り当てレベルへ戻す
  useEffect(() => {
    if (!selectedViewStepId) return;
    if (isFreeSelectMode) return;
    const resolved = resolveStepId(selectedViewStepId);
    if (
      isStepInTestScope(resolved, progress.testScope) ||
      allAssignedStepIdSet.has(resolved)
    ) {
      return;
    }
    const viewIdx = ALL_MICRO_STEPS.findIndex((s) => s.id === selectedViewStepId);
    if (viewIdx < 0 || viewIdx > highestReachedIndex) {
      setSelectedViewStepId(null);
    }
  }, [
    isFreeSelectMode,
    selectedViewStepId,
    highestReachedIndex,
    progress.testScope,
    allAssignedStepIdSet,
  ]);

  const resolvedStepId = selectedViewStepId ?? assignedStepId;
  const isReviewingOtherStep =
    selectedViewStepId !== null && selectedViewStepId !== assignedStepId;
  const activeStepAssignments = assignmentsByStep.get(resolveStepId(resolvedStepId)) ?? [];
  const isActiveInTestScope = testScopeIdSet.has(resolveStepId(resolvedStepId));
  const isActiveInAnyAssignment =
    isActiveInTestScope || activeStepAssignments.length > 0;

  const activeStep = useMemo(() => getStepDocument(resolvedStepId, 0), [resolvedStepId]);
  const activeStepId = activeStep.frontmatter.id;
  // グループ課題・テスト範囲から開いている場合のみ「課題モード」として扱う（普段の自習では null）
  const activeAssignment = useMemo(() => {
    if (!activeAssignmentId) return null;
    const found = studentAssignments.find((a) => a.id === activeAssignmentId) ?? null;
    if (!found) return null;
    return found.stepIdSet.has(resolveStepId(activeStepId)) ? found : null;
  }, [activeAssignmentId, studentAssignments, activeStepId]);

  const findNextStepInAssignment = (
    assignment: StudentAssignmentItem,
    currentId: string,
    extraCompletedId?: string
  ): string | null => {
    const resolvedCur = resolveStepId(currentId);
    const doneSet = new Set(
      (progress.completedStepIds ?? []).map((id) => resolveStepId(id))
    );
    if (extraCompletedId) doneSet.add(resolveStepId(extraCompletedId));
    const pos = assignment.stepIds.indexOf(resolvedCur);
    if (pos >= 0) {
      for (let i = pos + 1; i < assignment.stepIds.length; i += 1) {
        if (!doneSet.has(assignment.stepIds[i])) {
          return assignment.stepIds[i];
        }
      }
    }
    return assignment.stepIds.find((sid) => !doneSet.has(sid)) ?? null;
  };

  const nextStepInActiveAssignment = useMemo(() => {
    if (!activeAssignment) return null;
    return findNextStepInAssignment(activeAssignment, activeStepId, activeStepId);
  }, [activeAssignment, activeStepId, progress.completedStepIds]);
  const selfStudyBlockInfo = useMemo(
    () => getSelfStudyBlockInfo(activeStepId, progress, studentAssignments),
    [activeStepId, progress, studentAssignments]
  );
  const effectiveSelfStudyEnabled =
    Boolean(progress.selfStudyEnabled) && !selfStudyBlockInfo.blocked;
  const activeVariantNum = progress.activeVariantByStep[activeStepId] ?? 0;

  // 復習可能（到達済み・現在より前）のステップ一覧
  const reviewableSteps = useMemo(
    () => ALL_MICRO_STEPS.slice(0, highestReachedIndex),
    [highestReachedIndex]
  );
  const reviewableStages = useMemo(
    () =>
      STAGE_GROUPS.filter((st) =>
        reviewableSteps.some((s) => s.stage === st)
      ),
    [reviewableSteps]
  );
  const [reviewStage, setReviewStage] = useState<StageGroup>(STAGE_GROUPS[0]);
  useEffect(() => {
    if (reviewableStages.length > 0 && !reviewableStages.includes(reviewStage)) {
      setReviewStage(reviewableStages[reviewableStages.length - 1]);
    }
  }, [reviewableStages, reviewStage]);

  const activeSpec = MICRO_STEPS_BY_ID[activeStepId];
  const isPrimeStep = activeSpec?.template === 'prime_workbook';
  const primeOrigCount = Number(activeSpec?.params?.primeOriginalCount ?? 0);
  const primeSucceedCount = Number(activeSpec?.params?.succeedSupplementCount ?? 0);
  const primeAiCount = Number(activeSpec?.params?.aiSupplementCount ?? 0);
  const shouldLoadSharedVariant = (isPrimeStep && primeAiCount > 0) || activeVariantNum > 0;
  const expectedStorageVariantNum = isPrimeStep ? activeVariantNum + 1 : activeVariantNum;

  // Base worksheet (v0) + async loaded variant set (PRIME: v0〜, その他: v1〜 で Firestore共有キャッシュ or Gemini AI)
  const baseWorksheet = useMemo(
    () => getWorksheetData(activeStepId, 0),
    [activeStepId]
  );
  const [loadedVariant, setLoadedVariant] = useState<VariantProblemSet | null>(null);
  const [variantLoading, setVariantLoading] = useState(false);
  const [variantLoadPhase, setVariantLoadPhase] = useState<VariantLoadPhase>('checking');
  const currentVariantKey = `${activeStepId}:${expectedStorageVariantNum}`;
  const [variantResolvedKey, setVariantResolvedKey] = useState<string | null>(null);
  const isVariantBusy =
    shouldLoadSharedVariant && (variantLoading || variantResolvedKey !== currentVariantKey);

  const worksheet = useMemo(() => {
    if (
      shouldLoadSharedVariant &&
      loadedVariant &&
      loadedVariant.stepId === activeStepId &&
      loadedVariant.variantNumber === expectedStorageVariantNum &&
      loadedVariant.problems?.length
    ) {
      return {
        explanation: baseWorksheet.explanation,
        workedExample: baseWorksheet.workedExample,
        problems: loadedVariant.problems,
        questionCount: loadedVariant.problems.length,
      };
    }
    return activeVariantNum > 0
      ? getWorksheetData(activeStepId, activeVariantNum)
      : baseWorksheet;
  }, [
    activeStepId,
    activeVariantNum,
    baseWorksheet,
    expectedStorageVariantNum,
    loadedVariant,
    shouldLoadSharedVariant,
  ]);

  const stepIndex = Math.max(
    0,
    ALL_MICRO_STEPS.findIndex((s) => s.id === activeStepId)
  );
  const totalSteps = ALL_MICRO_STEPS.length;
  const questionCount = worksheet.questionCount;
  // 自習モードでは必ず90%以上を合格ラインとして強制
  const passThreshold = Math.max(90, progress.passThresholdPercent ?? 90);

  // UI toggles (explanation & answers hidden by default!)
  const [showExplanation, setShowExplanation] = useState(false);
  const [showFirstMoveHint, setShowFirstMoveHint] = useState(false);
  const [mockExamOpen, setMockExamOpen] = useState(false);
  const [showAnswers, setShowAnswers] = useState(false);
  const [gradingPanelOpen, setGradingPanelOpen] = useState(false);

  // LoL-style right friend sidebar open state (default open on desktop >= 1024px)
  const [friendSidebarOpen, setFriendSidebarOpen] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('mathstep_friend_sidebar_open_v1');
      if (saved === '1') return true;
      if (saved === '0') return false;
    } catch {
      // ignore
    }
    return typeof window !== 'undefined' ? window.innerWidth >= 1024 : true;
  });

  useEffect(() => {
    try {
      localStorage.setItem('mathstep_friend_sidebar_open_v1', friendSidebarOpen ? '1' : '0');
    } catch {
      // ignore
    }
  }, [friendSidebarOpen]);

  // Answer display layout: 'bottom' (今までの下表示・デフォルト) | 'side' (横並び表示)
  const [answerLayout, setAnswerLayout] = useState<'bottom' | 'side'>(() => {
    try {
      const saved = localStorage.getItem('mathstep_answer_layout_v1');
      if (saved === 'side' || saved === 'bottom') return saved;
    } catch {
      // ignore
    }
    return 'bottom';
  });

  useEffect(() => {
    try {
      localStorage.setItem('mathstep_answer_layout_v1', answerLayout);
    } catch {
      // ignore
    }
  }, [answerLayout]);

  // Practice display mode: 'list' (標準一覧) | 'flip-grid' (めくり一覧) | 'flashcard' (1問ずつフラッシュカード)
  const [practiceMode, setPracticeMode] = useState<'list' | 'flip-grid' | 'flashcard'>(() => {
    try {
      const saved = localStorage.getItem('mathstep_practice_mode_v1');
      if (saved === 'list' || saved === 'flip-grid' || saved === 'flashcard') return saved;
    } catch {
      // ignore
    }
    return 'list';
  });

  useEffect(() => {
    try {
      localStorage.setItem('mathstep_practice_mode_v1', practiceMode);
    } catch {
      // ignore
    }
  }, [practiceMode]);

  // Per-question 〇/× marks shared between Flashcard & Flip-Grid modes (syncs with correctCount)
  const [problemMarks, setProblemMarks] = useState<Record<number, ProblemMark>>({});

  // Compact / Standard / Vertical grid density toggle (persisted in localStorage; 'auto' compacts short calculation drills)
  const [densityMode, setDensityMode] = useState<'auto' | 'compact' | 'standard' | 'vertical'>(() => {
    try {
      const saved = localStorage.getItem('mathstep_density_mode_v1');
      if (
        saved === 'compact' ||
        saved === 'standard' ||
        saved === 'vertical' ||
        saved === 'auto'
      ) {
        return saved;
      }
    } catch {
      // ignore
    }
    return 'auto';
  });

  useEffect(() => {
    try {
      localStorage.setItem('mathstep_density_mode_v1', densityMode);
    } catch {
      // ignore
    }
  }, [densityMode]);

  // 筆算ステップの縦書き／横式表示トグル（デフォルトは縦書き筆算）
  const [hissanLayout, setHissanLayout] = useState<'vertical' | 'horizontal'>(() => {
    try {
      const saved = localStorage.getItem('mathstep_hissan_layout_v1');
      if (saved === 'vertical' || saved === 'horizontal') return saved;
    } catch {
      // ignore
    }
    return 'vertical';
  });

  useEffect(() => {
    try {
      localStorage.setItem('mathstep_hissan_layout_v1', hissanLayout);
    } catch {
      // ignore
    }
  }, [hissanLayout]);

  const isHissanStep = useMemo(
    () =>
      isHissanStepSpec({
        stage: activeStep.frontmatter.stage,
        category: activeStep.frontmatter.category,
        title: activeStep.frontmatter.title,
        explanation: worksheet.explanation,
      }),
    [activeStep, worksheet.explanation]
  );

  const showVerticalHissan = isHissanStep && hissanLayout === 'vertical';

  const isShortCalcDrill = useMemo(() => {
    if (worksheet.problems.length === 0) return false;
    let totalLen = 0;
    let maxLen = 0;
    for (const p of worksheet.problems) {
      if (p.prompt.includes('<svg') || p.answer.includes('<svg')) return false;
      const body = splitProblemTag(p.prompt).body.trim();
      const len = body.length;
      totalLen += len;
      if (len > maxLen) maxLen = len;
    }
    const avgLen = totalLen / worksheet.problems.length;
    return avgLen <= 38 && maxLen <= 68;
  }, [worksheet.problems]);

  const useVerticalList = densityMode === 'vertical';
  const useCompactGrid =
    !useVerticalList &&
    (densityMode === 'compact' || (densityMode === 'auto' && isShortCalcDrill));

  // Self-grading & confirmation modal state (derived strictly from wrongProblemNumbers)
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isSubmittingGrade, setIsSubmittingGrade] = useState(false);
  const submitLockRef = useRef<string | null>(null);
  const [diagnosisOpen, setDiagnosisOpen] = useState(false);
  const [lastFailedAccuracy, setLastFailedAccuracy] = useState<number>(0);
  const [transitionBanner, setTransitionBanner] = useState<{
    kind: 'pass' | 'retry';
    message: string;
  } | null>(null);

  // Count consecutive failed attempts on this step
  const consecutiveFailsOnStep = useMemo(() => {
    let count = 0;
    for (const app of progress.approvals) {
      if (resolveStepId(app.stepId) !== activeStepId) break;
      if (app.passed) break;
      count += 1;
    }
    return count;
  }, [progress.approvals, activeStepId]);

  // Minimal feedback note state
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteInput, setNoteInput] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [celebration, setCelebration] = useState<{
    id: number;
    kind: 'pass' | 'rankup' | 'challenge';
    headline: string;
    subline: string;
    evolution?: {
      beforeRank: number;
      beforeRankName: string;
      beforeCleared: number;
      beforeStars: number;
      afterRank: number;
      afterRankName: string;
      afterCleared: number;
      afterStars: number;
      changes: string[];
    };
  } | null>(null);

  // 教員から採点結果（合格/不合格）が届いたときに、生徒がクリックして消すまで最前面に固定表示する通知オーバーレイ
  // ・既知の教員採点ID集合（known）をサーバー同期後に端末保存し、アップデート前の過去合格やキャッシュ差分の誤発火を完全に防ぐ
  // ・新規に着信した教員採点IDだけを pending に保存し、クリックされるまでスリープ復帰・再読込後も保持する
  const dismissedTeacherGradesKey = `mathstep_dismissed_teacher_grades_v1_${user.id}`;
  const pendingTeacherGradeKey = `mathstep_pending_teacher_grade_v2_${user.id}`;
  const knownTeacherGradesKey = `mathstep_known_teacher_grades_v2_${user.id}`;

  const readIdSetFromStorage = (storageKey: string): Set<string> | null => {
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw === null) return null;
      const parsed = JSON.parse(raw) as string[];
      if (Array.isArray(parsed)) return new Set(parsed);
    } catch {
      // ignore
    }
    return null;
  };

  const writeIdSetToStorage = (storageKey: string, ids: Iterable<string>, maxItems = 300) => {
    try {
      const unique = Array.from(new Set(ids)).slice(-maxItems);
      localStorage.setItem(storageKey, JSON.stringify(unique));
    } catch {
      // ignore
    }
  };

  const [teacherGradeNotice, setTeacherGradeNotice] = useState<ApprovalRecord | null>(() => {
    try {
      const raw = localStorage.getItem(pendingTeacherGradeKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as ApprovalRecord;
      if (!parsed || typeof parsed.id !== 'string' || parsed.mode !== 'teacher') {
        return null;
      }
      const dismissed = readIdSetFromStorage(dismissedTeacherGradesKey) ?? new Set<string>();
      return dismissed.has(parsed.id) ? null : parsed;
    } catch {
      return null;
    }
  });
  const seenTeacherGradeIdsRef = useRef<Set<string>>(new Set());
  const teacherGradeInitRef = useRef<boolean>(false);
  const teacherGradeUserRef = useRef<string>(user.id);

  // 共有端末等でログインアカウントが切り替わった場合は通知状態を完全にリセット
  useEffect(() => {
    if (teacherGradeUserRef.current !== user.id) {
      teacherGradeUserRef.current = user.id;
      seenTeacherGradeIdsRef.current = new Set();
      teacherGradeInitRef.current = false;
      try {
        const raw = localStorage.getItem(pendingTeacherGradeKey);
        const parsed = raw ? (JSON.parse(raw) as ApprovalRecord) : null;
        const dismissed = readIdSetFromStorage(dismissedTeacherGradesKey) ?? new Set<string>();
        setTeacherGradeNotice(
          parsed && parsed.mode === 'teacher' && !dismissed.has(parsed.id) ? parsed : null
        );
      } catch {
        setTeacherGradeNotice(null);
      }
    }
  }, [user.id, pendingTeacherGradeKey, dismissedTeacherGradesKey]);

  const dismissTeacherGradeNotice = (approvalId: string) => {
    const teacherIdsNow = (progress.approvals ?? [])
      .filter((a) => a.mode === 'teacher')
      .map((a) => a.id);
    const idsToDismiss = [approvalId, ...teacherIdsNow];

    const existingDismissed = readIdSetFromStorage(dismissedTeacherGradesKey) ?? new Set<string>();
    const existingKnown = readIdSetFromStorage(knownTeacherGradesKey) ?? new Set<string>();
    writeIdSetToStorage(dismissedTeacherGradesKey, [...existingDismissed, ...idsToDismiss], 300);
    writeIdSetToStorage(knownTeacherGradesKey, [...existingKnown, ...idsToDismiss], 300);
    try {
      localStorage.removeItem(pendingTeacherGradeKey);
    } catch {
      // ignore
    }
    for (const id of idsToDismiss) {
      seenTeacherGradeIdsRef.current.add(id);
    }
    setTeacherGradeNotice(null);
  };

  useEffect(() => {
    const approvals = progress.approvals ?? [];
    // Firestoreサーバーから最新データを受信するまでは、古いローカルキャッシュとの差分で誤発火させない
    if (!isProgressSyncedFromServer) return;

    const dismissedSet = readIdSetFromStorage(dismissedTeacherGradesKey) ?? new Set<string>();
    const storedKnownSet = readIdSetFromStorage(knownTeacherGradesKey);

    const applyTeacherGradeArrival = (app: ApprovalRecord, isLiveArrival: boolean) => {
      try {
        localStorage.setItem(pendingTeacherGradeKey, JSON.stringify(app));
      } catch {
        // ignore
      }
      setTeacherGradeNotice(app);

      // 合格時、ライブ着信またはまだ合格前のステップが表示されたままなら次のステップ（グループ課題中なら同じグループの次STEP）へ自動遷移させる
      if (
        app.passed &&
        (isLiveArrival ||
          (selectedViewStepId &&
            resolveStepId(selectedViewStepId) === resolveStepId(app.stepId)))
      ) {
        const gradedStepId = resolveStepId(app.stepId);
        const matchedAssignment =
          (app.groupId
            ? studentAssignments.find(
                (a) => a.groupId === app.groupId && a.stepIdSet.has(gradedStepId)
              )
            : undefined) ??
          (activeAssignmentId
            ? studentAssignments.find(
                (a) => a.id === activeAssignmentId && a.stepIdSet.has(gradedStepId)
              )
            : undefined) ??
          studentAssignments.find(
            (a) => Boolean(a.groupId) && a.stepIdSet.has(gradedStepId)
          );

        if (matchedAssignment) {
          onChangeActiveAssignmentId?.(matchedAssignment.id);
          const nextGroupStep = findNextStepInAssignment(
            matchedAssignment,
            gradedStepId,
            gradedStepId
          );
          if (nextGroupStep) {
            setSelectedViewStepId(nextGroupStep);
          }
        } else if (
          selectedViewStepId &&
          resolveStepId(selectedViewStepId) === gradedStepId
        ) {
          const nextSequential = getNextStepId(gradedStepId);
          if (nextSequential && resolveStepId(progress.currentStepId) === nextSequential) {
            setSelectedViewStepId(null);
          } else if (nextSequential) {
            setSelectedViewStepId(nextSequential);
          }
        }
      }
    };

    const currentTeacherIds = approvals
      .filter((a) => a.mode === 'teacher')
      .map((a) => a.id);

    if (!teacherGradeInitRef.current) {
      teacherGradeInitRef.current = true;
      for (const a of approvals) {
        seenTeacherGradeIdsRef.current.add(a.id);
      }

      // この端末での初回起動（アップデート直後・新規端末ログイン時）は、
      // 既存の過去採点をすべて「確認済みベースライン」として静かに登録し、過去の合格ポップアップは一切出さない
      if (storedKnownSet === null) {
        writeIdSetToStorage(knownTeacherGradesKey, currentTeacherIds, 300);
        writeIdSetToStorage(
          dismissedTeacherGradesKey,
          [...dismissedSet, ...currentTeacherIds],
          300
        );
        return;
      }

      // 既にベースラインを持つ端末での再読込・スリープ復帰時：
      // 1. クリック未完了のまま残っていた pending 通知があれば復元
      let restoredPending = false;
      try {
        const rawPending = localStorage.getItem(pendingTeacherGradeKey);
        if (rawPending) {
          const pendingApp = JSON.parse(rawPending) as ApprovalRecord;
          if (
            pendingApp &&
            typeof pendingApp.id === 'string' &&
            pendingApp.mode === 'teacher' &&
            !dismissedSet.has(pendingApp.id)
          ) {
            setTeacherGradeNotice(pendingApp);
            restoredPending = true;
          } else {
            localStorage.removeItem(pendingTeacherGradeKey);
          }
        }
      } catch {
        // ignore
      }

      // 2. スリープ中／再読込中に新しく届いた最新1件（approvals[0]）が未確認の教員採点なら表示
      const latest = approvals[0];
      if (
        latest &&
        latest.mode === 'teacher' &&
        !storedKnownSet.has(latest.id) &&
        !dismissedSet.has(latest.id)
      ) {
        applyTeacherGradeArrival(latest, false);
      } else if (!restoredPending) {
        // 念のため既存IDをすべて既知集合に同期しておく
        writeIdSetToStorage(
          knownTeacherGradesKey,
          [...storedKnownSet, ...currentTeacherIds],
          300
        );
        return;
      }

      writeIdSetToStorage(
        knownTeacherGradesKey,
        [...storedKnownSet, ...currentTeacherIds],
        300
      );
      return;
    }

    // ライブ着信：サーバー同期済みの画面で新しく届いた教員採点だけを100%確実に表示する
    const unseen = approvals.filter((a) => !seenTeacherGradeIdsRef.current.has(a.id));
    if (unseen.length === 0) return;
    for (const a of unseen) {
      seenTeacherGradeIdsRef.current.add(a.id);
    }

    const knownBefore = storedKnownSet ?? new Set<string>();
    const newestTeacher = unseen.find(
      (a) =>
        a.mode === 'teacher' &&
        !knownBefore.has(a.id) &&
        !dismissedSet.has(a.id)
    );
    writeIdSetToStorage(
      knownTeacherGradesKey,
      [...knownBefore, ...currentTeacherIds],
      300
    );
    if (newestTeacher) {
      applyTeacherGradeArrival(newestTeacher, true);
    }
  }, [
    isProgressSyncedFromServer,
    progress.approvals,
    progress.currentStepId,
    dismissedTeacherGradesKey,
    pendingTeacherGradeKey,
    knownTeacherGradesKey,
    studentAssignments,
    activeAssignmentId,
    selectedViewStepId,
  ]);

  // Load or generate shared variant set (PRIME steps load AI supplements from v0; other steps on v1+)
  useEffect(() => {
    let cancelled = false;
    if (!shouldLoadSharedVariant) {
      setLoadedVariant(null);
      setVariantLoading(false);
      setVariantResolvedKey(currentVariantKey);
      return;
    }

    setVariantLoading(true);
    setVariantLoadPhase('checking');
    setShowAnswers(false);
    setConfirmOpen(false);
    getOrGenerateVariantSet(activeStep, activeVariantNum, (phase) => {
      if (!cancelled) setVariantLoadPhase(phase);
    })
      .then(({ variant }) => {
        if (cancelled) return;
        setLoadedVariant(variant);
        onVariantPoolChanged?.();
      })
      .catch(() => {
        if (!cancelled) setLoadedVariant(null);
      })
      .finally(() => {
        if (!cancelled) {
          setVariantResolvedKey(currentVariantKey);
          setVariantLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeStep, activeVariantNum, currentVariantKey, onVariantPoolChanged, shouldLoadSharedVariant]);

  // Reset per-sheet UI when step or variant changes
  useEffect(() => {
    setProblemMarks({});
    setShowExplanation(false);
    setShowFirstMoveHint(false);
    setShowAnswers(false);
    setGradingPanelOpen(false);
    setConfirmOpen(false);
    setIsSubmittingGrade(false);
    submitLockRef.current = null;
    setShowNoteForm(false);
  }, [activeStepId, activeVariantNum, questionCount]);

  const wrongProblemNumbers = useMemo(() => {
    const nums: number[] = [];
    for (let i = 0; i < questionCount; i += 1) {
      if (problemMarks[i] === 'wrong') {
        nums.push(i + 1);
      }
    }
    return nums;
  }, [problemMarks, questionCount]);

  const correctCount = Math.max(0, questionCount - wrongProblemNumbers.length);

  const getFirstMoveHintForPrompt = (problemPrompt?: string) =>
    getFirstMoveHint({
      title: activeStep.frontmatter.title,
      category: activeStep.frontmatter.category,
      stage: activeStep.frontmatter.stage,
      explanation: worksheet.explanation,
      workedExampleFirstStep: worksheet.workedExample.steps[0],
      problemPrompt,
    });

  const stepFirstMoveHint = useMemo(
    () =>
      getFirstMoveHint({
        title: activeStep.frontmatter.title,
        category: activeStep.frontmatter.category,
        stage: activeStep.frontmatter.stage,
        explanation: worksheet.explanation,
        workedExampleFirstStep: worksheet.workedExample.steps[0],
      }),
    [activeStep, worksheet.explanation, worksheet.workedExample.steps]
  );

  const handleMarkProblem = (index: number, mark: ProblemMark) => {
    setProblemMarks((prev) => ({ ...prev, [index]: mark }));
  };

  const toggleWrongProblem = (index: number) => {
    setProblemMarks((prev) => {
      const next = { ...prev };
      if (next[index] === 'wrong') {
        delete next[index];
      } else {
        next[index] = 'wrong';
      }
      return next;
    });
  };

  const handleClearMarks = () => {
    setProblemMarks({});
  };

  // Build remediation candidates (explicit prerequisites + immediate previous step as fallback)
  const remediationSteps = useMemo(() => {
    const linked = getRemediationSteps(activeStepId);
    if (linked.length > 0) return linked;
    if (stepIndex > 0) {
      const prev = ALL_MICRO_STEPS[stepIndex - 1];
      return [
        {
          id: prev.id,
          stage: prev.stage,
          category: prev.category,
          title: prev.title,
          index: stepIndex - 1,
        },
      ];
    }
    return [];
  }, [activeStepId, stepIndex]);

  const currentRating = progress.clarityRatings[activeStepId]?.score;
  const currentAccuracy = Math.round((correctCount / questionCount) * 100);
  const willPass = currentAccuracy >= passThreshold;

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const handleConfirmGrade = () => {
    if (isVariantBusy || !effectiveSelfStudyEnabled) return;
    const submitKey = `${activeStepId}:${activeVariantNum}`;
    if (submitLockRef.current === submitKey || isSubmittingGrade) return;
    submitLockRef.current = submitKey;
    setIsSubmittingGrade(true);

    const prevLevel = stepIndex + 1;
    const prevTitle = activeStep.frontmatter.title;
    const prevRankInfo = computeStudentRank(progress);
    const prevPortrait = computeStepPortrait(progress.completedStepIds.length);
    const accuracy = Math.round((correctCount / questionCount) * 100);
    const variantId = activeVariantNum > 0 ? `${activeStepId}-v${activeVariantNum}` : undefined;

    const alreadyCleared = progress.completedStepIds.includes(activeStepId);
    const nextStepFromActiveAssignment = activeAssignment
      ? findNextStepInAssignment(activeAssignment, activeStepId, activeStepId)
      : null;

    const result = onSelfGradeSubmit(
      activeStepId,
      correctCount,
      questionCount,
      variantId,
      wrongProblemNumbers,
      activeAssignment
        ? {
            groupId: activeAssignment.groupId,
            nextStepOverride: nextStepFromActiveAssignment,
          }
        : undefined
    );
    setConfirmOpen(false);
    setGradingPanelOpen(false);
    // 同じステップに留まった場合（既にクリア済みの復習ステップ等）のみ1.5秒後にロック解除
    window.setTimeout(() => {
      if (submitLockRef.current === submitKey) {
        submitLockRef.current = null;
        setIsSubmittingGrade(false);
      }
    }, 1500);

    const nextClearedCount =
      result.passed && !alreadyCleared
        ? progress.completedStepIds.length + 1
        : progress.completedStepIds.length;
    const nextRankInfo = computeStudentRankBySteps(nextClearedCount, totalSteps);
    const nextPortrait = computeStepPortrait(nextClearedCount);
    const didRankUp = nextRankInfo.rank > prevRankInfo.rank;
    const didPortraitBorderUp = nextPortrait.border.id !== prevPortrait.border.id;
    const didPortraitStarUp = nextPortrait.stars > prevPortrait.stars;

    if (result.passed) {
      const celebId = Date.now();
      const changes: string[] = [];
      if (didRankUp) {
        changes.push(
          `Rank ${prevRankInfo.rank} ${prevRankInfo.tier.nameJa} → Rank ${nextRankInfo.rank} ${nextRankInfo.tier.nameJa}`
        );
      }
      if (didPortraitBorderUp) {
        changes.push(`ポートレート枠が新しく進化！`);
      }
      if (didPortraitStarUp) {
        changes.push(`ポートレート ★${prevPortrait.stars} → ★${nextPortrait.stars}`);
      }
      const hasEvolution = didRankUp || didPortraitBorderUp || didPortraitStarUp;

      const headline = didRankUp
        ? `RANK UP!! → ${nextRankInfo.tier.nameJa}`
        : didPortraitBorderUp
        ? 'PORTRAIT EVOLUTION!!'
        : didPortraitStarUp
        ? `STAR UP!! ★${nextPortrait.stars}`
        : 'STEP CLEAR!!';
      const subline = didRankUp
        ? `全制覇 ${nextRankInfo.completionPct.toFixed(1)}% 突破！新ランクアイコン解禁！`
        : didPortraitBorderUp || didPortraitStarUp
        ? `累計 ${nextClearedCount} STEP 到達！ポートレートが進化した！`
        : `正答率 ${accuracy}% で見事突破！次のステップへ！`;

      setCelebration({
        id: celebId,
        kind: hasEvolution ? 'rankup' : 'pass',
        headline,
        subline,
        ...(hasEvolution
          ? {
              evolution: {
                beforeRank: prevRankInfo.rank,
                beforeRankName: prevRankInfo.tier.nameJa,
                beforeCleared: progress.completedStepIds.length,
                beforeStars: prevPortrait.stars,
                afterRank: nextRankInfo.rank,
                afterRankName: nextRankInfo.tier.nameJa,
                afterCleared: nextClearedCount,
                afterStars: nextPortrait.stars,
                changes,
              },
            }
          : {}),
      });
      setTimeout(
        () => {
          setCelebration((cur) => (cur?.id === celebId ? null : cur));
        },
        hasEvolution ? 4600 : 2600
      );

      // グループ課題・テスト範囲モード中（自由選択ON/OFFややり直し再生成版に関わらず同じ課題の次の未クリアへ進む）
      if (activeAssignment) {
        const assignmentLabel = `${activeAssignment.teacherName}・${activeAssignment.title}`;
        if (nextStepFromActiveAssignment) {
          const nextIdx = ALL_MICRO_STEPS.findIndex(
            (s) => s.id === nextStepFromActiveAssignment
          );
          setSelectedViewStepId(nextStepFromActiveAssignment);
          setTransitionBanner({
            kind: 'pass',
            message: `${assignmentLabel} STEP ${prevLevel}「${prevTitle}」に合格（${accuracy}%）！次のグループ課題（STEP ${
              nextIdx + 1
            }）へ進みました。`,
          });
        } else {
          setTransitionBanner({
            kind: 'pass',
            message: `${assignmentLabel} STEP ${prevLevel}「${prevTitle}」に合格（${accuracy}%）！この課題範囲をすべてクリアしました！`,
          });
        }
      } else if (!isFreeSelectMode && isReviewingOtherStep && isActiveInAnyAssignment) {
        const updatedCompleted = alreadyCleared
          ? progress.completedStepIds
          : [...progress.completedStepIds, activeStepId];
        const primaryAssignment = activeStepAssignments[0] ?? null;
        const nextStepFromAssignment = primaryAssignment
          ? findNextStepInAssignment(primaryAssignment, activeStepId, activeStepId)
          : getTestScopeProgress(
              { ...progress, completedStepIds: updatedCompleted },
              activeStepId
            )?.nextUncompletedStepId ?? null;

        const assignmentLabel = primaryAssignment
          ? `${primaryAssignment.teacherName}・${primaryAssignment.title}`
          : 'テスト範囲';

        if (nextStepFromAssignment) {
          const nextIdx = ALL_MICRO_STEPS.findIndex((s) => s.id === nextStepFromAssignment);
          setSelectedViewStepId(nextStepFromAssignment);
          setTransitionBanner({
            kind: 'pass',
            message: `${assignmentLabel} STEP ${prevLevel}「${prevTitle}」に合格（${accuracy}%）！次の未クリア課題（STEP ${
              nextIdx + 1
            }）へ進みました。`,
          });
        } else {
          setTransitionBanner({
            kind: 'pass',
            message: `${assignmentLabel} STEP ${prevLevel}「${prevTitle}」に合格（${accuracy}%）！この課題範囲をすべてクリアしました！`,
          });
        }
      } else {
        // 普段の通常自習モード：次のSTEP (+1) へ順に進む
        if (isReviewingOtherStep && result.nextStepId) {
          setSelectedViewStepId(result.nextStepId);
        }
        setTransitionBanner({
          kind: 'pass',
          message: result.nextStepId
            ? `ステップ ${prevLevel}「${prevTitle}」に合格（${accuracy}%）しました！新しいステップへ進みました。`
            : `全ステップを完了しました（正答率 ${accuracy}%）！`,
        });
      }
    } else {
      const celebId = Date.now();
      setCelebration({
        id: celebId,
        kind: 'challenge',
        headline: 'NICE CHALLENGE!!',
        subline: `${questionCount}問やりきった！新しい類題でリベンジ！`,
      });
      setTimeout(() => {
        setCelebration((cur) => (cur?.id === celebId ? null : cur));
      }, 2400);

      setLastFailedAccuracy(accuracy);
      setTransitionBanner({
        kind: 'retry',
        message: isPrimeStep
          ? `正答率 ${accuracy}%（合格基準 ${passThreshold}%）でした。PRIME原題 ${primeOrigCount}問 はそのまま出題し、補充の ${primeSucceedCount + primeAiCount}問（${[
              primeSucceedCount > 0 ? `サクシード${primeSucceedCount}問` : '',
              primeAiCount > 0 ? `AI類題${primeAiCount}問` : '',
            ]
              .filter(Boolean)
              .join('＋')}）を新しい問題に入れ替えました。`
          : `正答率 ${accuracy}%（合格基準 ${passThreshold}%）でした。同じステップの類題（全${questionCount}問）に切り替わりました。`,
      });
      // 不合格時は毎回「再挑戦する／前の関連ステップへ戻る」選択ポップアップを表示！
      setDiagnosisOpen(true);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleNoteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteInput.trim()) return;
    onAddConfusionNote(activeStepId, noteInput);
    setNoteInput('');
    setShowNoteForm(false);
    showToast('メモを記録しました');
  };

  return (
    <div
      className={`transition-[padding] duration-200 ${
        friendSidebarOpen ? 'lg:pr-[268px]' : 'lg:pr-12'
      }`}
    >
    <div
      className={`mx-auto max-w-5xl px-4 pt-5 sm:px-6 ${
        gradingPanelOpen ? 'pb-[440px]' : 'pb-28'
      }`}
    >
      {/* Zero-Blocking Celebration Confetti & Pop Burst Overlay */}
      {celebration && (
        <div
          key={celebration.id}
          className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
          aria-live="polite"
        >
          {(celebration.kind === 'pass' || celebration.kind === 'rankup') &&
            Array.from({ length: 32 }, (_, i) => {
              const colors = ['#F59E0B', '#10B981', '#06B6D4', '#EC4899', '#8B5CF6', '#FACC15'];
              const left = `${(i * 3.1 + (i % 5) * 2) % 98}%`;
              const delay = `${(i % 8) * 0.08}s`;
              const dur = `${1.7 + (i % 5) * 0.22}s`;
              const drift = `${(i % 2 === 0 ? 1 : -1) * (24 + (i % 6) * 14)}px`;
              return (
                <span
                  key={i}
                  className="ms-confetti-piece rounded-xs"
                  style={
                    {
                      left,
                      width: i % 3 === 0 ? '10px' : '7px',
                      height: i % 2 === 0 ? '14px' : '8px',
                      backgroundColor: colors[i % colors.length],
                      animationDelay: delay,
                      '--ms-dur': dur,
                      '--ms-drift': drift,
                    } as React.CSSProperties
                  }
                />
              );
            })}

          <div className="flex justify-center px-4 pt-14">
            {celebration.evolution ? (
              /* Before → After 進化ビジュアルカード（ステータス格納中でも変化が一目でわかる！） */
              <div className="pointer-events-auto relative w-full max-w-md rounded-3xl border-2 border-amber-300 bg-gradient-to-br from-[#140c29] via-[#271246] to-[#1a1333] p-5 text-white shadow-[0_20px_60px_rgba(245,158,11,0.5)]">
                <button
                  type="button"
                  onClick={() => setCelebration(null)}
                  className="absolute top-3 right-3 rounded-full bg-white/10 p-1.5 text-white/75 transition hover:bg-white/20 hover:text-white"
                  aria-label="閉じる"
                >
                  <X className="h-4 w-4" />
                </button>

                <div className="text-center">
                  <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-300 via-yellow-200 to-orange-400 px-3 py-0.5 text-[11px] font-black text-slate-950">
                    <Sparkles className="h-3.5 w-3.5" />
                    EVOLUTION!!
                  </div>
                  <div className="mt-1.5 text-xl font-black tracking-wide text-amber-200">
                    {celebration.headline}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold text-white/80">
                    {celebration.subline}
                  </div>
                </div>

                {/* Before → After Portrait Comparison */}
                <div className="mt-4 flex items-center justify-center gap-3 sm:gap-5">
                  <div className="flex flex-col items-center opacity-75">
                    <span className="mb-1 text-[10px] font-bold tracking-wider text-slate-300">
                      BEFORE
                    </span>
                    <StepPortraitSvg
                      rank={celebration.evolution.beforeRank}
                      solvedSteps={celebration.evolution.beforeCleared}
                      className="h-22 w-22"
                    />
                    <span className="mt-1 text-[11px] font-bold text-slate-300">
                      Rank {celebration.evolution.beforeRank}・{celebration.evolution.beforeRankName}
                    </span>
                  </div>

                  <div className="flex flex-col items-center text-amber-300">
                    <ArrowRight className="h-7 w-7 animate-pulse" />
                  </div>

                  <div className="flex flex-col items-center">
                    <span className="mb-1 text-[10px] font-black tracking-wider text-amber-300">
                      AFTER
                    </span>
                    <div className="relative">
                      <div className="pointer-events-none absolute inset-0 rounded-full bg-amber-400/40 blur-xl ms-aura" />
                      <StepPortraitSvg
                        rank={celebration.evolution.afterRank}
                        solvedSteps={celebration.evolution.afterCleared}
                        className="relative h-26 w-26"
                      />
                    </div>
                    <span className="mt-1 text-xs font-black text-amber-200">
                      Rank {celebration.evolution.afterRank}・{celebration.evolution.afterRankName}
                    </span>
                  </div>
                </div>

                {/* Explicit Change Diff Pills */}
                <div className="mt-3.5 flex flex-wrap justify-center gap-1.5">
                  {celebration.evolution.changes.map((ch) => (
                    <span
                      key={ch}
                      className="rounded-full border border-amber-300/40 bg-amber-300/15 px-3 py-1 text-[11px] font-extrabold text-amber-100"
                    >
                      {ch}
                    </span>
                  ))}
                </div>
              </div>
            ) : (
              <div
                className={`ms-pop-toast inline-flex items-center gap-3 rounded-2xl border-2 px-6 py-3.5 shadow-2xl ${
                  celebration.kind === 'rankup'
                    ? 'border-amber-300 bg-gradient-to-r from-amber-500 via-orange-500 to-fuchsia-600 text-white'
                    : celebration.kind === 'pass'
                      ? 'border-emerald-300 bg-gradient-to-r from-teal-600 via-emerald-500 to-cyan-500 text-white'
                      : 'border-sky-300 bg-gradient-to-r from-slate-900 via-indigo-900 to-sky-900 text-white'
                }`}
              >
                <Sparkles className="h-6 w-6 shrink-0 text-yellow-200" />
                <div>
                  <div className="text-lg font-black tracking-wider">{celebration.headline}</div>
                  <div className="text-xs font-bold opacity-95">{celebration.subline}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Student Growth Avatar & Effort Rank Card (Collapsible with persisted preference) */}
      <StudentAvatarCard
        studentName={user.name}
        progress={progress}
        standings={standings}
      />

      {/* First-Login Guidance Banner: Starts at STEP 1, with optional free step selection */}
      {isFreeSelectMode && progress.freeSelectReviewPending && progress.approvals.length === 0 && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/90 px-4 py-2.5 text-xs font-bold text-teal-900">
          <span>
            STEP 1 からスタートしています。自由選択がONの間は、画面上の「ステップ選択」から好きなレベルへ移動することもできます。
          </span>
        </div>
      )}

      {/* Notice when freely viewing another step from Top Banner (hidden when already showing Assignment Mode banner) */}
      {isFreeSelectMode && isReviewingOtherStep && !activeAssignment && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-teal-200 bg-teal-50/80 px-3.5 py-2 text-xs font-semibold text-teal-900">
          <span>
            自由選択中：STEP {stepIndex + 1}「{activeStep.frontmatter.title}」
          </span>
          <button
            type="button"
            onClick={() => setSelectedViewStepId(null)}
            className="rounded-lg bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-800"
          >
            元の進度（STEP {assignedStepIndex + 1}）へ戻る
          </button>
        </div>
      )}

      {/* Assignment / Test-Scope or Previous-Step Review Banner */}
      {(Boolean(activeAssignment) || (!isFreeSelectMode && isReviewingOtherStep)) && (
        (activeAssignment || isActiveInAnyAssignment) ? (() => {
          const primaryAsgn = activeAssignment ?? activeStepAssignments[0] ?? null;
          const theme = getGroupColorTheme(primaryAsgn?.color);
          const nextStepId =
            (primaryAsgn
              ? findNextStepInAssignment(primaryAsgn, activeStepId)
              : null) ??
            testScopeProgress?.nextUncompletedStepId ??
            null;
          return (
            <div
              className={`mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold ${theme.badgeSoft}`}
            >
              <div className="flex flex-wrap items-center gap-2">
                {primaryAsgn ? (
                  <span
                    className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-black ${theme.badgeSolid}`}
                  >
                    課題モード｜{primaryAsgn.teacherName}・{primaryAsgn.title}
                    <span className="font-mono opacity-90">
                      ({primaryAsgn.completedCount}/{primaryAsgn.totalCount})
                    </span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                    <FlaskConical className="h-3 w-3" />
                    TEST範囲
                  </span>
                )}
                <span>
                  STEP {stepIndex + 1}「{activeStep.frontmatter.title}」
                </span>
                {activeAssignment && (
                  <span className="text-[10.5px] opacity-80">
                    （合格すると次の課題STEPへ進みます）
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {onOpenStepPicker && (
                  <button
                    type="button"
                    onClick={onOpenStepPicker}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                  >
                    宿題一覧
                  </button>
                )}
                {nextStepId && nextStepId !== activeStepId && (
                  <button
                    type="button"
                    onClick={() => setSelectedViewStepId(nextStepId)}
                    className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:opacity-90 ${theme.badgeSolid}`}
                  >
                    次の未クリア課題へ
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    onChangeActiveAssignmentId?.(null);
                    setSelectedViewStepId(null);
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-800 hover:bg-slate-50"
                >
                  通常自習（STEP {assignedStepIndex + 1}）へ戻る
                </button>
              </div>
            </div>
          );
        })() : (
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-200 bg-sky-50 px-4 py-3 text-xs font-semibold text-sky-900">
            <span>
              復習モード中：STEP {stepIndex + 1}「{activeStep.frontmatter.title}」（元の進度 STEP{' '}
              {assignedStepIndex + 1} はそのまま保持されています）
            </span>
            <button
              type="button"
              onClick={() => setSelectedViewStepId(null)}
              className="rounded-lg bg-sky-700 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-sky-800"
            >
              現在のステップ（STEP {assignedStepIndex + 1}）に戻る
            </button>
          </div>
        )
      )}

      {/* Transition Notification Banner (Prevents missing worksheet switches!) */}
      {transitionBanner && (
        <div
          className={`mb-5 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-semibold shadow-xs ${
            transitionBanner.kind === 'pass'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{transitionBanner.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setTransitionBanner(null)}
            className="shrink-0 text-[11px] underline opacity-75 hover:opacity-100"
          >
            閉じる
          </button>
        </div>
      )}

      {/* Workbook Sheet Container (full clean width; answer check floats at bottom as a round FAB) */}
      <article className="min-w-0 rounded-2xl border border-slate-300/90 bg-white shadow-[0_2px_12px_rgba(15,23,42,0.05)]">
        {/* Minimal Clean Workbook Header: STEP + Title (+ tiny optional tags) */}
        <header className="rounded-t-2xl border-b border-teal-100 bg-gradient-to-r from-teal-50/90 via-emerald-50/40 to-white px-5 py-3.5 sm:px-7">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex min-w-0 flex-wrap items-center gap-2">
              <span className="shrink-0 rounded-md bg-teal-700 px-2.5 py-1 font-mono text-xs font-black text-white">
                STEP {stepIndex + 1}
              </span>
              <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                {activeStep.frontmatter.title}
              </h1>
              {activeStepAssignments.length > 0 ? (
                activeStepAssignments.map((asgn) => {
                  const t = getGroupColorTheme(asgn.color);
                  return (
                    <span
                      key={asgn.id}
                      className={`inline-flex shrink-0 items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-black ${t.badgeSolid}`}
                      title={`${asgn.teacherName}（${asgn.groupName}）：${asgn.title}`}
                    >
                      {asgn.teacherName}
                      {asgn.kind === 'test'
                        ? '・TEST'
                        : asgn.subjectLabel
                          ? `・${asgn.subjectLabel}`
                          : '・宿題'}
                    </span>
                  );
                })
              ) : (
                isActiveInTestScope && (
                  <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                    <FlaskConical className="h-2.5 w-2.5" />
                    TEST
                  </span>
                )
              )}
              {completedSet.has(activeStepId) && (
                <span className="inline-flex shrink-0 items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[10px] font-black text-white">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  済
                </span>
              )}
              {selfStudyBlockInfo.blocked && (
                <span
                  className="inline-flex shrink-0 items-center gap-0.5 rounded bg-rose-600 px-1.5 py-0.5 text-[10px] font-black text-white"
                  title={selfStudyBlockInfo.reasons.join(' / ')}
                >
                  <Lock className="h-2.5 w-2.5" />
                  自習禁止（先生確認）
                </span>
              )}
              {activeVariantNum > 0 && (
                <span className="shrink-0 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                  やり直し #{activeVariantNum}
                </span>
              )}
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setMockExamOpen(true)}
                className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1 text-[11px] font-bold text-indigo-800 transition hover:bg-indigo-600 hover:text-white"
                title="TEST範囲やPRIMEから単元を混ぜてランダム模試を出題します"
              >
                <Shuffle className="h-3 w-3" />
                <span>ランダム模試</span>
              </button>
              {!isFreeSelectMode && reviewableSteps.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReviewPickerOpen((prev) => !prev)}
                  className="shrink-0 rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-50"
                >
                  {reviewPickerOpen ? '復習リストを閉じる' : '前のステップを復習する'}
                </button>
              )}
            </div>
          </div>

          {/* Collapsible Past-Step Review Picker */}
          {!isFreeSelectMode && reviewPickerOpen && reviewableSteps.length > 0 && (
            <div className="mt-3 rounded-xl border border-teal-200/80 bg-white p-3.5 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-slate-700">
                  これまでに進んだステップ（STEP 1〜STEP {highestReachedIndex}）から選んで復習できます
                </span>
                {isReviewingOtherStep && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedViewStepId(null);
                      setReviewPickerOpen(false);
                    }}
                    className="text-[11px] font-bold text-teal-700 hover:underline"
                  >
                    現在のステップ（STEP {assignedStepIndex + 1}）へ戻る
                  </button>
                )}
              </div>
              <div className="mt-2.5 grid gap-2 sm:grid-cols-[175px_1fr]">
                <select
                  value={reviewStage}
                  onChange={(e) => setReviewStage(e.target.value as StageGroup)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-semibold text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                >
                  {reviewableStages.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <select
                  value={
                    reviewableSteps.some((s) => s.id === activeStepId && s.stage === reviewStage)
                      ? activeStepId
                      : ''
                  }
                  onChange={(e) => {
                    if (!e.target.value) return;
                    setSelectedViewStepId(e.target.value);
                    setReviewPickerOpen(false);
                  }}
                  className="min-w-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                >
                  <option value="">復習するステップを選択してください...</option>
                  {reviewableSteps
                    .filter((s) => s.stage === reviewStage)
                    .map((s) => {
                      const sIdx = ALL_MICRO_STEPS.findIndex((all) => all.id === s.id);
                      const prefixParts: string[] = [];
                      if (testScopeIdSet.has(s.id)) prefixParts.push('[TEST]');
                      if (completedSet.has(s.id)) prefixParts.push('✓クリア済');
                      const prefix = prefixParts.length > 0 ? `${prefixParts.join(' ')} ` : '';
                      return (
                        <option key={s.id} value={s.id}>
                          {prefix}STEP {sIdx + 1} [{s.category}] {s.title}
                        </option>
                      );
                    })}
                </select>
              </div>
            </div>
          )}
        </header>

        <div className="px-4 py-4 sm:px-6 sm:py-5">
          {/* Calm Top Strip: Explanation Toggle + Compact/Standard Switch */}
          <div className="mb-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowExplanation((prev) => !prev)}
                  className="inline-flex items-center gap-2 rounded-xl border border-teal-200 bg-teal-50/60 px-3.5 py-1.5 text-xs font-bold text-teal-900 transition hover:bg-teal-100/70"
                >
                  <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                  <span>
                    {showExplanation ? '解説・例題を閉じる' : '解き方の解説・例題を見る'}
                  </span>
                  {showExplanation ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setShowFirstMoveHint((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    showFirstMoveHint
                      ? 'border-amber-400 bg-amber-100 text-amber-950'
                      : 'border-amber-200 bg-amber-50/70 text-amber-900 hover:bg-amber-100'
                  }`}
                  title="答えを見ずに、最初の考え方（最初の一手）だけを1行表示します"
                >
                  <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                  <span>{showFirstMoveHint ? '最初の一手を隠す' : '最初の一手'}</span>
                </button>
              </div>

              {/* Practice Mode Switcher + Density Switcher */}
              <div className="flex flex-wrap items-center gap-2">
                <div
                  role="tablist"
                  aria-label="出題・答え合わせモード"
                  className="inline-flex items-center gap-0.5 rounded-xl border border-teal-200/90 bg-teal-50/50 p-0.5 text-[11px] font-bold"
                >
                  {(
                    [
                      {
                        id: 'list',
                        label: '一覧',
                        icon: LayoutGrid,
                        title: '全問を一覧表示してまとめて解く標準モード',
                      },
                      {
                        id: 'flip-grid',
                        label: 'めくり一覧',
                        icon: RotateCw,
                        title: '一覧のまま問題カードをクリックすると裏返って答えが出るモード',
                      },
                      {
                        id: 'flashcard',
                        label: 'フラッシュカード',
                        icon: Layers,
                        title: '1問ずつ表示して解き、カードをめくって〇×で丸付けするモード',
                      },
                    ] as const
                  ).map((mode) => {
                    const Icon = mode.icon;
                    const active = practiceMode === mode.id;
                    return (
                      <button
                        key={mode.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setPracticeMode(mode.id)}
                        title={mode.title}
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 transition ${
                          active
                            ? 'bg-teal-700 text-white shadow-2xs'
                            : 'text-teal-900/75 hover:bg-white/80 hover:text-teal-950'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        <span>{mode.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Compact / Standard / Vertical Display Mode Switcher (for Grid Modes) */}
                {practiceMode !== 'flashcard' && (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
                    {(
                      [
                        { id: 'auto', label: '自動' },
                        { id: 'compact', label: 'コンパクト' },
                        { id: 'standard', label: '標準' },
                        { id: 'vertical', label: '縦1列' },
                      ] as const
                    ).map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setDensityMode(m.id)}
                        className={`rounded-lg px-2 py-1 transition ${
                          densityMode === m.id
                            ? 'bg-white text-teal-900 shadow-2xs ring-1 ring-slate-200'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                        title={
                          m.id === 'auto'
                            ? '短い計算問題は自動で3〜4列コンパクト表示、長文問題は2列標準表示にします'
                            : m.id === 'compact'
                              ? '余白を抑えて1画面に多く表示します'
                              : m.id === 'standard'
                                ? 'ゆったり2列で表示します'
                                : '問題を1列で縦に並べて表示します'
                        }
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                )}

                {/* Vertical Hissan / Horizontal Equation Switcher (for Hissan steps) */}
                {isHissanStep && (
                  <div className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-teal-50/70 p-0.5 text-[11px] font-bold">
                    {(
                      [
                        {
                          id: 'vertical',
                          label: '筆算(縦)',
                          title: '位をたてにそろえた筆算形式で表示します',
                        },
                        {
                          id: 'horizontal',
                          label: '横式',
                          title: '横書きの計算式で表示します',
                        },
                      ] as const
                    ).map((mode) => (
                      <button
                        key={mode.id}
                        type="button"
                        onClick={() => setHissanLayout(mode.id)}
                        className={`rounded-lg px-2 py-1 transition ${
                          hissanLayout === mode.id
                            ? 'bg-white text-teal-900 shadow-2xs ring-1 ring-teal-200'
                            : 'text-teal-800/70 hover:text-teal-950'
                        }`}
                        title={mode.title}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {showFirstMoveHint && (
              <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs leading-relaxed text-amber-950">
                <Lightbulb className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                <div className="min-w-0 flex-1">
                  <span className="mr-1.5 font-black text-amber-800">最初の一手：</span>
                  <span className="math-inline inline-block align-middle font-medium">
                    <MarkdownMath content={stepFirstMoveHint} />
                  </span>
                </div>
              </div>
            )}

            {showExplanation && (
              <div className="mt-3 space-y-4 rounded-xl border border-teal-100 bg-teal-50/40 px-5 py-4 text-sm leading-relaxed text-slate-800">
                {/* 1. Point Summary */}
                <div>
                  <div className="mb-1 text-[11px] font-bold tracking-wide text-teal-800">
                    解き方のポイント
                  </div>
                  <MarkdownMath content={worksheet.explanation} />
                </div>

                {/* 1.5. Auto-matched Geometry / Trig / Graph Figure */}
                <GeometryFigureSvg
                  stepId={activeStep.frontmatter.id}
                  stage={activeStep.frontmatter.stage}
                  category={activeStep.frontmatter.category}
                  title={activeStep.frontmatter.title}
                  explanation={worksheet.explanation}
                />

                {/* 2. Detailed Worked Example with Step-by-Step Intermediate Calculations */}
                <div className="rounded-xl border border-teal-200/80 bg-white p-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
                  <div className="flex flex-wrap items-center gap-2 border-b border-slate-100 pb-2.5">
                    <span className="rounded bg-teal-700 px-2 py-0.5 text-[11px] font-bold text-white">
                      例題
                    </span>
                    <div className="math-inline font-semibold text-slate-900">
                      <ProblemMathView
                        content={worksheet.workedExample.problem}
                        verticalHissan={showVerticalHissan}
                        size="md"
                      />
                    </div>
                  </div>

                  <ol className="mt-3 space-y-2">
                    {worksheet.workedExample.steps.map((stepText, sIdx) => (
                      <li
                        key={`ex-step-${sIdx}`}
                        className="flex items-baseline gap-2.5 text-xs leading-relaxed text-slate-700 sm:text-sm"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal-100 text-[11px] font-bold text-teal-900">
                          {sIdx + 1}
                        </span>
                        <div className="math-inline min-w-0 flex-1">
                          <MarkdownMath content={stepText} />
                        </div>
                      </li>
                    ))}
                  </ol>

                  <div className="mt-3 flex items-baseline gap-2 border-t border-slate-100 pt-2.5 text-sm font-bold text-teal-900">
                    <span className="shrink-0 text-xs text-teal-700">答え：</span>
                    <div className="math-inline">
                      <MarkdownMath content={worksheet.workedExample.answer} />
                    </div>
                  </div>
                </div>

                {remediationSteps.length > 0 && (
                  <div className="border-t border-teal-200/60 pt-2.5 text-xs text-teal-900/80">
                    <span className="font-bold">つまずいたときの関連基礎：</span>
                    {remediationSteps
                      .map((r) => `${r.stage}「${r.title}」`)
                      .join(' ／ ')}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Problems + Side-by-Side Answers Workspace (Zero Up-Down Scrolling!) */}
          <section aria-label="練習問題">
            <div className="mb-2 flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                手元のノートに鉛筆で解きましょう
                {practiceMode !== 'flashcard' && useVerticalList && (
                  <span className="ml-2 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                    縦1列表示中
                  </span>
                )}
                {practiceMode !== 'flashcard' && useCompactGrid && (
                  <span className="ml-2 rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                    1画面コンパクト表示中
                  </span>
                )}
                {showVerticalHissan && (
                  <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800">
                    筆算（縦書き）
                  </span>
                )}
              </p>
            </div>

            {isVariantBusy ? (
              <div className="my-4 flex flex-col items-center justify-center rounded-2xl border border-teal-200/80 bg-gradient-to-br from-teal-50/70 via-white to-amber-50/60 px-6 py-10 text-center shadow-xs">
                <Loader2 className="h-7 w-7 animate-spin text-teal-700" />
                {variantLoadPhase === 'generating_first' ? (
                  <div className="mt-3.5 max-w-md space-y-1.5">
                    <div className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-0.5 text-[11px] font-black text-amber-900">
                      <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                      FIRST ARRIVAL!!
                    </div>
                    <p className="text-sm font-black text-slate-900">
                      あなたが一番最初にこのステップに到達しました！
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600">
                      そのため現在、AIがこのステップ専用の補充問題（
                      {isPrimeStep ? `AI類題 ${primeAiCount}問` : `全 ${questionCount}問`}
                      ）を新しく生成しています。初回のみ{' '}
                      <strong className="text-teal-800">30秒ほど</strong>
                      読み込みに時間がかかりますので、このまま少しお待ちください。
                    </p>
                  </div>
                ) : variantLoadPhase === 'generating_retry' ? (
                  <div className="mt-3.5 max-w-md space-y-1.5">
                    <div className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-3 py-0.5 text-[11px] font-black text-teal-900">
                      <Sparkles className="h-3.5 w-3.5 text-teal-700" />
                      AI 類題生成中
                    </div>
                    <p className="text-sm font-black text-slate-900">
                      再挑戦用の新しい類題をAIが作成しています...
                    </p>
                    <p className="text-xs leading-relaxed text-slate-600">
                      {isPrimeStep
                        ? `PRIME原題（${primeOrigCount}問）はそのまま残し、補充の新しいAI類題（${primeAiCount}問）を生成しているため、`
                        : `前回と重複しない新しい類題セット（全 ${questionCount}問）をAIが生成しているため、`}
                      読み込みが長くなることがあります（
                      <strong className="text-teal-800">30秒ほど</strong>
                      ）。画面を閉じずにこのままお待ちください。
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-xs font-semibold text-slate-500">
                    問題を読み込んでいます...
                  </p>
                )}
              </div>
            ) : practiceMode === 'flashcard' ? (
              <FlashcardPracticeView
                problems={worksheet.problems}
                stepKey={`${activeStepId}-${activeVariantNum}`}
                stepLabel={`STEP ${stepIndex + 1}：${activeStep.frontmatter.title}`}
                verticalHissan={showVerticalHissan}
                marks={problemMarks}
                passThreshold={passThreshold}
                selfStudyEnabled={effectiveSelfStudyEnabled}
                splitProblemTag={splitProblemTag}
                getFirstMoveHintForPrompt={getFirstMoveHintForPrompt}
                onMarkProblem={handleMarkProblem}
                onClearMarks={handleClearMarks}
                onRequestSubmitGrade={() => setConfirmOpen(true)}
              />
            ) : practiceMode === 'flip-grid' ? (
              <FlipGridPracticeView
                problems={worksheet.problems}
                stepKey={`${activeStepId}-${activeVariantNum}`}
                useCompactGrid={useCompactGrid}
                verticalList={useVerticalList}
                verticalHissan={showVerticalHissan}
                marks={problemMarks}
                passThreshold={passThreshold}
                selfStudyEnabled={effectiveSelfStudyEnabled}
                splitProblemTag={splitProblemTag}
                getFirstMoveHintForPrompt={getFirstMoveHintForPrompt}
                onMarkProblem={handleMarkProblem}
                onClearMarks={handleClearMarks}
                onRequestSubmitGrade={() => setConfirmOpen(true)}
              />
            ) : (
              <div
                className={
                  useVerticalList
                    ? 'grid grid-cols-1 gap-2.5'
                    : useCompactGrid
                      ? 'grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4'
                      : 'grid grid-cols-1 gap-3 sm:grid-cols-2'
                }
              >
                {worksheet.problems.map((prob, idx) => {
                  const parsed = splitProblemTag(prob.prompt);
                  return (
                    <div
                      key={`${activeStepId}-${activeVariantNum}-${idx}`}
                      className={`flex items-start rounded-xl border-[1.5px] border-slate-400/90 bg-white shadow-[0_1px_3px_rgba(15,23,42,0.07)] transition hover:border-teal-700 ${
                        useCompactGrid ? 'gap-2 px-3 py-2.5' : 'gap-3 px-4 py-3'
                      }`}
                    >
                      <span
                        className={`mt-0.5 flex shrink-0 items-center justify-center rounded-full bg-teal-700 font-bold text-white shadow-2xs ${
                          useCompactGrid ? 'h-5 w-5 text-[11px]' : 'h-6 w-6 text-xs'
                        }`}
                      >
                        {idx + 1}
                      </span>
                      <div className="min-w-0 flex-1 overflow-x-auto">
                        {parsed.tag && (
                          <div className="mb-1">
                            <span
                              className={`inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                                parsed.kind === 'prime'
                                  ? 'border border-teal-200 bg-teal-50 text-teal-900'
                                  : parsed.kind === 'succeed'
                                    ? 'border border-indigo-200 bg-indigo-50 text-indigo-900'
                                    : 'border border-amber-200 bg-amber-50 text-amber-900'
                              }`}
                            >
                              {parsed.tag}
                            </span>
                          </div>
                        )}
                        <div
                          className={`math-inline font-medium text-slate-950 ${
                            useCompactGrid ? 'text-sm' : 'text-[15px]'
                          }`}
                        >
                          <ProblemMathView
                            content={parsed.body}
                            verticalHissan={showVerticalHissan}
                            size={useCompactGrid ? 'sm' : 'md'}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Default Bottom Answers Grid (今までの下表示がデフォルト) */}
          {!isVariantBusy && showAnswers && answerLayout === 'bottom' && (
            <section className="mt-6 border-t border-slate-200 pt-5">
              <div className="rounded-xl border border-slate-300 bg-slate-50/80 p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-slate-700">
                    解答（自己採点用・全{questionCount}問）
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setAnswerLayout('side');
                        setGradingPanelOpen(true);
                      }}
                      className="rounded-lg border border-teal-200 bg-white px-2.5 py-1 text-[11px] font-bold text-teal-800 transition hover:bg-teal-50"
                    >
                      横に表示する
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAnswers(false)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
                    >
                      解答を隠す
                    </button>
                  </div>
                </div>
                <div
                  className={
                    useVerticalList
                      ? 'grid grid-cols-1 gap-2'
                      : useCompactGrid
                        ? 'grid grid-cols-2 gap-1.5 sm:grid-cols-3 md:grid-cols-4'
                        : 'grid grid-cols-1 gap-2 sm:grid-cols-2'
                  }
                >
                  {worksheet.problems.map((prob, idx) => {
                    const parsed = splitProblemTag(prob.prompt);
                    const isWrong = problemMarks[idx] === 'wrong';
                    return (
                      <div
                        key={`ans-${idx}`}
                        className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-sm transition ${
                          isWrong
                            ? 'border-rose-300 bg-rose-50/70 text-rose-950'
                            : 'border-slate-200 bg-white text-slate-800'
                        }`}
                      >
                        <span
                          className={`mt-0.5 shrink-0 font-mono text-xs font-bold ${
                            isWrong ? 'text-rose-700' : 'text-teal-700'
                          }`}
                        >
                          ({idx + 1})
                        </span>
                        <div className="min-w-0 flex-1 overflow-x-auto">
                          {parsed.tag && (
                            <div className="mb-0.5 text-[10px] font-bold text-slate-500">
                              {parsed.tag}
                            </div>
                          )}
                          <div className="math-inline">
                            <MarkdownMath content={prob.answer} />
                          </div>
                        </div>
                        {effectiveSelfStudyEnabled && (
                          <button
                            type="button"
                            onClick={() => toggleWrongProblem(idx)}
                            className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-[11px] font-black transition ${
                              isWrong
                                ? 'border-rose-600 bg-rose-600 text-white shadow-2xs'
                                : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                            }`}
                            title={
                              isWrong
                                ? `問${idx + 1}の×を解除`
                                : `問${idx + 1}を間違えた問題としてマーク`
                            }
                            aria-label={`問${idx + 1}を間違えた問題として切り替え`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Direct Submit Bar inside Answer Display Screen */}
                {effectiveSelfStudyEnabled && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-white px-4 py-3 shadow-2xs">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-slate-600">自己採点結果</span>
                        <span className="font-mono text-sm font-black text-slate-900">
                          {correctCount} / {questionCount} 問正解
                        </span>
                        <span
                          className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-black ${
                            willPass
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {currentAccuracy}%
                        </span>
                      </div>
                      <p className="mt-0.5 text-[11px] font-medium text-slate-500">
                        {wrongProblemNumbers.length > 0
                          ? `間違えた問題：${wrongProblemNumbers.map((n) => `問${n}`).join('・')}`
                          : '間違えた問題の「×」を押してから送信してください（間違いなしなら満点）'}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isSubmittingGrade}
                      onClick={() => setConfirmOpen(true)}
                      className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
                    >
                      <Check className="h-4 w-4" />
                      <span>採点結果を送信する</span>
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {!isVariantBusy && !effectiveSelfStudyEnabled && (
            <section className="mt-5 border-t border-slate-100 pt-4">
              {selfStudyBlockInfo.blocked ? (
                <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50/80 px-3.5 py-2.5 text-xs text-rose-900">
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <div>
                    <p className="font-bold">
                      このステップは自習モード禁止区間（先生確認必須）に設定されています。
                    </p>
                    <p className="mt-0.5 text-[11px] font-medium text-rose-700">
                      対象：{selfStudyBlockInfo.reasons.join('・')} ／ 解き終わったらノートを先生に見せて合格処理を受けてください。
                    </p>
                  </div>
                </div>
              ) : (
                <p className="text-xs font-medium text-slate-500">
                  解き終わったら、答え合わせをしたノートを先生に見せてください。
                </p>
              )}
            </section>
          )}
        </div>
      </article>

      {/* Subtle Footer Feedback Strip */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-500">
        <div className="flex items-center gap-2">
          <span>わかりやすさ</span>
          <div className="flex items-center gap-1">
            {([1, 2, 3, 4, 5] as const).map((score) => (
              <button
                key={score}
                type="button"
                onClick={() => {
                  onRateClarity(activeStepId, score);
                  showToast('評価を記録しました');
                }}
                className={`h-7 w-7 rounded-md text-xs font-semibold transition ${
                  currentRating === score
                    ? 'bg-teal-700 text-white'
                    : 'border border-slate-200 bg-white text-slate-600 hover:border-teal-400'
                }`}
              >
                {score}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowNoteForm((v) => !v)}
          className="inline-flex items-center gap-1.5 font-medium text-slate-500 transition hover:text-slate-900"
        >
          <PenLine className="h-3.5 w-3.5" />
          <span>メモを残す</span>
        </button>
      </div>

      {showNoteForm && (
        <form
          onSubmit={handleNoteSubmit}
          className="mt-3 flex gap-2 rounded-xl border border-slate-200 bg-white p-3"
        >
          <input
            type="text"
            value={noteInput}
            onChange={(e) => setNoteInput(e.target.value)}
            placeholder="つまずいた箇所を一言で記録..."
            className="flex-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!noteInput.trim()}
            className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40"
          >
            保存
          </button>
        </form>
      )}

      {/* Teacher Grading Result Full-Screen Overlay (Portaled to document.body at z-[90], stays strictly until student clicks to confirm) */}
      {teacherGradeNotice && typeof document !== 'undefined' && createPortal((() => {
        const gradedStepId = resolveStepId(teacherGradeNotice.stepId);
        const gradedSum = getStepSummary(gradedStepId);
        const isPassed = teacherGradeNotice.passed;
        const alreadySwitchedToNext = isPassed && gradedStepId !== activeStepId;
        const retryVariantNum = progress.activeVariantByStep?.[gradedStepId] ?? 1;
        const nextAssignmentStepId = (() => {
          if (!isPassed || alreadySwitchedToNext) return null;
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
          return null;
        })();
        const nextAssignmentSum = nextAssignmentStepId
          ? getStepSummary(nextAssignmentStepId)
          : null;
        const gradedRemediations = !isPassed ? getRemediationSteps(gradedStepId) : [];

        return (
          <div
            className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/75 px-4 backdrop-blur-sm"
            role="alertdialog"
            aria-modal="true"
            aria-label={isPassed ? '先生から合格のお知らせ' : '先生から再挑戦のお知らせ'}
          >
            <div className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl">
              {/* Top Celebratory / Retry Banner */}
              <div
                className={`px-6 py-6 text-center text-white ${
                  isPassed
                    ? 'bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-700'
                    : 'bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600'
                }`}
              >
                <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-white/20 shadow-inner ring-2 ring-white/40">
                  {isPassed ? (
                    <Trophy className="h-9 w-9 text-amber-200" />
                  ) : (
                    <RotateCw className="h-9 w-9 text-white" />
                  )}
                </div>
                <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-black/20 px-3 py-1 text-[11px] font-black tracking-wide">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{teacherGradeNotice.approvedBy || '先生'} から採点結果が届きました</span>
                </div>
                <h2 className="mt-2.5 text-2xl font-black tracking-tight sm:text-3xl">
                  {isPassed ? '合格おめでとう！' : '不合格・もう一回チャレンジ！'}
                </h2>
              </div>

              {/* Result Details */}
              <div className="space-y-4 p-6">
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
                  <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs font-bold text-slate-600">
                    <span className="rounded-md bg-slate-900 px-2 py-0.5 font-mono text-[11px] font-black text-white">
                      STEP {gradedSum.index + 1}
                    </span>
                    <span className="text-slate-900">{gradedSum.title}</span>
                  </div>

                  <div className="mt-2 flex items-baseline justify-center gap-2">
                    {teacherGradeNotice.correctCount !== undefined &&
                    teacherGradeNotice.totalCount !== undefined ? (
                      <span className="font-mono text-2xl font-black text-slate-900">
                        {teacherGradeNotice.correctCount} / {teacherGradeNotice.totalCount} 問正解
                      </span>
                    ) : null}
                    <span
                      className={`rounded-lg px-2.5 py-0.5 font-mono text-lg font-black ${
                        isPassed
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                      }`}
                    >
                      {teacherGradeNotice.accuracyPercent}%
                    </span>
                  </div>

                  {teacherGradeNotice.wrongProblemNumbers &&
                    teacherGradeNotice.wrongProblemNumbers.length > 0 && (
                      <div className="mt-2.5 inline-flex flex-wrap items-center justify-center gap-1 rounded-xl bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-800 ring-1 ring-rose-200">
                        <span>間違えた問題：</span>
                        <span>
                          {teacherGradeNotice.wrongProblemNumbers
                            .map((n) => `問${n}`)
                            .join('・')}
                        </span>
                      </div>
                    )}

                  {teacherGradeNotice.comment && (
                    <div className="mt-2.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-slate-700 ring-1 ring-slate-200">
                      先生からのコメント：「{teacherGradeNotice.comment}」
                    </div>
                  )}
                </div>

                {/* Clear Screen-State Notice so students never accidentally skip ahead */}
                {isPassed ? (
                  alreadySwitchedToNext ? (
                    <div className="rounded-2xl border-2 border-teal-300 bg-teal-50/90 p-4 text-left">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-teal-900">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-teal-700" />
                        <span>
                          {activeAssignment
                            ? `自動で次のグループ課題（${activeAssignment.title}）に切り替わりました！`
                            : '自動で次のステップに切り替わりました！'}
                        </span>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-black">
                        <span className="rounded-md bg-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-700 line-through">
                          STEP {gradedSum.index + 1}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 text-teal-700" />
                        {activeAssignment && (
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-black ${
                              getGroupColorTheme(activeAssignment.color).badgeSolid
                            }`}
                          >
                            {activeAssignment.groupName}
                          </span>
                        )}
                        <span className="rounded-md bg-teal-700 px-2 py-0.5 font-mono text-[11px] text-white">
                          STEP {stepIndex + 1}
                        </span>
                        <span className="font-bold text-slate-900">{activeStep.frontmatter.title}</span>
                      </div>
                      <p className="mt-1.5 text-[11px] font-medium text-teal-800">
                        自分でステップを進め直す必要はありません。下のボタンを押して、目の前の問題に取り組んでください。
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/80 p-4 text-left">
                      <div className="flex items-center gap-1.5 text-xs font-black text-emerald-900">
                        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" />
                        <span>STEP {gradedSum.index + 1} が「クリア済」になりました！</span>
                      </div>
                      <p className="mt-1 text-[11px] font-medium text-emerald-800">
                        {nextAssignmentSum
                          ? `下のボタンから次の課題（STEP ${nextAssignmentSum.index + 1}）へすぐ進めます。`
                          : '上の「宿題・ステップ」から次のステップへ進んでください。'}
                      </p>
                    </div>
                  )
                ) : (
                  <div className="rounded-2xl border-2 border-amber-300 bg-amber-50/90 p-4 text-left">
                    <div className="flex items-center gap-1.5 text-xs font-black text-amber-950">
                      <RotateCw className="h-4 w-4 shrink-0 text-amber-700" />
                      <span>
                        画面は自動で「やり直し #{retryVariantNum}」の新しい類題に切り替わりました！
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs font-black">
                      <span className="rounded-md bg-slate-200 px-2 py-0.5 font-mono text-[11px] text-slate-700">
                        STEP {gradedSum.index + 1}
                      </span>
                      <ArrowRight className="h-3.5 w-3.5 text-amber-700" />
                      <span className="rounded-md bg-amber-600 px-2 py-0.5 font-mono text-[11px] text-white">
                        STEP {gradedSum.index + 1}（やり直し #{retryVariantNum}）
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] font-medium text-amber-900">
                      間違えた問題に気をつけて、もう一度ノートに解き直しましょう。
                    </p>
                  </div>
                )}

                {/* Action Buttons (Explicit click required to dismiss) */}
                <div className="space-y-2 pt-1">
                  {nextAssignmentSum && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedViewStepId(nextAssignmentSum.id);
                        dismissTeacherGradeNotice(teacherGradeNotice.id);
                      }}
                      className="flex w-full items-center justify-center gap-2 rounded-2xl bg-teal-700 px-5 py-3.5 text-sm font-black text-white shadow-md transition hover:bg-teal-800"
                    >
                      <span>
                        次の課題 STEP {nextAssignmentSum.index + 1} へ進む
                      </span>
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => dismissTeacherGradeNotice(teacherGradeNotice.id)}
                    className={`flex w-full items-center justify-center gap-2 rounded-2xl px-5 py-3.5 text-sm font-black shadow-md transition ${
                      nextAssignmentSum
                        ? 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 shadow-none'
                        : isPassed
                          ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                          : 'bg-amber-600 text-white hover:bg-amber-700'
                    }`}
                  >
                    <Check className="h-4 w-4" />
                    <span>
                      {isPassed
                        ? alreadySwitchedToNext
                          ? `OK・STEP ${stepIndex + 1} を始める`
                          : 'OK・確認しました'
                        : `OK・やり直し #${retryVariantNum} に取り組む`}
                    </span>
                  </button>

                  {!isPassed && gradedRemediations.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        const rem = gradedRemediations[0];
                        dismissTeacherGradeNotice(teacherGradeNotice.id);
                        setSelectedViewStepId(null);
                        onStartRemediation(
                          rem.id,
                          gradedStepId,
                          teacherGradeNotice.accuracyPercent,
                          '先生の採点で不合格だったため前提単元へ戻る'
                        );
                      }}
                      className="flex w-full items-center justify-center gap-1.5 rounded-2xl border border-amber-300 bg-amber-50/70 px-4 py-2.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
                    >
                      <CornerUpLeft className="h-3.5 w-3.5" />
                      <span>
                        前の関連ステップ（{gradedRemediations[0].stage}・STEP{' '}
                        {gradedRemediations[0].index + 1}）に戻って復習する
                      </span>
                    </button>
                  )}

                  <p className="pt-1 text-center text-[10.5px] font-semibold text-slate-400">
                    ※ 上の確認ボタンをクリックするまで、この画面は表示され続けます
                  </p>
                </div>
              </div>
            </div>
          </div>
        );
      })(), document.body)}

      {/* Confirmation Modal Before Submitting Grade (Wrong Problem Number Picker + Double-Click Guard) */}
      {confirmOpen && !isVariantBusy && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 px-4 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="採点結果の送信確認"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
            <h2 className="text-base font-bold text-slate-900">
              間違えた問題番号を確認して送信
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              ステップ {stepIndex + 1}：{activeStep.frontmatter.title}（全{questionCount}問）
            </p>

            {/* Wrong Problem Number Picker Grid */}
            <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  間違えた問題番号をタップ（複数選択可）
                </span>
                <button
                  type="button"
                  onClick={handleClearMarks}
                  className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    wrongProblemNumbers.length === 0
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-emerald-400 hover:text-emerald-700'
                  }`}
                >
                  全問正解（間違いなし）
                </button>
              </div>
              <div className="grid grid-cols-5 gap-1.5 sm:grid-cols-10">
                {Array.from({ length: questionCount }, (_, idx) => {
                  const isWrong = problemMarks[idx] === 'wrong';
                  return (
                    <button
                      key={`confirm-num-${idx}`}
                      type="button"
                      onClick={() => toggleWrongProblem(idx)}
                      className={`flex h-9 items-center justify-center rounded-lg border font-mono text-xs font-black transition ${
                        isWrong
                          ? 'border-rose-600 bg-rose-600 text-white shadow-2xs'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                      }`}
                    >
                      {idx + 1}
                    </button>
                  );
                })}
              </div>
              <div className="mt-2.5 text-[11px] font-semibold text-slate-500">
                {wrongProblemNumbers.length > 0 ? (
                  <span className="text-rose-700">
                    間違えた問題：{wrongProblemNumbers.map((n) => `問${n}`).join('・')}（{wrongProblemNumbers.length}問ミス）
                  </span>
                ) : (
                  <span className="text-emerald-700">間違えた問題：なし（満点）</span>
                )}
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-center">
              <div className="text-xs text-slate-500">あなたの採点結果</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {correctCount} / {questionCount} 問正解
                <span className="ml-2 text-lg text-teal-700">（{currentAccuracy}%）</span>
              </div>
              <p
                className={`mt-1.5 text-xs font-semibold ${
                  willPass ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {willPass
                  ? activeAssignment
                    ? nextStepInActiveAssignment
                      ? `合格です！送信すると次のグループ課題（STEP ${
                          getStepSummary(nextStepInActiveAssignment).index + 1
                        }）へ進みます。`
                      : `合格です！送信すると「${activeAssignment.title}」の全課題クリアになります！`
                    : `合格です！送信すると次のステップ（ステップ ${stepIndex + 2}）へ進みます。`
                  : `${passThreshold}%未満のため、送信すると同じステップの類題（全${questionCount}問）に切り替わります。`}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSubmittingGrade}
                onClick={() => setConfirmOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-50 disabled:opacity-50"
              >
                戻って確認する
              </button>
              <button
                type="button"
                disabled={isSubmittingGrade}
                onClick={handleConfirmGrade}
                className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
              >
                {isSubmittingGrade ? '送信中...' : 'この結果で送信する'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fail Choice & Remediation Modal (shown on every <90% attempt) */}
      {diagnosisOpen && (
        <Suspense fallback={null}>
          <RemediationDiagnosisModal
            currentStepNumber={stepIndex + 1}
            currentStepTitle={activeStep.frontmatter.title}
            currentStepStage={activeStep.frontmatter.stage}
            lastAccuracy={lastFailedAccuracy}
            passThreshold={passThreshold}
            failCount={Math.max(1, consecutiveFailsOnStep)}
            candidates={remediationSteps}
            onAcceptRemediation={(remediationStepId, reasonText) => {
              setDiagnosisOpen(false);
              setSelectedViewStepId(null);
              onStartRemediation(
                remediationStepId,
                activeStepId,
                lastFailedAccuracy || 70,
                reasonText
              );
              setTransitionBanner({
                kind: 'retry',
                message:
                  '選んだ関連基礎ステップへ移動しました。90%以上で合格すると自動で元のステップへ戻ります。',
              });
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onStayOnCurrent={(reasonText) => {
              if (reasonText) {
                onAddConfusionNote(activeStepId, `[つまずき診断] ${reasonText}`);
              }
              setDiagnosisOpen(false);
            }}
          />
        </Suspense>
      )}

      {toast && (
        <div className="fixed bottom-6 left-6 z-40 rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      )}

      {/* Floating Bottom Circular 「答え合わせ」 Button & Pop-up Grading Panel (AI質問ボタン風 〇ボタン) */}
      <div
        className={`fixed bottom-5 z-40 flex flex-col items-end gap-3 transition-[right] duration-200 ${
          friendSidebarOpen ? 'right-5 lg:right-[288px]' : 'right-5 lg:right-16'
        }`}
      >
        {gradingPanelOpen && !isVariantBusy && (
          <div
            role="dialog"
            aria-label="答え合わせ・自己採点"
            className={`flex flex-col overflow-hidden rounded-2xl border-2 bg-white shadow-[0_18px_48px_rgba(15,23,42,0.24)] ${
              showAnswers && answerLayout === 'side'
                ? 'max-h-[calc(100vh-8.5rem)] w-[356px] max-w-[calc(100vw-2.5rem)] border-teal-400'
                : 'w-[310px] max-w-[calc(100vw-2.5rem)] border-slate-300'
            }`}
          >
            {/* Panel Header */}
            <div className="flex items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-teal-700" />
                <span className="text-xs font-black text-slate-900">
                  答え合わせ・自己採点
                </span>
              </div>
              <button
                type="button"
                onClick={() => setGradingPanelOpen(false)}
                className="rounded-lg p-1 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700"
                aria-label="パネルを閉じる"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Answer Toggle + Layout Switch */}
            <div className="space-y-2 border-b border-slate-200 px-3.5 py-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setShowAnswers((prev) => !prev)}
                  className={`flex flex-1 items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                    showAnswers
                      ? 'border-teal-700 bg-teal-700 text-white hover:bg-teal-800'
                      : 'border-slate-300 bg-slate-50 text-slate-800 hover:border-teal-500 hover:bg-teal-50'
                  }`}
                >
                  {showAnswers ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5 text-teal-700" />
                  )}
                  <span>{showAnswers ? '解答を隠す' : '解答を表示'}</span>
                </button>

                <div className="grid grid-cols-2 gap-0.5 rounded-lg bg-slate-100 p-0.5 text-[10px] font-bold">
                  <button
                    type="button"
                    onClick={() => setAnswerLayout('bottom')}
                    className={`rounded-md px-2 py-1 transition ${
                      answerLayout === 'bottom'
                        ? 'bg-white text-teal-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    下表示
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAnswerLayout('side');
                      setShowAnswers(true);
                    }}
                    className={`rounded-md px-2 py-1 transition ${
                      answerLayout === 'side'
                        ? 'bg-white text-teal-900 shadow-2xs'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    横並び
                  </button>
                </div>
              </div>
            </div>

            {/* Scrollable Side Answers (only when '横並び' selected & answers shown) */}
            {showAnswers && answerLayout === 'side' && (
              <div className="flex-1 overflow-y-auto bg-teal-50/40 p-3">
                <div className={useCompactGrid ? 'grid grid-cols-2 gap-1.5' : 'space-y-1.5'}>
                  {worksheet.problems.map((prob, idx) => {
                    const parsed = splitProblemTag(prob.prompt);
                    const isWrong = problemMarks[idx] === 'wrong';
                    return (
                      <div
                        key={`ans-float-${idx}`}
                        className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition ${
                          isWrong
                            ? 'border-rose-300 bg-rose-50/80 text-rose-950'
                            : 'border-slate-200 bg-white text-slate-900'
                        }`}
                      >
                        <span
                          className={`mt-0.5 shrink-0 font-mono text-[11px] font-bold ${
                            isWrong ? 'text-rose-700' : 'text-teal-700'
                          }`}
                        >
                          ({idx + 1})
                        </span>
                        <div className="min-w-0 flex-1 overflow-x-auto">
                          {parsed.tag && (
                            <div className="mb-0.5 text-[10px] font-bold text-slate-500">
                              {parsed.tag}
                            </div>
                          )}
                          <div className="math-inline">
                            <MarkdownMath content={prob.answer} />
                          </div>
                        </div>
                        {effectiveSelfStudyEnabled && (
                          <button
                            type="button"
                            onClick={() => toggleWrongProblem(idx)}
                            className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-[10px] font-black transition ${
                              isWrong
                                ? 'border-rose-600 bg-rose-600 text-white'
                                : 'border-slate-200 bg-slate-50 text-slate-400 hover:border-rose-300 hover:text-rose-700'
                            }`}
                            title={isWrong ? `問${idx + 1}の×を解除` : `問${idx + 1}を×にする`}
                          >
                            ×
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Self-Grading Controls (Wrong Problem Number Selection) */}
            {effectiveSelfStudyEnabled ? (
              <div className="space-y-2.5 border-t border-slate-200 bg-white p-3.5">
                <div className="flex items-baseline justify-between gap-1">
                  <span className="text-[11px] font-bold text-slate-600">
                    間違えた問題番号を選択
                  </span>
                  <div className="flex items-baseline gap-1.5">
                    <span className="text-sm font-black text-slate-900">
                      {correctCount}/{questionCount}問
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[11px] font-black ${
                        willPass
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-amber-100 text-amber-900'
                      }`}
                    >
                      {currentAccuracy}%
                    </span>
                  </div>
                </div>

                {/* Number Picker Chips */}
                <div className="grid grid-cols-5 gap-1">
                  {Array.from({ length: questionCount }, (_, idx) => {
                    const isWrong = problemMarks[idx] === 'wrong';
                    return (
                      <button
                        key={`side-num-${idx}`}
                        type="button"
                        onClick={() => toggleWrongProblem(idx)}
                        className={`flex h-7 items-center justify-center rounded-md border font-mono text-[11px] font-black transition ${
                          isWrong
                            ? 'border-rose-600 bg-rose-600 text-white shadow-2xs'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700'
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between gap-2 text-[10px]">
                  <span className="truncate font-semibold text-slate-500">
                    {wrongProblemNumbers.length > 0
                      ? `× ${wrongProblemNumbers.map((n) => `問${n}`).join('・')}`
                      : '間違いなし（満点）'}
                  </span>
                  {wrongProblemNumbers.length > 0 && (
                    <button
                      type="button"
                      onClick={handleClearMarks}
                      className="shrink-0 font-bold text-teal-700 hover:underline"
                    >
                      全問正解に戻す
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isSubmittingGrade}
                  onClick={() => setConfirmOpen(true)}
                  className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-black text-white shadow-xs transition hover:bg-teal-800 disabled:opacity-50"
                >
                  <Check className="h-4 w-4" />
                  <span>採点結果を送信</span>
                </button>
                <p className="text-center text-[10px] font-semibold text-slate-400">
                  正答率 {passThreshold}% 以上で次のSTEPへ
                </p>
              </div>
            ) : selfStudyBlockInfo.blocked ? (
              <div className="border-t border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[11px] text-rose-900">
                <div className="flex items-center gap-1 font-black text-rose-700">
                  <Lock className="h-3.5 w-3.5 shrink-0" />
                  <span>このステップは自習モード禁止（先生確認）</span>
                </div>
                <p className="mt-0.5 font-medium text-rose-800">
                  {selfStudyBlockInfo.reasons.join('・')} の設定により自己採点送信できません。答え合わせが終わったらノートを先生に見せてください。
                </p>
              </div>
            ) : (
              <div className="bg-slate-50 px-3.5 py-2.5 text-[11px] font-medium text-slate-600">
                答え合わせが終わったらノートを先生に見せてください。
              </div>
            )}
          </div>
        )}

        {/* Circular Floating Action Button (〇ボタン) */}
        <button
          type="button"
          disabled={isVariantBusy}
          onClick={() => {
            if (isVariantBusy) return;
            if (!gradingPanelOpen) {
              setShowAnswers(true);
              setGradingPanelOpen(true);
            } else {
              setGradingPanelOpen(false);
            }
          }}
          className={`flex h-16 w-16 flex-col items-center justify-center gap-0.5 rounded-full text-white transition active:scale-[0.96] ${
            isVariantBusy
              ? 'cursor-not-allowed bg-slate-400 shadow-md'
              : gradingPanelOpen
                ? 'bg-slate-900 shadow-[0_10px_28px_rgba(15,23,42,0.34)] hover:bg-slate-800'
                : 'bg-teal-700 shadow-[0_10px_28px_rgba(15,118,110,0.38)] hover:scale-[1.04] hover:bg-teal-800'
          }`}
          aria-expanded={gradingPanelOpen}
          aria-label={gradingPanelOpen ? '答え合わせパネルを閉じる' : '答え合わせを開く'}
          title={
            isVariantBusy
              ? '問題生成完了後に答え合わせできます'
              : gradingPanelOpen
                ? '答え合わせパネルを閉じる'
                : '答え合わせ・自己採点を開く'
          }
        >
          {isVariantBusy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span className="text-[9px] font-black leading-none">生成中</span>
            </>
          ) : gradingPanelOpen ? (
            <>
              <X className="h-5 w-5" />
              <span className="text-[10px] font-black leading-none">閉じる</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="h-5 w-5" />
              <span className="text-[10px] font-black leading-none">答え合わせ</span>
            </>
          )}
        </button>
      </div>
    </div>

    {/* TEST範囲ランダム模試モーダル（PRIMEのみオプション付き） */}
    {mockExamOpen && (
      <Suspense fallback={null}>
        <TestMockExamModal
          progress={progress}
          onJumpToStep={(stepId) => {
            const canJump =
              isFreeSelectMode ||
              testScopeIdSet.has(resolveStepId(stepId)) ||
              allAssignedStepIdSet.has(resolveStepId(stepId)) ||
              ALL_MICRO_STEPS.findIndex((s) => s.id === resolveStepId(stepId)) <=
                highestReachedIndex;
            if (canJump) {
              setSelectedViewStepId(stepId);
            } else {
              showToast('このステップはまだ未到達のため直接開けません（自由選択またはTEST範囲で開けます）');
            }
          }}
          onClose={() => setMockExamOpen(false)}
        />
      </Suspense>
    )}

    {/* LoL-Style Right Friend Progress Sidebar */}
    <FriendSidebar
      currentUserId={user.id}
      currentClassGroup={getClassGroupForStanding(user)}
      entries={friendEntries}
      favoriteIds={progress.favoriteFriendIds ?? []}
      nices={friendNices}
      onToggleFavorite={(friendId) => onToggleFavoriteFriend?.(friendId)}
      onToggleNice={onToggleFriendNice}
      open={friendSidebarOpen}
      onOpenChange={setFriendSidebarOpen}
    />
    </div>
  );
}

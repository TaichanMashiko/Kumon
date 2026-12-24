import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardCheck,
  CornerUpLeft,
  Download,
  ExternalLink,
  FlaskConical,
  FolderKanban,
  Loader2,
  Lock,
  MessageSquare,
  Minus,
  PanelLeft,
  PanelLeftClose,
  PanelRight,
  PanelRightClose,
  Pencil,
  Pin,
  PinOff,
  Plus,
  Rocket,
  Search,
  Settings,
  SlidersHorizontal,
  Sparkles,
  Table2,
  Target,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { computeGoalPace, formatGoalDateJa } from '../lib/goalCalculator';
import { computeStepPortrait, computeStudentRank } from '../lib/rankSystem';
import { DateDataCleanupModal } from './DateDataCleanupModal';
import { FirstLoginReviewModal } from './FirstLoginReviewModal';
import { SelfStudyBlockRangesModal } from './SelfStudyBlockRangesModal';
import { StudentAnalyticsPanel } from './StudentAnalyticsPanel';
import { StudentProfileModal } from './StudentProfileModal';
import { StudyGoalModal } from './StudyGoalModal';
import { TestScopeModal } from './TestScopeModal';
import { getGroupColorTheme } from '../lib/groupColors';
import {
  TeacherOverviewDashboard,
  type RecentActivityItem,
} from './TeacherOverviewDashboard';
import { TeacherGroupManagerModal } from './TeacherGroupManagerModal';
import { TeacherNotebookGradingModal } from './TeacherNotebookGradingModal';
import { TeacherProgressMatrixModal } from './TeacherProgressMatrixModal';
import {
  ALL_MICRO_STEPS,
  getRemediationSteps,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  resolveStepId,
  STAGE_GROUPS,
  STAGE_TO_KUMON_RANK,
  type StageGroup,
} from '../lib/contentLoader';
import {
  getTestScopeProgress,
  getTestScopeStepIdSet,
  summarizeStepRange,
} from '../lib/testScopeUtils';
import { buildAuthJsonHeaders } from '../lib/apiClient';
import {
  fetchAppFeedbacksOnce,
  updateAppFeedbackImplementRequest,
  updateAppFeedbackStatus,
  type AppFeedbackRecord,
} from '../lib/firestoreSync';
import {
  buildFeedbackExportLog,
  isFollowUpAckActive,
  type ProgressMap,
} from '../lib/store';
import type {
  StepRange,
  StudyGoal,
  TeacherGroup,
  TestScope,
  UserAccount,
  VariantProblemSet,
} from '../types/curriculum';

interface TeacherDashboardProps {
  teacher: UserAccount;
  students: UserAccount[];
  progressStore: ProgressMap;
  variantPool: VariantProblemSet[];
  teacherGroups: TeacherGroup[];
  onSaveTeacherGroup: (group: TeacherGroup) => Promise<void>;
  onDeleteTeacherGroup: (groupId: string) => Promise<void>;
  onLoadSharedVariants?: () => Promise<void>;
  notificationsOpen?: boolean;
  onNotificationsOpenChange?: (open: boolean) => void;
  onOpenFeedbackCountChange?: (count: number) => void;
  onApproveStep: (
    studentId: string,
    stepId: string,
    accuracyPercent: number,
    comment?: string,
    correctCount?: number,
    totalCount?: number,
    variantId?: string
  ) => { passed: boolean };
  onAssignStep: (
    studentId: string,
    stepId: string,
    remediationMeta?: { fromTargetStepId: string; lastAccuracy: number }
  ) => void;
  onToggleSelfStudy: (studentId: string, enabled: boolean) => void;
  onBulkToggleSelfStudy: (enabled: boolean, targetStudentIds?: string[]) => void;
  onToggleFreeSelect: (studentId: string, enabled: boolean) => void;
  onBulkToggleFreeSelect: (enabled: boolean, targetStudentIds?: string[]) => void;
  onResolveFirstLoginFreeSelect: (decisions: Record<string, boolean>) => void;
  onUpdatePassThreshold: (studentId: string, threshold: number) => void;
  onUpdateStudyGoal: (studentId: string, goal: StudyGoal | null) => void;
  onToggleFollowUpAck: (studentId: string, acknowledged: boolean) => void;
  onBulkUpdateTestScope: (studentIds: string[], scope: TestScope | null) => void;
  onBulkUpdateSelfStudyBlockedRanges: (
    studentIds: string[],
    ranges: StepRange[] | null
  ) => void;
  onUpdateStudentProfile: (updated: UserAccount) => Promise<void>;
  onPromoteStudentToTeacher: (student: UserAccount) => Promise<void>;
  onBatchPurgeDateRecords: (targetDateJst: string, studentIds: string[]) => Promise<void>;
  onResetDemo: () => void;
}

type MainView = 'overview' | 'student' | 'feedback' | 'variants';

interface AutoFixLogEntry {
  id: string;
  appliedAt: string;
  issueNumber?: string;
  category?: string;
  stepId?: string;
  stepTitle?: string;
  reportExcerpt?: string;
  teacherComment?: string;
  triggeredBy?: string;
  model?: string;
  rootCause?: string;
  summary: string;
  filesChanged?: string[];
}

function getClassGroupLabel(stu: UserAccount): string {
  if (stu.grade && typeof stu.classNumber === 'number') {
    return `${stu.grade} ${stu.classNumber}組`;
  }
  if (stu.grade) return stu.grade;
  const match = (stu.classLabel || '').match(/^([^\s]+(?:\s+\d+組)?)/);
  if (match && match[1] && !match[1].includes('番')) {
    return match[1];
  }
  return stu.classLabel || 'クラス未設定';
}

export function TeacherDashboard({
  teacher,
  students,
  progressStore,
  variantPool,
  teacherGroups,
  onSaveTeacherGroup,
  onDeleteTeacherGroup,
  onLoadSharedVariants,
  notificationsOpen,
  onNotificationsOpenChange,
  onOpenFeedbackCountChange,
  onApproveStep,
  onAssignStep,
  onToggleSelfStudy,
  onBulkToggleSelfStudy,
  onToggleFreeSelect,
  onBulkToggleFreeSelect,
  onResolveFirstLoginFreeSelect,
  onUpdatePassThreshold,
  onUpdateStudyGoal,
  onToggleFollowUpAck,
  onBulkUpdateTestScope,
  onBulkUpdateSelfStudyBlockedRanges,
  onUpdateStudentProfile,
  onPromoteStudentToTeacher,
  onBatchPurgeDateRecords,
}: TeacherDashboardProps) {
  // Default landing screen = Dashboard Overview, with NO pre-selected student!
  const [mainView, setMainViewState] = useState<MainView>('overview');
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedClassKey, setSelectedClassKey] = useState<string>('ALL');
  const [feedbackItems, setFeedbackItems] = useState<AppFeedbackRecord[]>([]);
  const [autoFixLogs, setAutoFixLogs] = useState<AutoFixLogEntry[]>([]);
  const [zoomedScreenshot, setZoomedScreenshot] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editingGoal, setEditingGoal] = useState(false);
  const [testScopeTargetIds, setTestScopeTargetIds] = useState<string[] | null>(null);
  const [selfStudyBlockTargetIds, setSelfStudyBlockTargetIds] = useState<string[] | null>(null);
  const [groupManagerState, setGroupManagerState] = useState<{
    open: boolean;
    preselectedIds?: string[];
  }>({ open: false });
  const [progressMatrixOpen, setProgressMatrixOpen] = useState<boolean>(false);
  const [implementPanelId, setImplementPanelId] = useState<string | null>(null);
  const [implementComments, setImplementComments] = useState<Record<string, string>>({});
  const [implementLoadingId, setImplementLoadingId] = useState<string | null>(null);
  // 初回ログイン生徒の権限確認ポップアップ（未確認生徒がいれば自動で開く、保留時は再表示バッジを出して待機）
  const [firstLoginModalDismissed, setFirstLoginModalDismissed] = useState(false);

  const pendingFirstLoginStudents = useMemo(
    () => students.filter((s) => Boolean(progressStore[s.id]?.freeSelectReviewPending)),
    [students, progressStore]
  );

  // 未確認リストが0人になったら次回新しい初回生徒が来たとき自動表示できるようリセット
  useEffect(() => {
    if (pendingFirstLoginStudents.length === 0 && firstLoginModalDismissed) {
      setFirstLoginModalDismissed(false);
    }
  }, [pendingFirstLoginStudents.length, firstLoginModalDismissed]);

  const showFirstLoginModal =
    pendingFirstLoginStudents.length > 0 && !firstLoginModalDismissed;

  // Collapsible left sidebar roster (hidden by default; always reachable via fixed left handle)
  const [isRosterOpen, setIsRosterOpen] = useState<boolean>(false);
  const [isRosterPinned, setIsRosterPinned] = useState<boolean>(false);
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});
  const [selectedRosterIds, setSelectedRosterIds] = useState<string[]>([]);

  // Collapsible right sidebar for secondary tools, settings, and grading/step controls
  const [isToolsOpen, setIsToolsOpen] = useState<boolean>(false);
  const [isToolsPinned, setIsToolsPinned] = useState<boolean>(false);
  const [openToolSection, setOpenToolSection] = useState<'student' | 'grading' | 'bulk' | 'system'>('bulk');
  const [showDateCleanup, setShowDateCleanup] = useState<boolean>(false);
  const [gradingStudentId, setGradingStudentId] = useState<string | null>(null);

  const setMainView = (next: MainView) => {
    setMainViewState(next);
    onNotificationsOpenChange?.(next === 'feedback');
  };

  useEffect(() => {
    if (notificationsOpen === undefined) return;
    if (notificationsOpen && mainView !== 'feedback') {
      setMainViewState('feedback');
    } else if (!notificationsOpen && mainView === 'feedback') {
      setMainViewState('overview');
    }
  }, [notificationsOpen, mainView]);

  const [feedbackLoading, setFeedbackLoading] = useState(false);
  const [variantsLoadedOnce, setVariantsLoadedOnce] = useState(false);
  const [variantsLoading, setVariantsLoading] = useState(false);

  const reloadFeedbacks = () => {
    setFeedbackLoading(true);
    void fetchAppFeedbacksOnce()
      .then((items) => setFeedbackItems(items))
      .catch(() => {})
      .finally(() => setFeedbackLoading(false));
  };

  useEffect(() => {
    let cancelled = false;
    void fetchAppFeedbacksOnce()
      .then((items) => {
        if (!cancelled) setFeedbackItems(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // 共有類題バンクは「共有類題バンク」タブを開いたときだけオンデマンド取得（普段の通信量・負荷をゼロ化）
  useEffect(() => {
    if (mainView !== 'variants' || variantsLoadedOnce || !onLoadSharedVariants) return;
    setVariantsLoadedOnce(true);
    setVariantsLoading(true);
    void onLoadSharedVariants().finally(() => setVariantsLoading(false));
  }, [mainView, variantsLoadedOnce, onLoadSharedVariants]);

  useEffect(() => {
    fetch('/auto-fix-changelog.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setAutoFixLogs(data as AutoFixLogEntry[]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (zoomedScreenshot) {
        setZoomedScreenshot(null);
      } else if (isToolsOpen && !isToolsPinned) {
        setIsToolsOpen(false);
      } else if (isRosterOpen && !isRosterPinned) {
        setIsRosterOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedScreenshot, isToolsOpen, isToolsPinned, isRosterOpen, isRosterPinned]);

  const classTabs = useMemo(() => {
    const counts = new Map<string, { label: string; count: number; sortKey: string }>();
    for (const s of students) {
      const label = getClassGroupLabel(s);
      const sortKey = `${s.grade || 'zzz'}-${String(s.classNumber ?? 99).padStart(2, '0')}-${label}`;
      const existing = counts.get(label);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(label, { label, count: 1, sortKey });
      }
    }
    return Array.from(counts.values()).sort((a, b) =>
      a.sortKey.localeCompare(b.sortKey, 'ja')
    );
  }, [students]);

  const selectedCustomGroup = useMemo(() => {
    if (!selectedClassKey.startsWith('GROUP:')) return null;
    const gid = selectedClassKey.slice('GROUP:'.length);
    return teacherGroups.find((g) => g.id === gid) ?? null;
  }, [selectedClassKey, teacherGroups]);

  const studentGroupsById = useMemo(() => {
    const map = new Map<string, TeacherGroup[]>();
    for (const grp of teacherGroups) {
      for (const sid of grp.memberStudentIds ?? []) {
        const list = map.get(sid);
        if (list) list.push(grp);
        else map.set(sid, [grp]);
      }
    }
    return map;
  }, [teacherGroups]);

  const classScopedStudents = useMemo(() => {
    if (selectedClassKey === 'ALL') return students;
    if (selectedCustomGroup) {
      const idSet = new Set(selectedCustomGroup.memberStudentIds ?? []);
      return students.filter((s) => idSet.has(s.id));
    }
    return students.filter((s) => getClassGroupLabel(s) === selectedClassKey);
  }, [students, selectedClassKey, selectedCustomGroup]);

  // 左サイドバーの名簿はメイン画面のクラス絞り込みに影響されず、常に全クラスを表示・選択可能にする
  const filteredRosterStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (!q) return true;
      const hay = `${s.name} ${s.classLabel} ${getClassGroupLabel(s)} ${s.email} ${s.studentNumber ?? ''}番`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, searchQuery]);

  const allClassGroups = useMemo(() => {
    const map = new Map<string, { label: string; sortKey: string; members: UserAccount[] }>();
    for (const s of students) {
      const label = getClassGroupLabel(s);
      const sortKey = `${s.grade || 'zzz'}-${String(s.classNumber ?? 99).padStart(2, '0')}-${label}`;
      const existing = map.get(label);
      if (existing) {
        existing.members.push(s);
      } else {
        map.set(label, { label, sortKey, members: [s] });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'ja'))
      .map((group) => ({
        label: group.label,
        members: [...group.members].sort((a, b) => {
          const nCmp = (a.studentNumber ?? 999) - (b.studentNumber ?? 999);
          if (nCmp !== 0) return nCmp;
          return a.name.localeCompare(b.name, 'ja');
        }),
      }));
  }, [students]);

  const groupedStudents = useMemo(() => {
    const map = new Map<string, { label: string; sortKey: string; members: UserAccount[] }>();
    for (const s of filteredRosterStudents) {
      const label = getClassGroupLabel(s);
      const sortKey = `${s.grade || 'zzz'}-${String(s.classNumber ?? 99).padStart(2, '0')}-${label}`;
      const existing = map.get(label);
      if (existing) {
        existing.members.push(s);
      } else {
        map.set(label, { label, sortKey, members: [s] });
      }
    }
    return Array.from(map.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'ja'))
      .map((group) => ({
        ...group,
        members: [...group.members].sort((a, b) => {
          const nCmp = (a.studentNumber ?? 999) - (b.studentNumber ?? 999);
          if (nCmp !== 0) return nCmp;
          return a.name.localeCompare(b.name, 'ja');
        }),
      }));
  }, [filteredRosterStudents]);

  // Recent learning activity (filtered by class scope)
  const scopedRecentActivities = useMemo<RecentActivityItem[]>(() => {
    const items: RecentActivityItem[] = [];
    for (const stu of classScopedStudents) {
      const prog = progressStore[stu.id];
      if (!prog || !Array.isArray(prog.approvals)) continue;
      const classGroup = getClassGroupLabel(stu);
      for (const app of prog.approvals) {
        const timeMs = Date.parse(app.approvedAt);
        const s = getStepSummary(app.stepId);
        items.push({
          id: `${stu.id}-${app.id}`,
          studentId: stu.id,
          studentName: stu.name,
          classGroup,
          classLabel: stu.classLabel,
          stepId: app.stepId,
          stepNumber: s.index + 1,
          stepStage: s.stage,
          stepTitle: s.title,
          passed: app.passed,
          accuracyPercent: app.accuracyPercent,
          correctCount: app.correctCount,
          totalCount: app.totalCount,
          mode: app.mode,
          timestamp: app.approvedAt,
          timeMs: Number.isNaN(timeMs) ? 0 : timeMs,
        });
      }
    }
    return items.sort((a, b) => b.timeMs - a.timeMs);
  }, [classScopedStudents, progressStore]);

  const openFeedbackCount = useMemo(
    () => feedbackItems.filter((f) => f.status !== 'resolved').length,
    [feedbackItems]
  );

  useEffect(() => {
    onOpenFeedbackCountChange?.(openFeedbackCount);
  }, [openFeedbackCount, onOpenFeedbackCountChange]);

  const studentNameById = useMemo(
    () => new Map(students.map((s) => [s.id, `${s.name}（${s.classLabel}）`])),
    [students]
  );

  const selectedStudent = selectedStudentId
    ? students.find((s) => s.id === selectedStudentId) ?? null
    : null;
  const selectedProgress = selectedStudent ? progressStore[selectedStudent.id] : undefined;
  const currentSummary = selectedProgress
    ? getStepSummary(selectedProgress.currentStepId)
    : null;

  const [selectedStage, setSelectedStage] = useState<StageGroup>(
    currentSummary?.stage ?? STAGE_GROUPS[0]
  );
  const [assignStepId, setAssignStepId] = useState<string>(
    currentSummary?.id ?? ALL_MICRO_STEPS[0].id
  );
  const currentQuestionCount = currentSummary
    ? ALL_MICRO_STEPS[currentSummary.index]?.questionCount ?? 10
    : 10;
  const [correctCount, setCorrectCount] = useState<number>(currentQuestionCount);
  const [toast, setToast] = useState<string | null>(null);

  const accuracyPercent = Math.round(
    (Math.min(currentQuestionCount, Math.max(0, correctCount)) /
      Math.max(1, currentQuestionCount)) *
      100
  );

  useEffect(() => {
    if (currentSummary) {
      setSelectedStage(currentSummary.stage);
      setAssignStepId(currentSummary.id);
      const qCount = ALL_MICRO_STEPS[currentSummary.index]?.questionCount ?? 10;
      setCorrectCount(qCount);
    }
  }, [selectedStudentId, selectedProgress?.currentStepId]);

  const stageSteps = useMemo(
    () => MICRO_STEPS_BY_STAGE[selectedStage] ?? [],
    [selectedStage]
  );

  const remediationSteps = useMemo(() => {
    if (!currentSummary) return [];
    const linked = getRemediationSteps(currentSummary.id);
    if (linked.length > 0) return linked;
    if (currentSummary.index > 0) {
      const prev = ALL_MICRO_STEPS[currentSummary.index - 1];
      return [
        {
          id: prev.id,
          stage: prev.stage,
          category: prev.category,
          title: prev.title,
          index: currentSummary.index - 1,
        },
      ];
    }
    return [];
  }, [currentSummary]);

  const latestAttemptOnCurrent = useMemo(() => {
    if (!selectedProgress || !currentSummary) return null;
    return (
      selectedProgress.approvals.find((a) => a.stepId === currentSummary.id) ?? null
    );
  }, [selectedProgress, currentSummary]);

  const threshold = selectedProgress?.passThresholdPercent ?? 90;

  const isCurrentlyFailing =
    accuracyPercent < threshold ||
    (latestAttemptOnCurrent !== null && !latestAttemptOnCurrent.passed);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2800);
  };

  const handleStageChange = (stage: StageGroup) => {
    setSelectedStage(stage);
    const first = MICRO_STEPS_BY_STAGE[stage]?.[0];
    if (first) setAssignStepId(first.id);
  };

  const handleSelectStudent = (stuId: string) => {
    setSelectedStudentId(stuId);
    setMainView('student');
    setOpenToolSection('student');
    if (!isRosterPinned) {
      setIsRosterOpen(false);
    }
  };

  const toggleClassAccordion = (classLabel: string) => {
    const currentlyExpanded = isClassExpanded(classLabel);
    setExpandedClasses((prev) => ({
      ...prev,
      [classLabel]: !currentlyExpanded,
    }));
  };

  const setAllClassAccordions = (open: boolean) => {
    const next: Record<string, boolean> = {};
    for (const grp of groupedStudents) {
      next[grp.label] = open;
    }
    setExpandedClasses(next);
  };

  const isClassExpanded = (classLabel: string) => {
    if (searchQuery.trim().length > 0) {
      return true;
    }
    if (classLabel in expandedClasses) {
      return Boolean(expandedClasses[classLabel]);
    }
    return selectedClassKey !== 'ALL' && selectedClassKey === classLabel;
  };

  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !currentSummary) return;
    const { passed } = onApproveStep(
      selectedStudent.id,
      currentSummary.id,
      accuracyPercent,
      undefined,
      correctCount
    );
    showToast(
      passed
        ? `合格を承認しました（正答率 ${accuracyPercent}%）`
        : `再挑戦（類題出題）を記録しました（正答率 ${accuracyPercent}%）`
    );
  };

  const handleAssignStep = () => {
    if (!selectedStudent || !assignStepId) return;
    onAssignStep(selectedStudent.id, assignStepId);
    showToast(`${selectedStudent.name} の学習ステップを変更しました`);
  };

  const handleExportFeedbacks = () => {
    const blob = new Blob([JSON.stringify(feedbackItems, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `student-feedback-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleTriggerImplement = async (fb: AppFeedbackRecord) => {
    if (implementLoadingId) return;
    const teacherComment = (implementComments[fb.id] || '').trim();
    setImplementLoadingId(fb.id);
    try {
      const headers = await buildAuthJsonHeaders();
      const res = await fetch('/api/trigger-implement', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          feedbackId: fb.id,
          category: fb.category,
          message: fb.message,
          stepId: fb.stepId,
          stepTitle: fb.stepTitle,
          visualSummary: fb.aiTriage?.visualSummary || '',
          teacherComment,
          teacherName: teacher.name,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        showToast(data?.error || `自動実装の起動に失敗しました (${res.status})`);
        return;
      }

      const implementReq = {
        requestedAt: new Date().toISOString(),
        requestedBy: teacher.name,
        ...(teacherComment ? { teacherComment } : {}),
        ...(data.issueNumber ? { issueNumber: String(data.issueNumber) } : {}),
        ...(data.issueUrl ? { issueUrl: String(data.issueUrl) } : {}),
      };
      await updateAppFeedbackImplementRequest(fb, implementReq);
      setFeedbackItems((prev) =>
        prev.map((item) =>
          item.id === fb.id ? { ...item, implementRequest: implementReq } : item
        )
      );

      setImplementPanelId(null);
      setImplementComments((prev) => {
        const next = { ...prev };
        delete next[fb.id];
        return next;
      });
      showToast(
        data.issueNumber
          ? `Antigravity 実装キューに登録しました（Issue #${data.issueNumber}・定期巡回またはチャット指示で実装します）`
          : 'Antigravity 実装キューに登録しました（定期巡回またはチャット指示で実装します）'
      );
    } catch (err) {
      showToast(
        `通信エラー: ${err instanceof Error ? err.message : '実装リクエストの送信に失敗しました'}`
      );
    } finally {
      setImplementLoadingId(null);
    }
  };

  const handleExportLogs = () => {
    const payload = buildFeedbackExportLog(progressStore);
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `learning-logs-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportVariants = () => {
    const blob = new Blob([JSON.stringify(variantPool, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shared-variants-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const selectedRosterSet = useMemo(() => new Set(selectedRosterIds), [selectedRosterIds]);

  const toggleRosterStudentCheck = (studentId: string) => {
    setSelectedRosterIds((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const toggleRosterClassCheck = (memberIds: string[]) => {
    setSelectedRosterIds((prev) => {
      const set = new Set(prev);
      const allChecked = memberIds.length > 0 && memberIds.every((id) => set.has(id));
      if (allChecked) {
        for (const id of memberIds) set.delete(id);
      } else {
        for (const id of memberIds) set.add(id);
      }
      return Array.from(set);
    });
  };

  // Reusable Roster Sidebar Content (Wider layout with direct mode toggles & class/multi-select checkboxes)
  const renderRosterContent = () => {
    const validSelectedIds = selectedRosterIds.filter((id) =>
      students.some((s) => s.id === id)
    );
    const filteredIds = filteredRosterStudents.map((s) => s.id);
    const allFilteredChecked =
      filteredIds.length > 0 && filteredIds.every((id) => selectedRosterSet.has(id));

    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-bold text-neutral-900">
              生徒名簿・モード管理
              <span className="ml-1.5 font-mono text-xs font-semibold text-neutral-500">
                ({filteredRosterStudents.length}/{students.length})
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const nextPin = !isRosterPinned;
                setIsRosterPinned(nextPin);
                if (nextPin) setIsRosterOpen(true);
              }}
              className={`hidden items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition lg:inline-flex ${
                isRosterPinned
                  ? 'bg-teal-100 text-teal-800'
                  : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800'
              }`}
              title={isRosterPinned ? 'サイドバー固定を解除' : '左に固定表示する'}
            >
              {isRosterPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              <span>{isRosterPinned ? '固定中' : '固定'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRosterPinned(false);
                setIsRosterOpen(false);
              }}
              className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
              aria-label="名簿サイドバーを閉じる"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Search + Accordion & Multi-Select Controls */}
        <div className="space-y-2.5 border-b border-neutral-100 bg-neutral-50/70 p-3.5">
          <div className="relative">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="生徒名・クラス・番号で検索..."
              className="w-full rounded-xl border border-neutral-200 bg-white py-2 pr-8 pl-8 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-teal-700 focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-neutral-400 hover:text-neutral-700"
                aria-label="検索をクリア"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setAllClassAccordions(true)}
                className="rounded-md border border-neutral-200 bg-white px-2 py-1 font-semibold text-neutral-600 hover:bg-neutral-100"
              >
                すべて開く
              </button>
              <button
                type="button"
                onClick={() => setAllClassAccordions(false)}
                className="rounded-md border border-neutral-200 bg-white px-2 py-1 font-semibold text-neutral-600 hover:bg-neutral-100"
              >
                すべて格納
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  allFilteredChecked
                    ? setSelectedRosterIds([])
                    : setSelectedRosterIds(filteredIds)
                }
                className="rounded-md border border-teal-200 bg-teal-50/70 px-2 py-1 font-bold text-teal-800 hover:bg-teal-100"
              >
                {allFilteredChecked ? '選択解除' : '表示中を全選択'}
              </button>
              {selectedClassKey !== 'ALL' && (
                <button
                  type="button"
                  onClick={() => setSelectedClassKey('ALL')}
                  className="font-semibold text-teal-700 hover:underline"
                >
                  全クラス
                </button>
              )}
            </div>
          </div>

          {/* Sticky Multi-Select Bulk Action Bar (appears when 1+ students or classes are checked) */}
          {validSelectedIds.length > 0 && (
            <div className="space-y-2 rounded-xl border border-teal-300 bg-teal-50/95 p-2.5 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-black text-teal-950">
                  選択中の <span className="font-mono">{validSelectedIds.length}</span> 名を一括変更
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedRosterIds([])}
                  className="text-[11px] font-bold text-teal-700 hover:underline"
                >
                  選択クリア
                </button>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[11px]">
                <div className="flex items-center justify-between gap-1 rounded-lg bg-white px-2 py-1.5 ring-1 ring-teal-200/80">
                  <span className="font-bold text-slate-700">自習</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleSelfStudy(true, validSelectedIds);
                        showToast(`選択中 ${validSelectedIds.length}名の自習モードをONにしました`);
                      }}
                      className="rounded bg-blue-600 px-2 py-0.5 font-bold text-white hover:bg-blue-700"
                    >
                      ON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleSelfStudy(false, validSelectedIds);
                        showToast(`選択中 ${validSelectedIds.length}名の自習モードをOFFにしました`);
                      }}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      OFF
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-1 rounded-lg bg-white px-2 py-1.5 ring-1 ring-teal-200/80">
                  <span className="font-bold text-slate-700">レベル自由</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleFreeSelect(true, validSelectedIds);
                        showToast(`選択中 ${validSelectedIds.length}名のレベル自由選択をONにしました`);
                      }}
                      className="rounded bg-teal-700 px-2 py-0.5 font-bold text-white hover:bg-teal-800"
                    >
                      ON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleFreeSelect(false, validSelectedIds);
                        showToast(`選択中 ${validSelectedIds.length}名のレベル自由選択をOFFにしました`);
                      }}
                      className="rounded border border-slate-200 bg-slate-50 px-2 py-0.5 font-semibold text-slate-600 hover:bg-slate-100"
                    >
                      OFF
                    </button>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() =>
                    setGroupManagerState({
                      open: true,
                      preselectedIds: validSelectedIds,
                    })
                  }
                  className="flex w-full items-center justify-center gap-1 rounded-lg bg-slate-900 px-2.5 py-1.5 text-[11px] font-black text-white shadow-2xs transition hover:bg-slate-800"
                >
                  <FolderKanban className="h-3.5 w-3.5" />
                  <span>グループへ振り分け</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTestScopeTargetIds(validSelectedIds)}
                  className="flex w-full items-center justify-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-[11px] font-black text-white shadow-2xs transition hover:bg-indigo-700"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>テスト範囲を設定</span>
                </button>
              </div>
              <button
                type="button"
                onClick={() => setSelfStudyBlockTargetIds(validSelectedIds)}
                className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[11px] font-black text-rose-800 transition hover:bg-rose-600 hover:text-white"
              >
                <Lock className="h-3.5 w-3.5" />
                <span>選択中 {validSelectedIds.length}名の自習禁止区間を設定・解除</span>
              </button>
            </div>
          )}
        </div>

        {/* Column Legend */}
        <div className="flex items-center justify-between border-b border-neutral-100 bg-white px-4 py-1.5 text-[10px] font-bold text-neutral-400">
          <span>チェックでクラス/複数選択・名前クリックで詳細</span>
          <span className="pr-1">自習 ／ レベル自由</span>
        </div>

        {/* Class-Grouped Accordion List with Class Checkboxes & Direct Mode Toggles */}
        <div className="flex-1 overflow-y-auto p-3">
          {filteredRosterStudents.length === 0 ? (
            <p className="px-2 py-10 text-center text-xs text-neutral-400">
              {students.length === 0
                ? '生徒がログインするとここに表示されます。'
                : '条件に一致する生徒が見つかりません。'}
            </p>
          ) : (
            <div className="space-y-2">
              {groupedStudents.map((group) => {
                const expanded = isClassExpanded(group.label);
                const memberIds = group.members.map((m) => m.id);
                const checkedInClass = memberIds.filter((id) => selectedRosterSet.has(id)).length;
                const allInClassChecked =
                  memberIds.length > 0 && checkedInClass === memberIds.length;
                const someInClassChecked = checkedInClass > 0 && !allInClassChecked;
                const containsSelected =
                  mainView === 'student' &&
                  group.members.some((m) => m.id === selectedStudent?.id);

                return (
                  <div
                    key={group.label}
                    className="overflow-hidden rounded-xl border border-neutral-200/90 bg-white"
                  >
                    <div
                      className={`flex items-center gap-2 px-3 py-2 transition ${
                        containsSelected
                          ? 'bg-teal-50/70 text-teal-950'
                          : 'bg-slate-50/90 text-slate-800'
                      }`}
                    >
                      {/* Class-Level Select All Checkbox */}
                      <input
                        type="checkbox"
                        checked={allInClassChecked}
                        ref={(el) => {
                          if (el) el.indeterminate = someInClassChecked;
                        }}
                        onChange={() => toggleRosterClassCheck(memberIds)}
                        className="h-4 w-4 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-700"
                        title={`${group.label} の全員を選択／解除`}
                        aria-label={`${group.label} 全員を選択`}
                      />

                      <button
                        type="button"
                        onClick={() => toggleClassAccordion(group.label)}
                        className="flex min-w-0 flex-1 items-center justify-between py-0.5 text-left"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          {expanded ? (
                            <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                          ) : (
                            <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                          )}
                          <span className="truncate text-xs font-bold">{group.label}</span>
                          {selectedClassKey !== 'ALL' && selectedClassKey === group.label && (
                            <span className="rounded-full bg-slate-900 px-1.5 py-0.5 text-[9px] font-bold text-white">
                              表示中
                            </span>
                          )}
                          {checkedInClass > 0 && (
                            <span className="rounded-full bg-teal-700 px-1.5 py-0.5 font-mono text-[9px] font-black text-white">
                              {checkedInClass}選択
                            </span>
                          )}
                        </div>
                        <span className="shrink-0 rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
                          {group.members.length}名
                        </span>
                      </button>
                    </div>

                    {expanded && (
                      <div className="divide-y divide-neutral-100 border-t border-neutral-100 p-1.5">
                        {group.members.map((stu) => {
                          const prog = progressStore[stu.id];
                          const isSelected =
                            mainView === 'student' && stu.id === selectedStudent?.id;
                          const isChecked = selectedRosterSet.has(stu.id);
                          const sum = prog ? getStepSummary(prog.currentStepId) : null;
                          const apps = prog?.approvals ?? [];
                          const avgAcc =
                            apps.length > 0
                              ? Math.round(
                                  apps.reduce((acc, a) => acc + a.accuracyPercent, 0) / apps.length
                                )
                              : null;
                          const selfOn = Boolean(prog?.selfStudyEnabled);
                          const freeOn = Boolean(prog?.freeSelectEnabled);
                          const hasSelfStudyRestriction =
                            !selfOn ||
                            Boolean(prog?.selfStudyBlockedRanges?.length) ||
                            Boolean(prog?.testScope?.disallowSelfStudy) ||
                            (studentGroupsById.get(stu.id) ?? []).some(
                              (g) => g.assignment?.disallowSelfStudy
                            );

                          return (
                            <div
                              key={stu.id}
                              className={`flex items-center gap-2 rounded-lg px-2 py-2 transition ${
                                isSelected
                                  ? 'bg-teal-50/90 ring-1 ring-teal-600/50'
                                  : isChecked
                                  ? 'bg-sky-50/60'
                                  : 'hover:bg-neutral-50'
                              }`}
                            >
                              {/* Per-Student Checkbox */}
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => toggleRosterStudentCheck(stu.id)}
                                className="h-3.5 w-3.5 shrink-0 cursor-pointer rounded border-slate-300 accent-teal-700"
                                aria-label={`${stu.name} を選択`}
                              />

                              {/* Student Info Button (opens detail view) */}
                              <button
                                type="button"
                                onClick={() => handleSelectStudent(stu.id)}
                                className="min-w-0 flex-1 text-left"
                              >
                                <div className="flex items-center justify-between gap-1.5">
                                  <div className="flex min-w-0 items-center gap-1.5">
                                    {typeof stu.studentNumber === 'number' && (
                                      <span
                                        className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                                          isSelected
                                            ? 'bg-teal-700 text-white'
                                            : 'bg-neutral-100 text-neutral-600'
                                        }`}
                                      >
                                        {String(stu.studentNumber).padStart(2, '0')}
                                      </span>
                                    )}
                                    <span className="truncate text-xs font-bold text-neutral-900">
                                      {stu.name}
                                    </span>
                                  </div>
                                  <div className="flex shrink-0 items-center gap-1">
                                    {(studentGroupsById.get(stu.id) ?? []).length > 0 && (
                                      <span
                                        className="inline-flex items-center gap-0.5"
                                        title={`所属グループ：${(studentGroupsById.get(stu.id) ?? [])
                                          .map((g) => `${g.name}(${g.teacherName})`)
                                          .join('、')}`}
                                      >
                                        {(studentGroupsById.get(stu.id) ?? [])
                                          .slice(0, 4)
                                          .map((g) => (
                                            <span
                                              key={g.id}
                                              className={`h-2 w-2 rounded-full ${
                                                getGroupColorTheme(g.color).dot
                                              }`}
                                            />
                                          ))}
                                      </span>
                                    )}
                                    {Boolean(prog?.selfStudyBlockedRanges?.length) && (
                                      <span
                                        className="inline-flex items-center rounded bg-rose-600 px-1 py-0.5 text-[9px] font-black text-white"
                                        title={`自習禁止区間：${prog?.selfStudyBlockedRanges?.length}区間`}
                                      >
                                        <Lock className="h-2.5 w-2.5" />
                                      </span>
                                    )}
                                    {Boolean(prog?.testScope?.ranges?.length) && (
                                      <span
                                        className="rounded bg-indigo-600 px-1 py-0.5 text-[9px] font-black text-white"
                                        title={`テスト範囲：${prog?.testScope?.title}`}
                                      >
                                        TEST
                                      </span>
                                    )}
                                    {avgAcc !== null && (
                                      <span
                                        className={`rounded px-1 py-0.5 font-mono text-[10px] font-bold ${
                                          avgAcc >= 90
                                            ? 'bg-emerald-50 text-emerald-700'
                                            : avgAcc >= 75
                                            ? 'bg-amber-50 text-amber-800'
                                            : 'bg-rose-50 text-rose-700'
                                        }`}
                                      >
                                        {avgAcc}%
                                      </span>
                                    )}
                                    <span className="font-mono text-[10px] font-bold text-teal-800">
                                      S{sum ? sum.index + 1 : 1}
                                    </span>
                                  </div>
                                </div>
                                <div className="mt-0.5 truncate text-[10px] text-neutral-500">
                                  {sum ? `${sum.stage}・${sum.title}` : ''}
                                </div>
                              </button>

                              {/* Direct Inline Mode Toggles + Quick Notebook Grading */}
                              <div
                                className="flex shrink-0 items-center gap-1"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <button
                                  type="button"
                                  onClick={() => setGradingStudentId(stu.id)}
                                  className={`inline-flex items-center gap-0.5 rounded-md px-2 py-1 text-[10px] font-black transition ${
                                    hasSelfStudyRestriction
                                      ? 'bg-rose-600 text-white shadow-2xs hover:bg-rose-700'
                                      : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-600 hover:text-white'
                                  }`}
                                  title={`${stu.name} の解答を表示して〇付け・結果送信を開始`}
                                >
                                  <ClipboardCheck className="h-3 w-3" />
                                  <span>〇付け</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onToggleSelfStudy(stu.id, !selfOn);
                                    showToast(
                                      `${stu.name} の自習モードを${!selfOn ? 'ON' : 'OFF'}にしました`
                                    );
                                  }}
                                  className={`rounded-md px-2 py-1 text-[10px] font-extrabold transition ${
                                    selfOn
                                      ? 'bg-blue-600 text-white shadow-2xs hover:bg-blue-700'
                                      : 'border border-neutral-200 bg-white text-neutral-400 hover:border-blue-300 hover:text-blue-700'
                                  }`}
                                  title={`自習モード：現在${selfOn ? 'ON' : 'OFF'}（クリックで切替）`}
                                >
                                  自習
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onToggleFreeSelect(stu.id, !freeOn);
                                    showToast(
                                      `${stu.name} のレベル自由選択を${!freeOn ? 'ON' : 'OFF'}にしました`
                                    );
                                  }}
                                  className={`rounded-md px-2 py-1 text-[10px] font-extrabold transition ${
                                    freeOn
                                      ? 'bg-teal-700 text-white shadow-2xs hover:bg-teal-800'
                                      : 'border border-neutral-200 bg-white text-neutral-400 hover:border-teal-400 hover:text-teal-800'
                                  }`}
                                  title={`レベル自由選択：現在${freeOn ? 'ON' : 'OFF'}（クリックで切替）`}
                                >
                                  自由
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  };

  // Reusable Right Tools & Settings Sidebar Content
  const renderRightToolsContent = () => {
    const hasStudent = Boolean(selectedStudent && selectedProgress && currentSummary);
    return (
      <div className="flex h-full flex-col">
        <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3.5">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-bold text-neutral-900">管理・設定ツール</h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                const nextPin = !isToolsPinned;
                setIsToolsPinned(nextPin);
                if (nextPin) setIsToolsOpen(true);
              }}
              className={`hidden items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition xl:inline-flex ${
                isToolsPinned
                  ? 'bg-teal-100 text-teal-800'
                  : 'text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800'
              }`}
              title={isToolsPinned ? '右サイドバー固定を解除' : '右に固定表示する'}
            >
              {isToolsPinned ? <PinOff className="h-3.5 w-3.5" /> : <Pin className="h-3.5 w-3.5" />}
              <span>{isToolsPinned ? '固定中' : '固定'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsToolsPinned(false);
                setIsToolsOpen(false);
              }}
              className="rounded-lg p-1.5 text-neutral-500 transition hover:bg-neutral-100 hover:text-neutral-900"
              aria-label="管理サイドバーを閉じる"
            >
              <PanelRightClose className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
          {/* 1. Selected Student Individual Mode & Profile Controls */}
          {hasStudent && selectedStudent && selectedProgress && currentSummary && (
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <button
                type="button"
                onClick={() =>
                  setOpenToolSection((prev) => (prev === 'student' ? 'bulk' : 'student'))
                }
                className="flex w-full items-center justify-between bg-slate-50/90 px-3 py-2.5 text-left transition hover:bg-slate-100"
              >
                <div className="flex min-w-0 items-center gap-1.5">
                  {openToolSection === 'student' ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                  <span className="truncate text-xs font-bold text-slate-900">
                    個別設定：{selectedStudent.name}
                  </span>
                </div>
                <span className="shrink-0 rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                  {selectedStudent.classLabel}
                </span>
              </button>

              {openToolSection === 'student' && (
                <div className="space-y-3 border-t border-neutral-100 p-3 text-xs">
                  <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2">
                    <span className="font-semibold text-neutral-700">自習モード</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(selectedProgress.selfStudyEnabled)}
                      onClick={() => {
                        const next = !selectedProgress.selfStudyEnabled;
                        onToggleSelfStudy(selectedStudent.id, next);
                        showToast(
                          `${selectedStudent.name} の自習モードを${next ? '有効' : '無効'}にしました`
                        );
                      }}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                        selectedProgress.selfStudyEnabled ? 'bg-blue-700' : 'bg-neutral-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                          selectedProgress.selfStudyEnabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2">
                    <span className="font-semibold text-neutral-700">ステップ自由選択</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={Boolean(selectedProgress.freeSelectEnabled)}
                      onClick={() => {
                        const next = !selectedProgress.freeSelectEnabled;
                        onToggleFreeSelect(selectedStudent.id, next);
                        showToast(
                          `${selectedStudent.name} のステップ自由選択を${next ? '有効' : '無効'}にしました`
                        );
                      }}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                        selectedProgress.freeSelectEnabled ? 'bg-teal-700' : 'bg-neutral-300'
                      }`}
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition ${
                          selectedProgress.freeSelectEnabled ? 'translate-x-4.5' : 'translate-x-1'
                        }`}
                      />
                    </button>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2">
                    <span className="font-semibold text-neutral-700">合格基準</span>
                    <div className="flex items-center gap-1">
                      {[80, 90, 100].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => onUpdatePassThreshold(selectedStudent.id, v)}
                          className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                            threshold === v
                              ? 'bg-neutral-900 text-white'
                              : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-100'
                          }`}
                        >
                          {v}%
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelfStudyBlockTargetIds([selectedStudent.id])}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/80 px-3 py-2 font-bold text-rose-800 transition hover:bg-rose-600 hover:text-white"
                  >
                    <Lock className="h-3.5 w-3.5" />
                    <span>
                      {selectedProgress.selfStudyBlockedRanges?.length
                        ? `自習禁止区間を変更（現在 ${selectedProgress.selfStudyBlockedRanges.length}区間）`
                        : '区間別の自習モード禁止を設定'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingGoal(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-2 font-bold text-teal-800 transition hover:bg-teal-100"
                  >
                    <Target className="h-3.5 w-3.5" />
                    <span>
                      {selectedProgress.studyGoal
                        ? '学習目標（期限・到達STEP）を変更'
                        : '学習目標（期限・到達STEP）を設定'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setEditingProfile(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-neutral-200 bg-white px-3 py-2 font-semibold text-neutral-700 transition hover:border-teal-600 hover:text-teal-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>プロフィール（学年・組・番号）を編集</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* 2. Per-Student Grading, Manual Step Change & Remediation (moved out of main screen!) */}
          {hasStudent && selectedStudent && selectedProgress && currentSummary && (
            <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
              <button
                type="button"
                onClick={() =>
                  setOpenToolSection((prev) => (prev === 'grading' ? 'student' : 'grading'))
                }
                className="flex w-full items-center justify-between bg-slate-50/90 px-3 py-2.5 text-left transition hover:bg-slate-100"
              >
                <div className="flex items-center gap-1.5">
                  {openToolSection === 'grading' ? (
                    <ChevronDown className="h-4 w-4 text-slate-500" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-slate-500" />
                  )}
                  <span className="text-xs font-bold text-slate-900">
                    対面採点・ステップ変更・戻り学習
                  </span>
                </div>
              </button>

              {openToolSection === 'grading' && (
                <div className="space-y-4 border-t border-neutral-100 p-3 text-xs">
                  {/* Manual Step Assignment */}
                  <div className="space-y-2">
                    <label className="block font-bold text-neutral-700">
                      ステップ手動変更（全 {ALL_MICRO_STEPS.length}）
                    </label>
                    <select
                      value={selectedStage}
                      onChange={(e) => handleStageChange(e.target.value as StageGroup)}
                      className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs font-semibold text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none"
                    >
                      {STAGE_GROUPS.map((st) => (
                        <option key={st} value={st}>
                          {st} ({MICRO_STEPS_BY_STAGE[st].length})
                        </option>
                      ))}
                    </select>
                    <select
                      value={assignStepId}
                      onChange={(e) => setAssignStepId(e.target.value)}
                      className="w-full rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-2 text-xs font-medium text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none"
                    >
                      {stageSteps.map((step) => {
                        const gIdx = ALL_MICRO_STEPS.findIndex((x) => x.id === step.id);
                        const stuDone = selectedProgress.completedStepIds.some(
                          (cid) => resolveStepId(cid) === step.id
                        );
                        const stuTest = getTestScopeStepIdSet(selectedProgress.testScope).has(
                          step.id
                        );
                        const flags = `${stuTest ? '[TEST] ' : ''}${stuDone ? '✓済 ' : ''}`;
                        return (
                          <option key={step.id} value={step.id}>
                            {flags}S{gIdx + 1} [{step.category}] {step.title}（{step.questionCount}問）
                          </option>
                        );
                      })}
                    </select>
                    <button
                      type="button"
                      onClick={handleAssignStep}
                      className="w-full rounded-lg border border-neutral-900 bg-white px-3 py-1.5 font-bold text-neutral-900 transition hover:bg-neutral-900 hover:text-white"
                    >
                      このステップへ変更する
                    </button>
                  </div>

                  {/* In-person Notebook Grading */}
                  <form
                    onSubmit={handleApprove}
                    className="space-y-2.5 border-t border-neutral-100 pt-3"
                  >
                    <div className="font-bold text-neutral-800">
                      対面ノート採点（STEP {currentSummary.index + 1}）
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-neutral-600">
                      <span>
                        正解数：<strong>{correctCount}</strong> / {currentQuestionCount}問
                      </span>
                      <span className="font-mono font-bold text-teal-800">
                        {accuracyPercent}%
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center rounded-lg border border-neutral-200 bg-neutral-50 p-0.5">
                        <button
                          type="button"
                          onClick={() => setCorrectCount((c) => Math.max(0, c - 1))}
                          className="rounded-md p-1.5 text-neutral-700 hover:bg-white"
                          aria-label="正解数を1減らす"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <input
                          type="number"
                          min={0}
                          max={currentQuestionCount}
                          value={correctCount}
                          onChange={(e) =>
                            setCorrectCount(
                              Math.min(
                                currentQuestionCount,
                                Math.max(0, Number(e.target.value))
                              )
                            )
                          }
                          className="w-10 bg-transparent text-center text-xs font-bold text-neutral-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setCorrectCount((c) =>
                              Math.min(currentQuestionCount, c + 1)
                            )
                          }
                          className="rounded-md p-1.5 text-neutral-700 hover:bg-white"
                          aria-label="正解数を1増やす"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {[
                          { label: '満点', val: currentQuestionCount },
                          { label: '-1', val: Math.max(0, currentQuestionCount - 1) },
                          { label: '-2', val: Math.max(0, currentQuestionCount - 2) },
                        ].map((preset) => (
                          <button
                            key={preset.label}
                            type="button"
                            onClick={() => setCorrectCount(preset.val)}
                            className={`rounded-md border px-2 py-1 text-[10px] font-bold transition ${
                              correctCount === preset.val
                                ? 'border-neutral-900 bg-neutral-900 text-white'
                                : 'border-neutral-200 bg-white text-neutral-600 hover:bg-neutral-50'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                    <button
                      type="submit"
                      className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-bold text-white transition hover:bg-teal-800"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>
                        {accuracyPercent >= threshold
                          ? '合格を承認する'
                          : '再挑戦を記録する'}
                      </span>
                    </button>
                  </form>

                  {/* Remediation Links */}
                  {remediationSteps.length > 0 && (
                    <div className="space-y-1.5 border-t border-neutral-100 pt-3">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-bold text-neutral-700">戻り学習（前提単元）</span>
                        <span className="text-[10px] text-neutral-400">
                          {STAGE_TO_KUMON_RANK[currentSummary.stage]}
                        </span>
                      </div>
                      {remediationSteps.map((rem, idx) => (
                        <button
                          key={rem.id}
                          type="button"
                          onClick={() => {
                            onAssignStep(selectedStudent.id, rem.id, {
                              fromTargetStepId: currentSummary.id,
                              lastAccuracy:
                                latestAttemptOnCurrent?.accuracyPercent ?? accuracyPercent,
                            });
                            showToast(
                              `${selectedStudent.name} を戻り学習（${rem.stage}・${rem.title}）に設定しました`
                            );
                          }}
                          className={`flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-[11px] transition ${
                            idx === 0 && isCurrentlyFailing
                              ? 'border-amber-400 bg-amber-50/70 hover:bg-amber-50'
                              : 'border-neutral-200 bg-neutral-50/60 hover:border-amber-300'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-[10px] font-bold text-amber-800">
                              {rem.stage}（S{rem.index + 1}）
                            </div>
                            <div className="truncate font-semibold text-neutral-800">
                              {rem.title}
                            </div>
                          </div>
                          <CornerUpLeft className="h-3.5 w-3.5 shrink-0 text-amber-800" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* 3. Bulk Settings for All Students */}
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <button
              type="button"
              onClick={() =>
                setOpenToolSection((prev) => (prev === 'bulk' ? 'system' : 'bulk'))
              }
              className="flex w-full items-center justify-between bg-slate-50/90 px-3 py-2.5 text-left transition hover:bg-slate-100"
            >
              <div className="flex items-center gap-1.5">
                {openToolSection === 'bulk' ? (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
                <span className="text-xs font-bold text-slate-900">全生徒の一括設定</span>
              </div>
              <Settings className="h-3.5 w-3.5 text-slate-400" />
            </button>

            {openToolSection === 'bulk' && (
              <div className="space-y-2 border-t border-neutral-100 p-3 text-xs">
                <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2">
                  <span className="font-semibold text-neutral-700">自習モード</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleSelfStudy(true);
                        showToast('全員の自習モードを有効にしました');
                      }}
                      className="rounded-md bg-blue-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-blue-700"
                    >
                      ON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleSelfStudy(false);
                        showToast('全員を通常モードに戻しました');
                      }}
                      className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-100"
                    >
                      OFF
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between rounded-lg bg-neutral-50 px-3 py-2">
                  <span className="font-semibold text-neutral-700">ステップ自由選択</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleFreeSelect(true);
                        showToast('全員のステップ自由選択を有効にしました');
                      }}
                      className="rounded-md bg-teal-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-teal-800"
                    >
                      ON
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onBulkToggleFreeSelect(false);
                        showToast('全員のステップ自由選択を無効にしました');
                      }}
                      className="rounded-md border border-neutral-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-100"
                    >
                      OFF
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setTestScopeTargetIds(classScopedStudents.map((s) => s.id))
                  }
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-2 text-xs font-bold text-white shadow-2xs transition hover:bg-indigo-700"
                >
                  <FlaskConical className="h-3.5 w-3.5" />
                  <span>クラス別テスト範囲を設定・解除</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setSelfStudyBlockTargetIds(classScopedStudents.map((s) => s.id))
                  }
                  className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-800 shadow-2xs transition hover:bg-rose-600 hover:text-white"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>区間別の自習モード禁止を設定・解除</span>
                </button>
              </div>
            )}
          </div>

          {/* 4. Secondary Views & Data Maintenance Tools */}
          <div className="overflow-hidden rounded-xl border border-neutral-200 bg-white">
            <button
              type="button"
              onClick={() =>
                setOpenToolSection((prev) => (prev === 'system' ? 'bulk' : 'system'))
              }
              className="flex w-full items-center justify-between bg-slate-50/90 px-3 py-2.5 text-left transition hover:bg-slate-100"
            >
              <div className="flex items-center gap-1.5">
                {openToolSection === 'system' ? (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                )}
                <span className="text-xs font-bold text-slate-900">運用・データ管理</span>
              </div>
              {openFeedbackCount > 0 && (
                <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                  {openFeedbackCount}
                </span>
              )}
            </button>

            {openToolSection === 'system' && (
              <div className="space-y-2 border-t border-neutral-100 p-3 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMainView('feedback');
                    if (!isToolsPinned) setIsToolsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 font-semibold transition ${
                    mainView === 'feedback'
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <MessageSquare className="h-3.5 w-3.5 text-teal-700" />
                    要望・自動修正履歴
                  </span>
                  <span className="font-mono text-[11px] font-bold text-neutral-500">
                    {openFeedbackCount > 0 ? `未${openFeedbackCount}` : feedbackItems.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setMainView('variants');
                    if (!isToolsPinned) setIsToolsOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg border px-3 py-2 font-semibold transition ${
                    mainView === 'variants'
                      ? 'border-teal-700 bg-teal-50 text-teal-900'
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-3.5 w-3.5 text-teal-700" />
                    共有類題バンク
                  </span>
                  <span className="font-mono text-[11px] font-bold text-neutral-500">
                    {variantPool.length}
                  </span>
                </button>

                {/* Compact Export Row */}
                <div className="grid grid-cols-3 gap-1.5 pt-1">
                  <button
                    type="button"
                    onClick={handleExportLogs}
                    className="flex flex-col items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-2 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-100"
                    title="学習ログをJSON出力"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>学習ログ</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportFeedbacks}
                    className="flex flex-col items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-2 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-100"
                    title="生徒要望をJSON出力"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>要望一覧</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportVariants}
                    className="flex flex-col items-center gap-1 rounded-lg border border-neutral-200 bg-neutral-50 px-2 py-2 text-[10px] font-semibold text-neutral-700 hover:bg-neutral-100"
                    title="共有類題をJSON出力"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>類題バンク</span>
                  </button>
                </div>

                <div className="border-t border-neutral-100 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowDateCleanup(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs font-bold text-rose-700 transition hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>日付別の実験データを整理</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  };

  const leftPinnedActive = isRosterOpen && isRosterPinned;
  const rightPinnedActive = isToolsOpen && isToolsPinned;

  return (
    <div className="mx-auto max-w-[1440px] px-4 py-5 pb-16 sm:px-6 lg:px-10">
      {/* Persistent Always-Visible Left-Edge Floating Roster Handle */}
      {!isRosterOpen && (
        <>
          <button
            type="button"
            onClick={() => setIsRosterOpen(true)}
            className="fixed top-1/2 left-0 z-30 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-r-2xl border border-l-0 border-teal-700/20 bg-teal-700 px-2 py-3.5 text-white shadow-lg transition hover:bg-teal-800 hover:pl-2.5 sm:flex"
            title="生徒名簿サイドバーを開く"
            aria-label="生徒名簿サイドバーを開く"
          >
            <Users className="h-4 w-4" />
            <span
              className="text-[11px] font-bold tracking-widest"
              style={{ writingMode: 'vertical-rl' }}
            >
              生徒名簿
            </span>
            <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px] font-bold">
              {students.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsRosterOpen(true)}
            className="fixed bottom-5 left-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3.5 py-2.5 text-xs font-bold text-white shadow-xl transition hover:bg-teal-800 sm:hidden"
            aria-label="生徒名簿を開く"
          >
            <PanelLeft className="h-4 w-4" />
            <span>名簿({students.length})</span>
          </button>
        </>
      )}

      {/* Persistent Always-Visible Right-Edge Floating Tools & Settings Handle */}
      {!isToolsOpen && (
        <>
          <button
            type="button"
            onClick={() => setIsToolsOpen(true)}
            className="fixed top-1/2 right-0 z-30 hidden -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-2xl border border-r-0 border-neutral-800/20 bg-neutral-800 px-2 py-3.5 text-white shadow-lg transition hover:bg-neutral-900 hover:pr-2.5 sm:flex"
            title="管理・設定サイドバーを開く"
            aria-label="管理・設定サイドバーを開く"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span
              className="text-[11px] font-bold tracking-widest"
              style={{ writingMode: 'vertical-rl' }}
            >
              管理設定
            </span>
            {openFeedbackCount > 0 && (
              <span className="rounded-full bg-amber-500 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
                {openFeedbackCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsToolsOpen(true)}
            className="fixed right-4 bottom-5 z-30 inline-flex items-center gap-1.5 rounded-full bg-neutral-900 px-3.5 py-2.5 text-xs font-bold text-white shadow-xl transition hover:bg-neutral-800 sm:hidden"
            aria-label="管理・設定を開く"
          >
            <PanelRight className="h-4 w-4" />
            <span>管理設定</span>
          </button>
        </>
      )}

      {/* Whisper-Thin Workspace Bar (No heavy duplicate header, no pre-selected student!) */}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2.5">
        {mainView === 'overview' ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto py-0.5">
            <button
              type="button"
              onClick={() => setSelectedClassKey('ALL')}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold transition ${
                selectedClassKey === 'ALL'
                  ? 'bg-neutral-900 text-white shadow-2xs'
                  : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-50'
              }`}
            >
              全クラス（{students.length}）
            </button>
            {classTabs.map((ct) => (
              <button
                key={ct.label}
                type="button"
                onClick={() => setSelectedClassKey(ct.label)}
                className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                  selectedClassKey === ct.label
                    ? 'bg-teal-700 text-white shadow-2xs'
                    : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-teal-50 hover:text-teal-900'
                }`}
              >
                {ct.label}（{ct.count}）
              </button>
            ))}
            {teacherGroups.length > 0 && (
              <span className="mx-0.5 h-4 w-px shrink-0 bg-neutral-200" aria-hidden="true" />
            )}
            {teacherGroups.map((grp) => {
              const gKey = `GROUP:${grp.id}`;
              const active = selectedClassKey === gKey;
              const theme = getGroupColorTheme(grp.color);
              const memberCnt = (grp.memberStudentIds ?? []).filter((id) =>
                students.some((s) => s.id === id)
              ).length;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => setSelectedClassKey(gKey)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? theme.tabActive
                      : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
                  }`}
                  title={`担当：${grp.teacherName}${grp.subjectLabel ? `・${grp.subjectLabel}` : ''}`}
                >
                  <span
                    className={`h-2 w-2 shrink-0 rounded-full ${
                      active ? 'bg-white' : theme.dot
                    }`}
                  />
                  <span>{grp.name}</span>
                  <span className="font-mono text-[10px] opacity-80">({memberCnt})</span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setMainView('overview');
                setSelectedStudentId('');
                setOpenToolSection('bulk');
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 ring-1 ring-neutral-200 transition hover:bg-neutral-900 hover:text-white hover:ring-neutral-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>全体ダッシュボードへ</span>
            </button>
            <span className="text-xs font-semibold text-neutral-400">
              {mainView === 'student' && selectedStudent
                ? `/ ${selectedStudent.name}`
                : mainView === 'feedback'
                ? '/ 要望・自動修正通知'
                : '/ 共有類題バンク'}
            </span>
          </div>
        )}

        {/* Compact Sidebar Toggle Icons + Pending First-Login Review Reopen Badge */}
        <div className="flex shrink-0 items-center gap-1.5">
          {pendingFirstLoginStudents.length > 0 && firstLoginModalDismissed && (
            <button
              type="button"
              onClick={() => setFirstLoginModalDismissed(false)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-black text-amber-900 shadow-2xs transition hover:bg-amber-100"
              title="初回ログインした生徒の自由選択権限を確認する"
            >
              <UserCheck className="h-3.5 w-3.5 text-amber-700" />
              <span>初回確認 ({pendingFirstLoginStudents.length})</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setGroupManagerState({ open: true })}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-800 transition hover:bg-slate-900 hover:text-white"
            title="新しいグループを作成・振り分け・色分け課題を設定する（生徒は複数グループ所属OK）"
          >
            <FolderKanban className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">グループ</span>
            {teacherGroups.length > 0 && (
              <span className="rounded-full bg-slate-100 px-1.5 py-0.2 font-mono text-[10px] font-black text-slate-700">
                {teacherGroups.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              setTestScopeTargetIds(classScopedStudents.map((s) => s.id))
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-bold text-indigo-900 transition hover:bg-indigo-600 hover:text-white"
            title="クラス単位・複数範囲（数学Ⅰ＋数学Aなど）でテスト範囲を設定・解除"
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">テスト範囲</span>
          </button>

          <button
            type="button"
            onClick={() => setProgressMatrixOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-xs font-bold text-teal-900 transition hover:bg-teal-700 hover:text-white"
            title="クラス×テスト範囲の〇△未マトリクス表とExcel対応CSVを出力"
          >
            <Table2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">進捗表・CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setIsRosterOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
              isRosterOpen
                ? 'bg-teal-700 text-white shadow-2xs'
                : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-teal-50 hover:text-teal-900'
            }`}
            title={isRosterOpen ? '生徒名簿を閉じる' : '生徒名簿を開く'}
            aria-label="生徒名簿"
          >
            {isRosterOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeft className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">名簿</span>
          </button>

          <button
            type="button"
            onClick={() => setIsToolsOpen((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
              isToolsOpen
                ? 'bg-neutral-900 text-white shadow-2xs'
                : 'bg-white text-neutral-700 ring-1 ring-neutral-200 hover:bg-neutral-100'
            }`}
            title={isToolsOpen ? '管理・設定パネルを閉じる' : '管理・設定パネルを開く'}
            aria-label="管理・設定パネル"
          >
            {isToolsOpen ? (
              <PanelRightClose className="h-4 w-4" />
            ) : (
              <PanelRight className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">管理</span>
          </button>
        </div>
      </div>

      {/* Main Layout: Optional Pinned Left Roster (wider for inline toggles) + Main Canvas + Optional Pinned Right Tools */}
      <div
        className={`grid items-start gap-5 ${
          leftPinnedActive && rightPinnedActive
            ? 'lg:grid-cols-[400px_1fr] xl:grid-cols-[390px_1fr_300px]'
            : leftPinnedActive
            ? 'lg:grid-cols-[420px_1fr]'
            : rightPinnedActive
            ? 'xl:grid-cols-[1fr_320px]'
            : 'grid-cols-1'
        }`}
      >
        {leftPinnedActive && (
          <aside className="sticky top-4 hidden max-h-[84vh] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs lg:flex lg:flex-col">
            {renderRosterContent()}
          </aside>
        )}

        <main className="min-w-0">
          {/* VIEW 1: Executive Overview Dashboard (Default Landing View) */}
          {mainView === 'overview' && (
            <TeacherOverviewDashboard
              students={classScopedStudents}
              progressStore={progressStore}
              selectedClassKey={
                selectedCustomGroup ? selectedCustomGroup.name : selectedClassKey
              }
              recentActivities={scopedRecentActivities}
              onSelectStudent={handleSelectStudent}
              onStartGrading={(studentId) => setGradingStudentId(studentId)}
              onOpenRoster={() => setIsRosterOpen(true)}
              onToggleFollowUpAck={(studentId, acknowledged) => {
                onToggleFollowUpAck(studentId, acknowledged);
                const stu = students.find((s) => s.id === studentId);
                showToast(
                  acknowledged
                    ? `${stu?.name ?? '生徒'}を確認済み（現状維持OK）にしました`
                    : `${stu?.name ?? '生徒'}の確認済みを解除しました`
                );
              }}
            />
          )}

          {/* VIEW 2: Individual Student Analytics (Ultra-clean identity bar; all switches & grading cleanly in Right Sidebar) */}
          {mainView === 'student' && (
            <div className="space-y-5">
              {!selectedStudent || !selectedProgress || !currentSummary ? (
                <div className="rounded-2xl border border-neutral-200 bg-white py-16 text-center">
                  <p className="text-xs text-neutral-400">
                    左端の「生徒名簿」から確認したい生徒を選択してください。
                  </p>
                  <button
                    type="button"
                    onClick={() => setIsRosterOpen(true)}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800"
                  >
                    <Users className="h-3.5 w-3.5" />
                    <span>生徒名簿を開く</span>
                  </button>
                </div>
              ) : (() => {
                const stuRank = computeStudentRank(selectedProgress);
                const stuPortrait = computeStepPortrait(selectedProgress.completedStepIds.length);
                const stuGoalPace = computeGoalPace(selectedProgress);
                const stuTestProg = getTestScopeProgress(selectedProgress);
                const stuAcked = isFollowUpAckActive(selectedProgress);
                return (
                  <>
                    {/* Sleek Minimal Student Identity Bar */}
                    <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-neutral-200/90 bg-white px-4 py-3.5 shadow-2xs">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h1 className="text-base font-bold text-neutral-950 sm:text-lg">
                              {selectedStudent.name}
                            </h1>
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {selectedStudent.classLabel}
                            </span>
                            <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-mono text-[10px] font-bold text-indigo-800">
                              Rank {stuRank.rank}・{stuRank.tier.nameJa} ({stuRank.completionPct.toFixed(1)}%)
                            </span>
                            <span className="rounded-full bg-amber-50 px-2 py-0.5 font-mono text-[10px] font-bold text-amber-800">
                              {stuPortrait.border.nameJa}
                              {stuPortrait.stars > 0 ? ` ★${stuPortrait.stars}` : ''}
                            </span>
                          </div>
                          <p className="mt-0.5 text-[11px] text-neutral-500">
                            現在：
                            <strong className="font-mono text-teal-800">
                              STEP {currentSummary.index + 1}
                            </strong>{' '}
                            / {ALL_MICRO_STEPS.length}（{currentSummary.stage}・
                            {currentSummary.title}）
                          </p>
                          {stuGoalPace && (
                            <p className="mt-1 inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-teal-50/80 px-2 py-0.5 text-[11px] font-semibold text-teal-900">
                              <Target className="h-3 w-3 text-teal-700" />
                              <span>
                                目標：{formatGoalDateJa(stuGoalPace.goal.targetDate)} までに{' '}
                                {stuGoalPace.isMultiRange
                                  ? stuGoalPace.rangeBreakdown
                                      .map(
                                        (r) =>
                                          `${r.label}(S${r.startStepNumber}〜${r.endStepNumber})`
                                      )
                                      .join('＋')
                                  : `STEP ${stuGoalPace.targetStepNumber}`}
                                {stuGoalPace.isGoalAchieved
                                  ? '（達成済！）'
                                  : stuGoalPace.isTodayGoalMet
                                  ? `（1日${stuGoalPace.dailyQuota}S・今日ノルマ達成）`
                                  : `（1日${stuGoalPace.dailyQuota}S・今日残り${stuGoalPace.todayRemainingSteps}S）`}
                              </span>
                            </p>
                          )}
                          {selectedProgress.testScope && stuTestProg && (
                            <p className="mt-1 ml-1 inline-flex flex-wrap items-center gap-1.5 rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-950">
                              <FlaskConical className="h-3 w-3 text-indigo-600" />
                              <span>
                                TEST「{selectedProgress.testScope.title}」：
                                {selectedProgress.testScope.ranges
                                  .map((r) => {
                                    const s = summarizeStepRange(r);
                                    return `${s.label}(S${s.startStepNumber}〜${s.endStepNumber})`;
                                  })
                                  .join('＋')}
                                （{stuTestProg.completed}/{stuTestProg.total}完了）
                              </span>
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Compact Icon Actions */}
                      <div className="flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setGradingStudentId(selectedStudent.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-1.5 text-xs font-black text-white shadow-xs transition hover:bg-rose-700"
                          title="この生徒が取り組んでいるステップの解答を表示して〇付け・結果送信を行う"
                        >
                          <ClipboardCheck className="h-3.5 w-3.5" />
                          <span>〇付けを開始</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onToggleFollowUpAck(selectedStudent.id, !stuAcked);
                            showToast(
                              !stuAcked
                                ? `${selectedStudent.name}を確認済み（レベル維持OK）にしました`
                                : `${selectedStudent.name}の確認済みを解除しました`
                            );
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold transition ${
                            stuAcked
                              ? 'border-emerald-300 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                              : 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-500 hover:text-white'
                          }`}
                          title={
                            stuAcked
                              ? 'クリックで確認済み状態を解除'
                              : 'レベルを戻さずこのまま様子見でOKとして「要フォロー」から外す'
                          }
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>{stuAcked ? '確認済み（維持OK）' : '確認済みにする（維持OK）'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTestScopeTargetIds([selectedStudent.id])}
                          className="rounded-lg border border-indigo-200 bg-indigo-50 p-2 text-indigo-700 transition hover:bg-indigo-600 hover:text-white"
                          title="この生徒のテスト範囲を設定・解除"
                          aria-label="テスト範囲設定"
                        >
                          <FlaskConical className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingGoal(true)}
                          className="rounded-lg border border-neutral-200 bg-white p-2 text-teal-700 transition hover:border-teal-600 hover:bg-teal-50"
                          title="この生徒の学習目標（期限・到達STEP）を設定・変更"
                          aria-label="学習目標設定"
                        >
                          <Target className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProfile(true)}
                          className="rounded-lg border border-neutral-200 bg-white p-2 text-neutral-600 transition hover:border-teal-600 hover:text-teal-800"
                          title="プロフィール（学年・組・番号）を編集"
                          aria-label="プロフィール編集"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setOpenToolSection('grading');
                            setIsToolsOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3 py-1.5 text-xs font-bold text-neutral-700 transition hover:border-neutral-900 hover:bg-neutral-900 hover:text-white"
                          title="右サイドバーで採点・ステップ変更・モード設定を開く"
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" />
                          <span>個別設定・採点</span>
                        </button>
                      </div>
                    </section>

                    {/* Default Primary Student Data View: Accuracy Graphs & Academic Growth Metrics */}
                    <StudentAnalyticsPanel
                      student={selectedStudent}
                      progress={selectedProgress}
                      onExportLogs={handleExportLogs}
                      onAssignRemediation={(remStepId, meta) => {
                        const remSum = getStepSummary(remStepId);
                        onAssignStep(selectedStudent.id, remStepId, meta);
                        showToast(
                          `${selectedStudent.name} を戻り学習（${remSum.stage}・${remSum.title}）に設定しました`
                        );
                      }}
                    />
                  </>
                );
              })()}
            </div>
          )}

          {/* VIEW 3: Feedback & Auto-Fix Changelog */}
          {mainView === 'feedback' && (
            <section className="space-y-5 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold text-neutral-900">
                    生徒からのご意見・要望一覧（{feedbackItems.length}件）
                  </h1>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    未対応 {openFeedbackCount}件 ・ 良い要望は「これを実装する」から先生の追加コメント付きで Antigravity 実装キューへ送れます
                  </p>
                  <p className="mt-1 inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-[11px] font-semibold text-indigo-900">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-600" />
                    <span>
                      実装方式：
                      <strong>Antigravity 実装キュー連携</strong>
                      （定期オートメーション巡回 ＋ チャット即実行 ／ Flash による自動書き換えは停止済み）
                    </span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={feedbackLoading}
                    onClick={reloadFeedbacks}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
                  >
                    <span>{feedbackLoading ? '読込中...' : '最新を取得'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportFeedbacks}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>JSON出力</span>
                  </button>
                </div>
              </div>

              {feedbackItems.length === 0 ? (
                <p className="py-12 text-center text-xs text-neutral-400">
                  まだご意見・要望は届いていません。
                </p>
              ) : (
                <div className="space-y-3">
                  {feedbackItems.map((fb) => {
                    const isResolved = fb.status === 'resolved';
                    const isPanelOpen = implementPanelId === fb.id;
                    const isSubmitting = implementLoadingId === fb.id;
                    const draftComment = implementComments[fb.id] ?? '';
                    const senderLabel =
                      studentNameById.get(fb.userId) ||
                      (fb.userRole === 'teacher' ? '教員' : `生徒 (${fb.userId.slice(0, 6)})`);
                    const dateText = fb.createdAt
                      ? new Date(fb.createdAt).toLocaleString('ja-JP', {
                          year: 'numeric',
                          month: 'numeric',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })
                      : '';
                    return (
                      <div
                        key={fb.id}
                        className={`rounded-xl border p-4 text-xs transition ${
                          isResolved
                            ? 'border-neutral-200 bg-neutral-50/70 opacity-75'
                            : 'border-teal-200/90 bg-white shadow-2xs'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-md bg-teal-50 px-2 py-0.5 text-[11px] font-bold text-teal-800">
                              {fb.category}
                            </span>
                            {fb.aiTriage && (
                              <span
                                className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                  fb.aiTriage.decision === 'adopted'
                                    ? 'bg-amber-100 text-amber-900'
                                    : fb.aiTriage.decision === 'pending_corroboration'
                                    ? 'bg-sky-100 text-sky-900'
                                    : 'bg-neutral-200 text-neutral-700'
                                }`}
                              >
                                AI判定: {fb.aiTriage.decision} ({fb.aiTriage.priority})
                              </span>
                            )}
                            {fb.implementRequest && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-indigo-600 px-2 py-0.5 text-[10px] font-black text-white">
                                <Rocket className="h-3 w-3" />
                                実装リクエスト済
                              </span>
                            )}
                            <span className="font-semibold text-neutral-700">{senderLabel}</span>
                            {fb.stepTitle && (
                              <span className="text-neutral-400">・{fb.stepTitle}</span>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-mono text-[11px] text-neutral-400">
                              {dateText}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setImplementPanelId((prev) => (prev === fb.id ? null : fb.id))
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                isPanelOpen
                                  ? 'bg-indigo-700 text-white'
                                  : 'border border-indigo-300 bg-indigo-50 text-indigo-800 hover:bg-indigo-600 hover:text-white'
                              }`}
                            >
                              <Rocket className="h-3 w-3" />
                              <span>{fb.implementRequest ? '追加指示で再実装' : 'これを実装する'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const nextStatus: 'open' | 'resolved' = isResolved
                                  ? 'open'
                                  : 'resolved';
                                setFeedbackItems((prev) =>
                                  prev.map((item) =>
                                    item.id === fb.id ? { ...item, status: nextStatus } : item
                                  )
                                );
                                await updateAppFeedbackStatus(fb, nextStatus);
                                showToast(
                                  isResolved ? '未対応に戻しました' : '対応済みにしました'
                                );
                              }}
                              className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                                isResolved
                                  ? 'border border-neutral-300 bg-white text-neutral-600 hover:bg-neutral-100'
                                  : 'bg-teal-700 text-white hover:bg-teal-800'
                              }`}
                            >
                              {isResolved ? '対応済（戻す）' : '対応済みにする'}
                            </button>
                          </div>
                        </div>

                        <p className="mt-2.5 whitespace-pre-wrap text-sm leading-relaxed font-medium text-neutral-900">
                          {fb.message}
                        </p>

                        {fb.screenshotDataUrl && (
                          <div className="mt-3">
                            <button
                              type="button"
                              onClick={() => setZoomedScreenshot(fb.screenshotDataUrl || null)}
                              className="group relative inline-block overflow-hidden rounded-lg border border-neutral-200 bg-neutral-50 transition hover:border-teal-500"
                              title="クリックして拡大表示"
                            >
                              <img
                                src={fb.screenshotDataUrl}
                                alt="生徒が添付したスクリーンショット"
                                className="max-h-48 max-w-full object-contain"
                              />
                              <span className="absolute right-2 bottom-2 rounded bg-neutral-900/75 px-2 py-0.5 text-[10px] font-bold text-white opacity-90 group-hover:bg-teal-700">
                                クリックで拡大
                              </span>
                            </button>
                          </div>
                        )}

                        {fb.aiTriage?.visualSummary && (
                          <p className="mt-2 rounded-lg bg-teal-50 px-3 py-1.5 text-[11px] text-teal-900">
                            スクショ画像AI解析: {fb.aiTriage.visualSummary}
                          </p>
                        )}

                        {fb.aiTriage?.reason && (
                          <p className="mt-2 rounded-lg bg-neutral-100 px-3 py-1.5 text-[11px] text-neutral-600">
                            AIトリアージ理由: {fb.aiTriage.reason}
                          </p>
                        )}

                        {/* 送信済みの実装リクエスト履歴 */}
                        {fb.implementRequest && (
                          <div className="mt-2.5 rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-[11px] text-indigo-950">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="inline-flex items-center gap-1 font-black">
                                <Rocket className="h-3.5 w-3.5 text-indigo-600" />
                                AI自動実装リクエスト済（{fb.implementRequest.requestedBy}・
                                {new Date(fb.implementRequest.requestedAt).toLocaleString('ja-JP')}）
                              </span>
                              {fb.implementRequest.issueUrl && (
                                <a
                                  href={fb.implementRequest.issueUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-mono font-bold text-indigo-700 hover:underline"
                                >
                                  <span>Issue #{fb.implementRequest.issueNumber || '詳細'}</span>
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                            {fb.implementRequest.teacherComment && (
                              <p className="mt-1 whitespace-pre-wrap text-indigo-900">
                                <strong>先生の追加指示：</strong>
                                {fb.implementRequest.teacherComment}
                              </p>
                            )}
                          </div>
                        )}

                        {/* 先生の追加コメント＆「これを実装する」実行パネル */}
                        {isPanelOpen && (
                          <div className="mt-3 space-y-2.5 rounded-xl border-2 border-indigo-200 bg-indigo-50/60 p-3.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label className="text-xs font-black text-indigo-950">
                                先生からの追加要望・実装指示（任意）
                              </label>
                              <span className="text-[10px] font-bold text-indigo-700">
                                担当：Antigravity（定期巡回＋チャット即実行）
                              </span>
                            </div>
                            <textarea
                              rows={3}
                              maxLength={2000}
                              value={draftComment}
                              onChange={(e) =>
                                setImplementComments((prev) => ({
                                  ...prev,
                                  [fb.id]: e.target.value,
                                }))
                              }
                              placeholder="例：生徒の要望に加えて、匿名ランキングはクラス内のみ表示にして、ON/OFFできる設定にしてください。"
                              className="w-full rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-indigo-600 focus:outline-none"
                            />
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] text-indigo-900/80">
                                送信すると Antigravity 実装キュー（GitHub Issue）に登録され、定期巡回またはチャットの一言で実装＆本番デプロイします
                              </span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  disabled={isSubmitting}
                                  onClick={() => setImplementPanelId(null)}
                                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-40"
                                >
                                  キャンセル
                                </button>
                                <button
                                  type="button"
                                  disabled={isSubmitting}
                                  onClick={() => void handleTriggerImplement(fb)}
                                  className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-[11px] font-black text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
                                >
                                  {isSubmitting ? (
                                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                  ) : (
                                    <Rocket className="h-3.5 w-3.5" />
                                  )}
                                  <span>
                                    {isSubmitting
                                      ? 'キューへ登録中...'
                                      : 'Antigravity 実装キューに登録する'}
                                  </span>
                                </button>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="border-t border-neutral-200 pt-6">
                <h2 className="text-sm font-bold text-neutral-900">
                  自動修正・自動デプロイ変更履歴（{autoFixLogs.length}件）
                </h2>
                <p className="mt-0.5 text-xs text-neutral-500">
                  生徒報告や先生の実装指示をもとにAIが自動実装し、全{ALL_MICRO_STEPS.length}ステップ監査＆ビルド検証を通過して本番反映された変更点です。
                </p>

                {autoFixLogs.length === 0 ? (
                  <p className="mt-3 text-xs text-neutral-400">
                    まだ自動修正の履歴はありません。
                  </p>
                ) : (
                  <div className="mt-3 space-y-2.5">
                    {autoFixLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 text-xs"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-emerald-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              自動デプロイ済
                            </span>
                            {log.model && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-indigo-800">
                                {log.model}
                              </span>
                            )}
                            {log.stepTitle && (
                              <span className="font-semibold text-neutral-700">
                                {log.stepTitle}
                              </span>
                            )}
                            {log.issueNumber && (
                              <span className="font-mono text-[11px] text-neutral-500">
                                Issue #{log.issueNumber}
                              </span>
                            )}
                          </div>
                          <span className="font-mono text-[11px] text-neutral-400">
                            {new Date(log.appliedAt).toLocaleString('ja-JP')}
                          </span>
                        </div>
                        <p className="mt-1.5 font-semibold text-neutral-900">{log.summary}</p>
                        {log.reportExcerpt && (
                          <p className="mt-1 text-[11px] text-neutral-600">
                            きっかけの報告: {log.reportExcerpt}
                          </p>
                        )}
                        {log.teacherComment && (
                          <p className="mt-1 text-[11px] text-indigo-800">
                            先生の追加指示: {log.teacherComment}
                          </p>
                        )}
                        {log.filesChanged && log.filesChanged.length > 0 && (
                          <p className="mt-1 font-mono text-[10px] text-neutral-500">
                            変更ファイル: {log.filesChanged.join(', ')}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* VIEW 4: Shared Variant Bank */}
          {mainView === 'variants' && (
            <section className="space-y-4 rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
                <div>
                  <h1 className="text-lg font-bold text-neutral-900">
                    共有類題バンク（{variantPool.length}件）
                  </h1>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    生成された類題は保存され、別生徒の再挑戦時にも自動再利用されます。
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  {onLoadSharedVariants && (
                    <button
                      type="button"
                      disabled={variantsLoading}
                      onClick={() => {
                        setVariantsLoading(true);
                        void onLoadSharedVariants().finally(() => setVariantsLoading(false));
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
                    >
                      <span>{variantsLoading ? '読込中...' : '最新を取得'}</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={handleExportVariants}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                  >
                    <Download className="h-3.5 w-3.5" />
                    <span>JSON出力</span>
                  </button>
                </div>
              </div>

              <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                {variantPool.length === 0 ? (
                  <p className="px-4 py-8 text-center text-xs text-neutral-400">
                    まだ類題は生成されていません。
                  </p>
                ) : (
                  variantPool.map((v) => {
                    const s = getStepSummary(v.stepId);
                    return (
                      <div
                        key={v.id}
                        className="flex items-center justify-between px-4 py-3 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-neutral-900">{s.title}</span>
                          <span className="ml-2 text-neutral-400">
                            {v.stepId.startsWith('P1-') || v.stepId.startsWith('PA-')
                              ? v.variantNumber === 1
                                ? `初回セット（全${v.questionCount}問）`
                                : `再挑戦 #${v.variantNumber - 1}（全${v.questionCount}問）`
                              : `類題 ${v.variantNumber}（全${v.questionCount}問）`}
                          </span>
                        </div>
                        <span className="text-[11px] text-neutral-500">
                          {v.createdBy === 'gemini' ? 'AI生成' : '自動生成'}
                        </span>
                      </div>
                    );
                  })
                )}
              </div>
            </section>
          )}
        </main>

        {rightPinnedActive && (
          <aside className="sticky top-4 hidden max-h-[84vh] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs xl:flex xl:flex-col">
            {renderRightToolsContent()}
          </aside>
        )}
      </div>

      {/* Left Slide-Over Drawer for Student Roster (wider for checkboxes + direct mode toggles) */}
      {isRosterOpen && !isRosterPinned && (
        <div
          className="fixed inset-0 z-40 flex bg-neutral-950/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="生徒名簿サイドバー"
          onClick={() => setIsRosterOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-[480px] flex-col border-r border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderRosterContent()}
          </aside>
        </div>
      )}

      {isRosterOpen && isRosterPinned && (
        <div
          className="fixed inset-0 z-40 flex bg-neutral-950/35 backdrop-blur-[1px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="生徒名簿サイドバー"
          onClick={() => setIsRosterOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-[480px] flex-col border-r border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderRosterContent()}
          </aside>
        </div>
      )}

      {/* Right Slide-Over Drawer for Tools & Settings */}
      {isToolsOpen && !isToolsPinned && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-neutral-950/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="管理・設定サイドバー"
          onClick={() => setIsToolsOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-[340px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderRightToolsContent()}
          </aside>
        </div>
      )}

      {isToolsOpen && isToolsPinned && (
        <div
          className="fixed inset-0 z-40 flex justify-end bg-neutral-950/35 backdrop-blur-[1px] xl:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="管理・設定サイドバー"
          onClick={() => setIsToolsOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-[340px] flex-col border-l border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderRightToolsContent()}
          </aside>
        </div>
      )}

      {showFirstLoginModal && (
        <FirstLoginReviewModal
          pendingStudents={pendingFirstLoginStudents}
          progressStore={progressStore}
          onApplyDecisions={(decisions) => {
            onResolveFirstLoginFreeSelect(decisions);
            const total = Object.keys(decisions).length;
            const keptOn = Object.values(decisions).filter(Boolean).length;
            const lockedOff = total - keptOn;
            showToast(
              `初回ログイン ${total}名の権限を確定しました（固定 ${lockedOff}名 ／ 自由選択許可 ${keptOn}名）`
            );
          }}
          onDismissForNow={() => setFirstLoginModalDismissed(true)}
        />
      )}

      {showDateCleanup && (
        <DateDataCleanupModal
          students={students}
          progressStore={progressStore}
          onExecutePurge={async (targetDateJst, studentIds) => {
            await onBatchPurgeDateRecords(targetDateJst, studentIds);
            showToast(
              `${targetDateJst} の実験データ（${studentIds.length}名分）を削除し、進捗を再計算しました`
            );
          }}
          onClose={() => setShowDateCleanup(false)}
        />
      )}

      {testScopeTargetIds !== null && (
        <TestScopeModal
          teacherName={teacher.name}
          students={students}
          classGroups={allClassGroups}
          progressStore={progressStore}
          initialStudentIds={testScopeTargetIds}
          onApplyTestScope={(targetIds, scope) => {
            onBulkUpdateTestScope(targetIds, scope);
            showToast(
              scope
                ? `${targetIds.length}名にテスト範囲「${scope.title}」を設定しました`
                : `${targetIds.length}名のテスト範囲を解除しました`
            );
          }}
          onClose={() => setTestScopeTargetIds(null)}
        />
      )}

      {editingGoal && selectedStudent && selectedProgress && (
        <StudyGoalModal
          studentName={selectedStudent.name}
          progress={selectedProgress}
          editorRole="teacher"
          onSave={(goal) => {
            onUpdateStudyGoal(selectedStudent.id, goal);
            showToast(
              goal
                ? `${selectedStudent.name} の学習目標を設定しました`
                : `${selectedStudent.name} の学習目標を解除しました`
            );
          }}
          onClose={() => setEditingGoal(false)}
        />
      )}

      {editingProfile && selectedStudent && (
        <StudentProfileModal
          student={selectedStudent}
          allowNameEdit={true}
          editorRole="teacher"
          onSave={async (updated) => {
            await onUpdateStudentProfile(updated);
            showToast(`${updated.name} のプロフィールを更新しました`);
          }}
          onPromoteToTeacher={async (stu) => {
            await onPromoteStudentToTeacher(stu);
            setSelectedStudentId('');
            setMainView('overview');
            showToast(`${stu.name} を教員アカウントへ昇格しました`);
          }}
          onClose={() => setEditingProfile(false)}
        />
      )}

      {zoomedScreenshot && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="スクリーンショット拡大表示"
          onClick={() => setZoomedScreenshot(null)}
        >
          <div
            className="relative max-h-[92vh] max-w-5xl overflow-auto rounded-2xl bg-white p-3 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setZoomedScreenshot(null)}
              className="absolute top-3 right-3 rounded-full bg-neutral-900/80 p-1.5 text-white hover:bg-neutral-900"
              aria-label="拡大表示を閉じる"
            >
              <X className="h-4 w-4" />
            </button>
            <img
              src={zoomedScreenshot}
              alt="スクリーンショット拡大"
              className="max-h-[85vh] w-auto rounded-lg object-contain"
            />
          </div>
        </div>
      )}

      {selfStudyBlockTargetIds !== null && (
        <SelfStudyBlockRangesModal
          students={students}
          classGroups={allClassGroups}
          progressStore={progressStore}
          initialStudentIds={selfStudyBlockTargetIds}
          onApplyBlockedRanges={(ids, ranges) => {
            onBulkUpdateSelfStudyBlockedRanges(ids, ranges);
            showToast(
              ranges && ranges.length > 0
                ? `${ids.length}名に自習モード禁止区間（${ranges.length}区間）を設定しました`
                : `${ids.length}名の自習モード禁止区間を解除しました`
            );
          }}
          onClose={() => setSelfStudyBlockTargetIds(null)}
        />
      )}

      {groupManagerState.open && (
        <TeacherGroupManagerModal
          teacher={teacher}
          students={students}
          classGroups={allClassGroups}
          groups={teacherGroups}
          preselectedStudentIds={groupManagerState.preselectedIds}
          onSaveGroup={async (grp) => {
            await onSaveTeacherGroup(grp);
            showToast(`グループ「${grp.name}」を保存しました`);
          }}
          onDeleteGroup={async (groupId) => {
            const target = teacherGroups.find((g) => g.id === groupId);
            await onDeleteTeacherGroup(groupId);
            if (selectedClassKey === `GROUP:${groupId}`) {
              setSelectedClassKey('ALL');
            }
            showToast(`グループ「${target?.name || ''}」を削除しました`);
          }}
          onClose={() => setGroupManagerState({ open: false })}
        />
      )}

      {progressMatrixOpen && (
        <TeacherProgressMatrixModal
          students={students}
          progressStore={progressStore}
          initialClassKey={selectedCustomGroup ? 'ALL' : selectedClassKey}
          onSelectStudent={handleSelectStudent}
          onClose={() => setProgressMatrixOpen(false)}
        />
      )}

      {(() => {
        if (!gradingStudentId) return null;
        const targetStudent = students.find((s) => s.id === gradingStudentId);
        const targetProgress = targetStudent ? progressStore[targetStudent.id] : undefined;
        if (!targetStudent || !targetProgress) return null;
        return (
          <TeacherNotebookGradingModal
            student={targetStudent}
            progress={targetProgress}
            teacherGroups={teacherGroups}
            preferredGroupId={selectedCustomGroup?.id ?? null}
            onApproveStep={(
              studentId,
              stepId,
              accPct,
              comment,
              corrCount,
              totalCount,
              variantId
            ) => {
              const res = onApproveStep(
                studentId,
                stepId,
                accPct,
                comment,
                corrCount,
                totalCount,
                variantId
              );
              const sum = getStepSummary(stepId);
              showToast(
                res.passed
                  ? `${targetStudent.name} の STEP ${sum.index + 1} 合格を送信しました（${accPct}%）`
                  : `${targetStudent.name} の STEP ${sum.index + 1} 再挑戦を記録しました（${accPct}%）`
              );
              return res;
            }}
            onAssignStep={(studentId, stepId, remMeta) => {
              const remSum = getStepSummary(stepId);
              onAssignStep(studentId, stepId, remMeta);
              showToast(
                `${targetStudent.name} を戻り学習（${remSum.stage}・S${remSum.index + 1}）に設定しました`
              );
            }}
            onClose={() => setGradingStudentId(null)}
          />
        );
      })()}

      {toast && (
        <div className="fixed right-6 bottom-6 z-40 rounded-lg bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      )}
    </div>
  );
}

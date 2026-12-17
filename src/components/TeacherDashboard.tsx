import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CornerUpLeft,
  Download,
  MessageSquare,
  Minus,
  PanelLeft,
  PanelLeftClose,
  Pencil,
  Pin,
  PinOff,
  Plus,
  RotateCcw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { StudentAnalyticsPanel } from './StudentAnalyticsPanel';
import { StudentProfileModal } from './StudentProfileModal';
import {
  ALL_MICRO_STEPS,
  getRemediationSteps,
  getStepSummary,
  MICRO_STEPS_BY_STAGE,
  STAGE_GROUPS,
  STAGE_TO_KUMON_RANK,
  type StageGroup,
} from '../lib/contentLoader';
import {
  subscribeAppFeedbacks,
  updateAppFeedbackStatus,
  type AppFeedbackRecord,
} from '../lib/firestoreSync';
import { buildFeedbackExportLog, type ProgressMap } from '../lib/store';
import type { UserAccount, VariantProblemSet } from '../types/curriculum';

interface TeacherDashboardProps {
  teacher: UserAccount;
  students: UserAccount[];
  progressStore: ProgressMap;
  variantPool: VariantProblemSet[];
  onApproveStep: (
    studentId: string,
    stepId: string,
    accuracyPercent: number,
    comment?: string,
    correctCount?: number
  ) => { passed: boolean };
  onAssignStep: (
    studentId: string,
    stepId: string,
    remediationMeta?: { fromTargetStepId: string; lastAccuracy: number }
  ) => void;
  onToggleSelfStudy: (studentId: string, enabled: boolean) => void;
  onBulkToggleSelfStudy: (enabled: boolean) => void;
  onToggleFreeSelect: (studentId: string, enabled: boolean) => void;
  onBulkToggleFreeSelect: (enabled: boolean) => void;
  onUpdatePassThreshold: (studentId: string, threshold: number) => void;
  onUpdateStudentProfile: (updated: UserAccount) => Promise<void>;
  onResetDemo: () => void;
}

type TeacherTab = 'grading' | 'variants' | 'feedback';

interface AutoFixLogEntry {
  id: string;
  appliedAt: string;
  issueNumber?: string;
  category?: string;
  stepId?: string;
  stepTitle?: string;
  reportExcerpt?: string;
  rootCause?: string;
  summary: string;
  filesChanged?: string[];
}

interface RecentActivityItem {
  id: string;
  studentId: string;
  studentName: string;
  classGroup: string;
  classLabel: string;
  stepId: string;
  stepNumber: number;
  stepStage: string;
  stepTitle: string;
  passed: boolean;
  accuracyPercent: number;
  correctCount?: number;
  totalCount?: number;
  mode: 'teacher' | 'self-study';
  timestamp: string;
  timeMs: number;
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

function formatRelativeTime(iso: string): string {
  const ms = Date.parse(iso);
  if (Number.isNaN(ms)) return '';
  const diffSec = Math.floor((Date.now() - ms) / 1000);
  if (diffSec < 60) return 'たった今';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}分前`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}時間前`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}日前`;
  return new Date(ms).toLocaleDateString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
  });
}

export function TeacherDashboard({
  students,
  progressStore,
  variantPool,
  onApproveStep,
  onAssignStep,
  onToggleSelfStudy,
  onBulkToggleSelfStudy,
  onToggleFreeSelect,
  onBulkToggleFreeSelect,
  onUpdatePassThreshold,
  onUpdateStudentProfile,
}: TeacherDashboardProps) {
  const [selectedStudentId, setSelectedStudentId] = useState<string>(students[0]?.id ?? '');
  const [activeTab, setActiveTab] = useState<TeacherTab>('grading');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedClassKey, setSelectedClassKey] = useState<string>('ALL');
  const [feedbackItems, setFeedbackItems] = useState<AppFeedbackRecord[]>([]);
  const [autoFixLogs, setAutoFixLogs] = useState<AutoFixLogEntry[]>([]);
  const [zoomedScreenshot, setZoomedScreenshot] = useState<string | null>(null);
  const [editingProfile, setEditingProfile] = useState(false);

  // Collapsible left sidebar roster (hidden by default for an uncluttered workspace)
  const [isRosterOpen, setIsRosterOpen] = useState<boolean>(false);
  const [isRosterPinned, setIsRosterPinned] = useState<boolean>(false);
  // Class-by-class accordion toggle state inside roster (collapsed by default)
  const [expandedClasses, setExpandedClasses] = useState<Record<string, boolean>>({});

  // On-demand student analytics modal (graphs shown when requested)
  const [showAnalyticsModal, setShowAnalyticsModal] = useState<boolean>(false);

  // Recent activity feed controls
  const [activityCollapsed, setActivityCollapsed] = useState<boolean>(false);
  const [activityExpandedList, setActivityExpandedList] = useState<boolean>(false);
  const [activityFilter, setActivityFilter] = useState<'all' | 'passed'>('all');

  useEffect(() => {
    return subscribeAppFeedbacks((items) => {
      setFeedbackItems(items);
    });
  }, []);

  useEffect(() => {
    fetch('/auto-fix-changelog.json')
      .then((r) => (r.ok ? r.json() : []))
      .then((data) => {
        if (Array.isArray(data)) setAutoFixLogs(data as AutoFixLogEntry[]);
      })
      .catch(() => {});
  }, []);

  // Close overlays on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (zoomedScreenshot) {
        setZoomedScreenshot(null);
      } else if (showAnalyticsModal) {
        setShowAnalyticsModal(false);
      } else if (isRosterOpen && !isRosterPinned) {
        setIsRosterOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedScreenshot, showAnalyticsModal, isRosterOpen, isRosterPinned]);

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

  const filteredStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return students.filter((s) => {
      if (selectedClassKey !== 'ALL' && getClassGroupLabel(s) !== selectedClassKey) {
        return false;
      }
      if (!q) return true;
      const hay = `${s.name} ${s.classLabel} ${getClassGroupLabel(s)} ${s.email} ${s.studentNumber ?? ''}番`.toLowerCase();
      return hay.includes(q);
    });
  }, [students, searchQuery, selectedClassKey]);

  const groupedStudents = useMemo(() => {
    const map = new Map<string, { label: string; sortKey: string; members: UserAccount[] }>();
    for (const s of filteredStudents) {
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
  }, [filteredStudents]);

  // Recent learning activity across all students (sorted newest first)
  const recentActivities = useMemo<RecentActivityItem[]>(() => {
    const items: RecentActivityItem[] = [];
    for (const stu of students) {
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
  }, [students, progressStore]);

  const filteredActivities = useMemo(() => {
    return recentActivities.filter((act) => {
      if (selectedClassKey !== 'ALL' && act.classGroup !== selectedClassKey) {
        return false;
      }
      if (activityFilter === 'passed' && !act.passed) {
        return false;
      }
      return true;
    });
  }, [recentActivities, selectedClassKey, activityFilter]);

  const openFeedbackCount = useMemo(
    () => feedbackItems.filter((f) => f.status !== 'resolved').length,
    [feedbackItems]
  );

  const studentNameById = useMemo(
    () => new Map(students.map((s) => [s.id, `${s.name}（${s.classLabel}）`])),
    [students]
  );

  const selectedStudent =
    students.find((s) => s.id === selectedStudentId) ?? filteredStudents[0] ?? students[0];
  const selectedProgress = selectedStudent ? progressStore[selectedStudent.id] : undefined;
  const currentSummary = selectedProgress
    ? getStepSummary(selectedProgress.currentStepId)
    : null;

  const selectedAvgAccuracy = useMemo(() => {
    const apps = selectedProgress?.approvals ?? [];
    if (apps.length === 0) return null;
    return Math.round(apps.reduce((sum, a) => sum + a.accuracyPercent, 0) / apps.length);
  }, [selectedProgress]);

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
  const [comment, setComment] = useState<string>('');
  const [toast, setToast] = useState<string | null>(null);

  const accuracyPercent = Math.round(
    (Math.min(currentQuestionCount, Math.max(0, correctCount)) /
      Math.max(1, currentQuestionCount)) *
      100
  );

  useEffect(() => {
    if (!selectedStudentId && students[0]) {
      setSelectedStudentId(students[0].id);
    }
  }, [selectedStudentId, students]);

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

  const handleSelectStudent = (stuId: string, openAnalytics = false) => {
    setSelectedStudentId(stuId);
    if (activeTab === 'feedback') setActiveTab('grading');
    if (openAnalytics) {
      setShowAnalyticsModal(true);
    }
    if (!isRosterPinned) {
      setIsRosterOpen(false);
    }
  };

  const toggleClassAccordion = (classLabel: string) => {
    setExpandedClasses((prev) => ({
      ...prev,
      [classLabel]: !prev[classLabel],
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
    // Auto-expand when searching or filtering to a single class
    if (searchQuery.trim().length > 0 || selectedClassKey !== 'ALL') {
      return true;
    }
    return Boolean(expandedClasses[classLabel]);
  };

  const handleApprove = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedStudent || !currentSummary) return;
    const { passed } = onApproveStep(
      selectedStudent.id,
      currentSummary.id,
      accuracyPercent,
      comment,
      correctCount
    );
    showToast(
      passed
        ? `合格を承認しました（正答率 ${accuracyPercent}%）`
        : `再挑戦（類題出題）を記録しました（正答率 ${accuracyPercent}%）`
    );
    setComment('');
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

  // Reusable Roster Content (rendered inside slide-over drawer OR pinned sidebar)
  const renderRosterContent = () => (
    <div className="flex h-full flex-col">
      {/* Sidebar Header */}
      <div className="flex items-center justify-between gap-2 border-b border-neutral-200 px-4 py-3.5">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-teal-700" />
          <h2 className="text-sm font-bold text-neutral-900">
            生徒名簿
            <span className="ml-1.5 font-mono text-xs font-semibold text-neutral-500">
              ({filteredStudents.length}/{students.length})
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

      {/* Search + Class Filter + Expand/Collapse All */}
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

        <div className="flex items-center justify-between gap-2 text-[11px]">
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
          {selectedClassKey !== 'ALL' && (
            <button
              type="button"
              onClick={() => setSelectedClassKey('ALL')}
              className="font-semibold text-teal-700 hover:underline"
            >
              全クラス表示
            </button>
          )}
        </div>
      </div>

      {/* Class-Grouped Accordion Roster */}
      <div className="flex-1 overflow-y-auto p-3">
        {filteredStudents.length === 0 ? (
          <p className="px-2 py-10 text-center text-xs text-neutral-400">
            {students.length === 0
              ? '生徒がログインするとここに表示されます。'
              : '条件に一致する生徒が見つかりません。'}
          </p>
        ) : (
          <div className="space-y-2">
            {groupedStudents.map((group) => {
              const expanded = isClassExpanded(group.label);
              const containsSelected = group.members.some((m) => m.id === selectedStudent?.id);
              return (
                <div
                  key={group.label}
                  className="overflow-hidden rounded-xl border border-neutral-200/90 bg-white"
                >
                  {/* Class Accordion Toggle Header */}
                  <button
                    type="button"
                    onClick={() => toggleClassAccordion(group.label)}
                    className={`flex w-full items-center justify-between px-3 py-2.5 text-left transition ${
                      containsSelected
                        ? 'bg-teal-50/70 text-teal-950 hover:bg-teal-50'
                        : 'bg-slate-50/90 text-slate-800 hover:bg-slate-100'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      {expanded ? (
                        <ChevronDown className="h-4 w-4 text-slate-500" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-500" />
                      )}
                      <span className="text-xs font-bold">{group.label}</span>
                      {containsSelected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-teal-600" title="選択中の生徒あり" />
                      )}
                    </div>
                    <span className="rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600 ring-1 ring-slate-200/80">
                      {group.members.length}名
                    </span>
                  </button>

                  {/* Collapsible Class Members */}
                  {expanded && (
                    <div className="divide-y divide-neutral-100 border-t border-neutral-100 p-1.5">
                      {group.members.map((stu) => {
                        const prog = progressStore[stu.id];
                        const isSelected = stu.id === selectedStudent?.id;
                        const isSelfStudy = Boolean(prog?.selfStudyEnabled);
                        const isFreeSelect = Boolean(prog?.freeSelectEnabled);
                        const sum = prog ? getStepSummary(prog.currentStepId) : null;

                        return (
                          <div
                            key={stu.id}
                            className={`flex items-center gap-1 rounded-lg p-1 transition ${
                              isSelected
                                ? 'bg-teal-50/90 ring-1 ring-teal-600/50'
                                : 'hover:bg-neutral-50'
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectStudent(stu.id, false)}
                              className="min-w-0 flex-1 px-2 py-1.5 text-left"
                            >
                              <div className="flex items-center justify-between gap-2">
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
                                <span className="shrink-0 font-mono text-[10px] font-bold text-teal-800">
                                  STEP {sum ? sum.index + 1 : 1}
                                </span>
                              </div>

                              <div className="mt-1 flex items-center justify-between gap-1.5">
                                <span className="truncate text-[10px] text-neutral-500">
                                  {sum ? sum.title : ''}
                                </span>
                                <div className="flex shrink-0 items-center gap-1">
                                  {isSelfStudy && (
                                    <span className="rounded bg-blue-50 px-1 py-0.5 text-[9px] font-bold text-blue-700">
                                      自習
                                    </span>
                                  )}
                                  {isFreeSelect && (
                                    <span className="rounded bg-teal-100 px-1 py-0.5 text-[9px] font-bold text-teal-800">
                                      自由
                                    </span>
                                  )}
                                </div>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSelectStudent(stu.id, true)}
                              className="shrink-0 rounded-lg p-1.5 text-neutral-400 transition hover:bg-teal-100 hover:text-teal-800"
                              title={`${stu.name} の正答率グラフを見る`}
                              aria-label={`${stu.name} の正答率グラフを見る`}
                            >
                              <BarChart3 className="h-3.5 w-3.5" />
                            </button>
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

  const visibleActivities = activityExpandedList
    ? filteredActivities.slice(0, 30)
    : filteredActivities.slice(0, 5);

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6">
      {/* Compact Top Control Bar */}
      <section className="mb-4 rounded-2xl border border-neutral-200 bg-white px-4 py-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Sidebar Roster Toggle + Selected Student Indicator */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setIsRosterOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                isRosterOpen
                  ? 'border-teal-700 bg-teal-700 text-white shadow-xs'
                  : 'border-neutral-300 bg-white text-neutral-800 hover:border-teal-600 hover:bg-teal-50/50'
              }`}
            >
              {isRosterOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeft className="h-4 w-4" />
              )}
              <span>{isRosterOpen ? '生徒名簿を隠す' : '生徒名簿を開く'}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                  isRosterOpen ? 'bg-white/20 text-white' : 'bg-neutral-100 text-neutral-600'
                }`}
              >
                {students.length}名
              </span>
            </button>

            {selectedStudent && (
              <div className="hidden items-center gap-1.5 rounded-xl bg-slate-50 px-3 py-1.5 text-xs text-slate-600 sm:inline-flex">
                <span className="text-[11px] text-slate-400">選択中:</span>
                <span className="font-bold text-slate-900">{selectedStudent.name}</span>
                <span className="text-[11px] text-slate-500">（{selectedStudent.classLabel}）</span>
              </div>
            )}
          </div>

          {/* Right: Bulk Switches & Feedback Inbox */}
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <div className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5">
              <span className="text-[11px] font-semibold text-neutral-500">全員自習</span>
              <button
                type="button"
                onClick={() => {
                  onBulkToggleSelfStudy(true);
                  showToast('全員の自習モードを有効にしました');
                }}
                className="rounded px-1.5 py-0.5 text-[11px] font-bold text-blue-700 hover:bg-blue-50"
              >
                ON
              </button>
              <span className="text-neutral-300">/</span>
              <button
                type="button"
                onClick={() => {
                  onBulkToggleSelfStudy(false);
                  showToast('全員を通常モードに戻しました');
                }}
                className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-200/70"
              >
                OFF
              </button>
            </div>

            <div className="flex items-center gap-1.5 rounded-lg border border-neutral-200 bg-neutral-50 px-2.5 py-1.5">
              <span className="text-[11px] font-semibold text-neutral-500">全員自由選択</span>
              <button
                type="button"
                onClick={() => {
                  onBulkToggleFreeSelect(true);
                  showToast('全員のステップ自由選択モードを有効にしました');
                }}
                className="rounded px-1.5 py-0.5 text-[11px] font-bold text-teal-700 hover:bg-teal-50"
              >
                ON
              </button>
              <span className="text-neutral-300">/</span>
              <button
                type="button"
                onClick={() => {
                  onBulkToggleFreeSelect(false);
                  showToast('全員のステップ自由選択モードを無効にしました');
                }}
                className="rounded px-1.5 py-0.5 text-[11px] font-semibold text-neutral-600 hover:bg-neutral-200/70"
              >
                OFF
              </button>
            </div>

            <button
              type="button"
              onClick={() => setActiveTab(activeTab === 'feedback' ? 'grading' : 'feedback')}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition ${
                activeTab === 'feedback'
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : openFeedbackCount > 0
                  ? 'border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100'
                  : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
              }`}
            >
              <MessageSquare className="h-3.5 w-3.5" />
              <span>生徒からの要望</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                  activeTab === 'feedback'
                    ? 'bg-white/20 text-white'
                    : openFeedbackCount > 0
                    ? 'bg-amber-600 text-white'
                    : 'bg-neutral-200 text-neutral-700'
                }`}
              >
                {feedbackItems.length}
              </span>
            </button>
          </div>
        </div>

        {/* Class Quick-Filter Tabs (filters both Roster & Recent Activity Feed) */}
        {classTabs.length > 0 && (
          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-2.5">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold text-neutral-500">
              クラス：
            </span>
            <button
              type="button"
              onClick={() => setSelectedClassKey('ALL')}
              className={`rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                selectedClassKey === 'ALL'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              全クラス（{students.length}）
            </button>
            {classTabs.map((ct) => (
              <button
                key={ct.label}
                type="button"
                onClick={() => setSelectedClassKey(ct.label)}
                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition ${
                  selectedClassKey === ct.label
                    ? 'bg-teal-700 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-teal-50 hover:text-teal-900'
                }`}
              >
                {ct.label}（{ct.count}）
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Main Layout: Optional Pinned Left Sidebar + Spacious Workspace */}
      <div
        className={`grid items-start gap-5 ${
          isRosterOpen && isRosterPinned ? 'lg:grid-cols-[320px_1fr]' : 'grid-cols-1'
        }`}
      >
        {/* Pinned Desktop Sidebar (only when user clicks Pin) */}
        {isRosterOpen && isRosterPinned && (
          <aside className="sticky top-4 hidden max-h-[84vh] overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs lg:flex lg:flex-col">
            {renderRosterContent()}
          </aside>
        )}

        {/* Right / Full-Width Content Column */}
        <div className="min-w-0 space-y-5">
          {/* Live Recent Activity Feed ("〇〇さんが STEP△ を合格しました") */}
          <section className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-4 py-3">
              <button
                type="button"
                onClick={() => setActivityCollapsed((prev) => !prev)}
                className="flex items-center gap-2 text-left"
              >
                {activityCollapsed ? (
                  <ChevronRight className="h-4 w-4 text-slate-500" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-slate-500" />
                )}
                <Activity className="h-4 w-4 text-teal-700" />
                <h2 className="text-xs font-bold text-slate-900 sm:text-sm">
                  直近の動き
                </h2>
                <span className="rounded-full bg-teal-100 px-2 py-0.5 font-mono text-[10px] font-bold text-teal-800">
                  {filteredActivities.length}件
                </span>
                {selectedClassKey !== 'ALL' && (
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold text-slate-600 ring-1 ring-slate-200">
                    {selectedClassKey}
                  </span>
                )}
              </button>

              {!activityCollapsed && (
                <div className="flex items-center gap-1.5 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setActivityFilter('all')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      activityFilter === 'all'
                        ? 'bg-neutral-900 text-white'
                        : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    すべて
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivityFilter('passed')}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      activityFilter === 'passed'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-white text-neutral-600 ring-1 ring-neutral-200 hover:bg-neutral-100'
                    }`}
                  >
                    合格のみ
                  </button>
                </div>
              )}
            </div>

            {!activityCollapsed && (
              <div className="border-t border-neutral-100">
                {visibleActivities.length === 0 ? (
                  <p className="px-4 py-6 text-center text-xs text-neutral-400">
                    まだ学習の記録がありません。生徒が自習を提出したり採点が行われると、ここにリアルタイムで表示されます。
                  </p>
                ) : (
                  <>
                    <div className="divide-y divide-neutral-100">
                      {visibleActivities.map((act) => (
                        <button
                          key={act.id}
                          type="button"
                          onClick={() => handleSelectStudent(act.studentId, false)}
                          className="flex w-full flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-left text-xs transition hover:bg-teal-50/40"
                        >
                          <div className="flex min-w-0 flex-1 items-center gap-2.5">
                            {act.passed ? (
                              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                            ) : (
                              <RotateCcw className="h-4 w-4 shrink-0 text-amber-500" />
                            )}
                            <p className="min-w-0 truncate text-neutral-800">
                              <strong className="font-bold text-neutral-950">
                                {act.studentName}
                              </strong>
                              <span className="mx-1 text-[11px] text-neutral-400">
                                ({act.classGroup})
                              </span>
                              さんが{' '}
                              <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-teal-800">
                                STEP {act.stepNumber}
                              </span>{' '}
                              <span className="font-medium text-neutral-700">
                                「{act.stepTitle}」
                              </span>{' '}
                              {act.passed ? (
                                <strong className="text-emerald-700">を合格しました</strong>
                              ) : (
                                <span className="font-semibold text-amber-700">
                                  に挑戦しました（再挑戦）
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[11px] font-bold ${
                                act.passed
                                  ? 'bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
                                  : 'bg-amber-50 text-amber-800 ring-1 ring-amber-200'
                              }`}
                            >
                              {act.accuracyPercent}%
                            </span>
                            <span
                              className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                act.mode === 'self-study'
                                  ? 'bg-blue-50 text-blue-700'
                                  : 'bg-neutral-100 text-neutral-600'
                              }`}
                            >
                              {act.mode === 'self-study' ? '自習' : '対面'}
                            </span>
                            <span className="w-14 text-right font-mono text-[11px] text-neutral-400">
                              {formatRelativeTime(act.timestamp)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>

                    {filteredActivities.length > 5 && (
                      <div className="border-t border-neutral-100 bg-neutral-50/50 px-4 py-2 text-center">
                        <button
                          type="button"
                          onClick={() => setActivityExpandedList((prev) => !prev)}
                          className="text-[11px] font-bold text-teal-700 hover:underline"
                        >
                          {activityExpandedList
                            ? '最新5件に戻す'
                            : `さらに表示（全 ${Math.min(30, filteredActivities.length)} 件）`}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}
          </section>

          {/* Main Student Workspace */}
          <main className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7">
            {activeTab === 'feedback' ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-4">
                  <div>
                    <h1 className="text-lg font-bold text-neutral-900">
                      生徒からのご意見・要望一覧（{feedbackItems.length}件）
                    </h1>
                    <p className="mt-0.5 text-xs text-neutral-500">
                      未対応 {openFeedbackCount}件 ・ Firestore に送信されたすべての要望をリアルタイム表示しています
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleExportFeedbacks}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                    >
                      <Download className="h-3.5 w-3.5" />
                      <span>JSON出力</span>
                    </button>
                    {selectedStudent && (
                      <button
                        type="button"
                        onClick={() => setActiveTab('grading')}
                        className="rounded-lg bg-neutral-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-neutral-800"
                      >
                        生徒管理に戻る
                      </button>
                    )}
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
                              <span className="font-semibold text-neutral-700">{senderLabel}</span>
                              {fb.stepTitle && (
                                <span className="text-neutral-400">・{fb.stepTitle}</span>
                              )}
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[11px] text-neutral-400">
                                {dateText}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  await updateAppFeedbackStatus(
                                    fb,
                                    isResolved ? 'open' : 'resolved'
                                  );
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
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Automatic Update / Auto-Fix Deploy Changelog */}
                <div className="border-t border-neutral-200 pt-6">
                  <h2 className="text-sm font-bold text-neutral-900">
                    自動修正・自動デプロイ変更履歴（{autoFixLogs.length}件）
                  </h2>
                  <p className="mt-0.5 text-xs text-neutral-500">
                    生徒報告をもとにAIが自動修正し、全{ALL_MICRO_STEPS.length}ステップ監査＆ビルド検証を通過して本番反映された変更点です。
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
              </div>
            ) : !selectedStudent || !selectedProgress || !currentSummary ? (
              <div className="py-16 text-center">
                <p className="text-xs text-neutral-400">
                  左上の「生徒名簿を開く」から生徒を選択してください。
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
            ) : (
              <>
                {/* Clean Student Header + On-Demand Analytics Button + Mode Toggles */}
                <div className="space-y-4 border-b border-neutral-200 pb-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-xl font-bold text-neutral-900">
                          {selectedStudent.name}
                        </h1>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                          {selectedStudent.classLabel}
                        </span>
                        <button
                          type="button"
                          onClick={() => setShowAnalyticsModal(true)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-bold text-white shadow-2xs transition hover:bg-teal-800"
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          <span>正答率・学習グラフを見る</span>
                          {selectedAvgAccuracy !== null && (
                            <span className="rounded-full bg-white/20 px-1.5 py-0.5 font-mono text-[10px]">
                              平均{selectedAvgAccuracy}%
                            </span>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingProfile(true)}
                          className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-neutral-600 transition hover:border-teal-500 hover:text-teal-800"
                        >
                          <Pencil className="h-3 w-3" />
                          <span>プロフィール修正</span>
                        </button>
                      </div>
                      <p className="mt-1.5 text-xs text-neutral-500">
                        現在地：
                        <strong className="font-mono text-teal-800">
                          STEP {currentSummary.index + 1}
                        </strong>{' '}
                        / {ALL_MICRO_STEPS.length}（{currentSummary.stage}・{currentSummary.title}）
                        <span className="ml-2 text-neutral-400">
                          ・クリア済 {selectedProgress.completedStepIds.length}単元 / 提出{' '}
                          {selectedProgress.approvals.length}回
                        </span>
                      </p>
                    </div>

                    {/* Per-Student Mode Switches */}
                    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-neutral-200 bg-neutral-50 px-3.5 py-2">
                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-neutral-700">
                        <span>自習モード</span>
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
                      </label>

                      <span className="h-4 w-px bg-neutral-200" />

                      <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-neutral-700">
                        <span>ステップ自由選択</span>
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
                      </label>
                    </div>
                  </div>

                  {/* Focused Workspace Tabs */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap rounded-lg bg-neutral-100 p-1 text-xs font-semibold">
                      {(
                        [
                          ['grading', '採点・ステップ設定'],
                          ['variants', `類題バンク (${variantPool.length})`],
                          ['feedback', `生徒からの要望 (${feedbackItems.length})`],
                        ] as const
                      ).map(([tabKey, label]) => (
                        <button
                          key={tabKey}
                          type="button"
                          onClick={() => setActiveTab(tabKey)}
                          className={`rounded-md px-3 py-1.5 transition ${
                            activeTab === tabKey
                              ? 'bg-white text-neutral-900 shadow-xs'
                              : 'text-neutral-500 hover:text-neutral-800'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* TAB 1: Grading & 2-Level Cascaded Step Assignment */}
                {activeTab === 'grading' && (
                  <div className="mt-6 space-y-8">
                    <section className="space-y-3">
                      <label className="block text-xs font-bold text-neutral-700">
                        学習ステップの指定（全 {ALL_MICRO_STEPS.length} ステップから選択）
                      </label>
                      <div className="grid gap-2.5 sm:grid-cols-[180px_1fr_auto]">
                        <select
                          value={selectedStage}
                          onChange={(e) => handleStageChange(e.target.value as StageGroup)}
                          className="rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-semibold text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none"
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
                          className="min-w-0 rounded-xl border border-neutral-200 bg-neutral-50 px-3 py-2.5 text-xs font-medium text-neutral-900 focus:border-neutral-900 focus:bg-white focus:outline-none"
                        >
                          {stageSteps.map((step) => (
                            <option key={step.id} value={step.id}>
                              [{step.category}] {step.title}（{step.questionCount}問）
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={handleAssignStep}
                          className="rounded-xl border border-neutral-900 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-900 transition hover:bg-neutral-900 hover:text-white"
                        >
                          設定する
                        </button>
                      </div>
                    </section>

                    {/* Face-to-Face Approval Form */}
                    <form
                      onSubmit={handleApprove}
                      className="space-y-5 border-t border-neutral-100 pt-6"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-sm font-bold text-neutral-900">
                          ノート確認・採点登録
                        </h2>
                        <div className="flex items-center gap-1.5 text-xs">
                          <span className="text-neutral-500">合格基準</span>
                          {[80, 90, 100].map((v) => (
                            <button
                              key={v}
                              type="button"
                              onClick={() => onUpdatePassThreshold(selectedStudent.id, v)}
                              className={`rounded-md px-2 py-1 text-xs font-semibold transition ${
                                threshold === v
                                  ? 'bg-neutral-900 text-white'
                                  : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200'
                              }`}
                            >
                              {v}%
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <label className="block text-xs font-semibold text-neutral-700">
                            正解数：{correctCount} / 全{currentQuestionCount}問（正答率{' '}
                            {accuracyPercent}%）
                          </label>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center rounded-xl border border-neutral-200 bg-neutral-50 p-1">
                              <button
                                type="button"
                                onClick={() => setCorrectCount((c) => Math.max(0, c - 1))}
                                className="rounded-lg p-1.5 text-neutral-700 transition hover:bg-white"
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
                                className="w-12 bg-transparent text-center text-sm font-bold text-neutral-900 focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setCorrectCount((c) => Math.min(currentQuestionCount, c + 1))
                                }
                                className="rounded-lg p-1.5 text-neutral-700 transition hover:bg-white"
                                aria-label="正解数を1増やす"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            <div className="flex flex-wrap gap-1">
                              {[
                                { label: '全問正解', val: currentQuestionCount },
                                { label: '1問ミス', val: Math.max(0, currentQuestionCount - 1) },
                                { label: '2問ミス', val: Math.max(0, currentQuestionCount - 2) },
                                { label: '半分', val: Math.floor(currentQuestionCount / 2) },
                              ].map((preset) => (
                                <button
                                  key={preset.label}
                                  type="button"
                                  onClick={() => setCorrectCount(preset.val)}
                                  className={`rounded-lg border px-2 py-1 text-[11px] font-semibold transition ${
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
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-neutral-700">
                            コメント（任意・生徒画面の上部に表示されます）
                          </label>
                          <input
                            type="text"
                            value={comment}
                            onChange={(e) => setComment(e.target.value)}
                            placeholder="途中式が丁寧でした"
                            className="mt-1.5 w-full rounded-xl border border-neutral-200 px-3 py-2 text-xs text-neutral-900 focus:border-neutral-900 focus:outline-none"
                          />
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-neutral-500">
                          {accuracyPercent >= threshold
                            ? '合格として次のステップへ進みます'
                            : `${threshold}%未満のため同問題数の類題へ切り替わります`}
                        </span>
                        <button
                          type="submit"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-teal-800"
                        >
                          <Check className="h-3.5 w-3.5" />
                          <span>
                            {accuracyPercent >= threshold ? '合格を承認する' : '再挑戦を記録する'}
                          </span>
                        </button>
                      </div>
                    </form>

                    {/* Diagnostic Remediation Links */}
                    {remediationSteps.length > 0 && (
                      <section
                        className={`space-y-2.5 rounded-xl border p-4 transition ${
                          isCurrentlyFailing
                            ? 'border-amber-300 bg-amber-50/70'
                            : 'border-neutral-200 bg-neutral-50/60'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3
                            className={`text-xs font-bold ${
                              isCurrentlyFailing ? 'text-amber-900' : 'text-neutral-700'
                            }`}
                          >
                            {isCurrentlyFailing
                              ? '不合格のためのおすすめ戻りステップ（前提単元へ戻して基礎を固める）'
                              : 'つまずき時の戻り学習リンク（前提単元）'}
                          </h3>
                          <span className="text-[11px] text-neutral-500">
                            {STAGE_TO_KUMON_RANK[currentSummary.stage]}
                          </span>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2">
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
                                  `${selectedStudent.name} を戻り学習（${rem.stage}・${rem.title}）に設定しました（効果測定を開始）`
                                );
                              }}
                              className={`flex items-center justify-between gap-2 rounded-xl border px-3.5 py-2.5 text-left text-xs transition ${
                                idx === 0 && isCurrentlyFailing
                                  ? 'border-amber-400 bg-white shadow-xs hover:bg-amber-50/50'
                                  : 'border-neutral-200 bg-white hover:border-amber-300'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800">
                                  {idx === 0 && isCurrentlyFailing && (
                                    <span className="rounded bg-amber-600 px-1.5 py-0.5 text-[10px] text-white">
                                      第1おすすめ
                                    </span>
                                  )}
                                  <span>
                                    {rem.stage}（STEP {rem.index + 1}）
                                  </span>
                                </div>
                                <div className="mt-0.5 truncate font-semibold text-neutral-800">
                                  {rem.title}
                                </div>
                              </div>
                              <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900">
                                <CornerUpLeft className="h-3 w-3" />
                                戻す
                              </span>
                            </button>
                          ))}
                        </div>
                      </section>
                    )}
                  </div>
                )}

                {/* TAB 2: Shared Variant Bank */}
                {activeTab === 'variants' && (
                  <div className="mt-6 space-y-4">
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-neutral-500">
                        生成された類題は保存され、別生徒の再挑戦時にも自動再利用されます。
                      </p>
                      <button
                        type="button"
                        onClick={handleExportVariants}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>JSON出力</span>
                      </button>
                    </div>

                    <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                      {variantPool.length === 0 ? (
                        <p className="px-4 py-6 text-center text-xs text-neutral-400">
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
                                  類題 {v.variantNumber}（全{v.questionCount}問）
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
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>

      {/* Left Slide-Over Drawer for Student Roster (when open & not pinned on desktop) */}
      {isRosterOpen && !isRosterPinned && (
        <div
          className="fixed inset-0 z-40 flex bg-neutral-950/35 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-label="生徒名簿サイドバー"
          onClick={() => setIsRosterOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-[340px] flex-col border-r border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderRosterContent()}
          </aside>
        </div>
      )}

      {/* Mobile Drawer fallback when pinned on desktop then resized smaller */}
      {isRosterOpen && isRosterPinned && (
        <div
          className="fixed inset-0 z-40 flex bg-neutral-950/35 backdrop-blur-[1px] lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="生徒名簿サイドバー"
          onClick={() => setIsRosterOpen(false)}
        >
          <aside
            className="flex h-full w-full max-w-[340px] flex-col border-r border-neutral-200 bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {renderRosterContent()}
          </aside>
        </div>
      )}

      {/* On-Demand Student Analytics Modal (Accuracy Graphs & Stage Progress) */}
      {showAnalyticsModal && selectedStudent && selectedProgress && (
        <StudentAnalyticsPanel
          student={selectedStudent}
          progress={selectedProgress}
          onExportLogs={handleExportLogs}
          onClose={() => setShowAnalyticsModal(false)}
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

      {toast && (
        <div className="fixed right-6 bottom-6 z-40 rounded-lg bg-neutral-900 px-4 py-2.5 text-xs font-medium text-white shadow-md">
          {toast}
        </div>
      )}
    </div>
  );
}

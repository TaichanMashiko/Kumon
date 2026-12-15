import { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CornerUpLeft,
  Download,
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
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

type TeacherTab = 'grading' | 'history' | 'variants' | 'feedback';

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

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {/* Top Toolbar: Class Tabs + Instant Search + Bulk Controls */}
      <section className="mb-5 rounded-2xl border border-neutral-200 bg-white p-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[220px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-neutral-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="生徒名・クラス・出席番号で即検索..."
              className="w-full rounded-xl border border-neutral-200 bg-neutral-50 py-2 pr-8 pl-9 text-xs font-medium text-neutral-900 placeholder:text-neutral-400 focus:border-teal-700 focus:bg-white focus:outline-none"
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

          <div className="flex flex-wrap items-center gap-3 text-xs">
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
              onClick={() => setActiveTab('feedback')}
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

        {/* Class Quick-Filter Tabs */}
        {classTabs.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-neutral-100 pt-3">
            <span className="mr-1 inline-flex items-center gap-1 text-[11px] font-bold text-neutral-500">
              <Users className="h-3.5 w-3.5" />
              クラス別：
            </span>
            <button
              type="button"
              onClick={() => setSelectedClassKey('ALL')}
              className={`rounded-full px-3 py-1 text-xs font-bold transition ${
                selectedClassKey === 'ALL'
                  ? 'bg-neutral-900 text-white'
                  : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
              }`}
            >
              全クラス（{students.length}名）
            </button>
            {classTabs.map((ct) => (
              <button
                key={ct.label}
                type="button"
                onClick={() => setSelectedClassKey(ct.label)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  selectedClassKey === ct.label
                    ? 'bg-teal-700 text-white'
                    : 'bg-neutral-100 text-neutral-700 hover:bg-teal-50 hover:text-teal-900'
                }`}
              >
                {ct.label}（{ct.count}名）
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
        {/* Left: Clean Class-Grouped Student Roster */}
        <aside className="rounded-2xl border border-neutral-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between px-1">
            <h2 className="text-xs font-bold tracking-wide text-neutral-600">
              生徒名簿（{filteredStudents.length} / {students.length}名）
            </h2>
            {selectedClassKey !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedClassKey('ALL')}
                className="text-[11px] font-semibold text-teal-700 hover:underline"
              >
                全クラスを表示
              </button>
            )}
          </div>

          {filteredStudents.length === 0 ? (
            <p className="px-2 py-10 text-center text-xs text-neutral-400">
              {students.length === 0
                ? '生徒がログインするとここに表示されます。'
                : '条件に一致する生徒が見つかりません。'}
            </p>
          ) : (
            <div className="max-h-[72vh] space-y-4 overflow-y-auto pr-1">
              {groupedStudents.map((group) => (
                <div key={group.label}>
                  <div className="sticky top-0 z-10 mb-1.5 flex items-center justify-between rounded-lg bg-slate-100 px-3 py-1.5 text-[11px] font-bold text-slate-700">
                    <span>{group.label}</span>
                    <span className="text-slate-500">{group.members.length}名</span>
                  </div>

                  <div className="space-y-1">
                    {group.members.map((stu) => {
                      const prog = progressStore[stu.id];
                      const isSelected = stu.id === selectedStudent?.id;
                      const isSelfStudy = Boolean(prog?.selfStudyEnabled);
                      const isFreeSelect = Boolean(prog?.freeSelectEnabled);
                      const sum = prog ? getStepSummary(prog.currentStepId) : null;

                      return (
                        <button
                          key={stu.id}
                          type="button"
                          onClick={() => {
                            setSelectedStudentId(stu.id);
                            if (activeTab === 'feedback') setActiveTab('grading');
                          }}
                          className={`w-full rounded-xl border px-3 py-2.5 text-left transition ${
                            isSelected
                              ? 'border-teal-700 bg-teal-50/70 shadow-2xs'
                              : 'border-transparent bg-white hover:border-neutral-200 hover:bg-neutral-50'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex min-w-0 items-center gap-2">
                              {typeof stu.studentNumber === 'number' && (
                                <span
                                  className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                                    isSelected
                                      ? 'bg-teal-700 text-white'
                                      : 'bg-neutral-100 text-neutral-600'
                                  }`}
                                >
                                  {String(stu.studentNumber).padStart(2, '0')}番
                                </span>
                              )}
                              <span className="truncate text-sm font-bold text-neutral-900">
                                {stu.name}
                              </span>
                            </div>
                            <span className="shrink-0 rounded-md bg-white/90 px-1.5 py-0.5 font-mono text-[11px] font-bold text-teal-800 ring-1 ring-teal-200/80">
                              STEP {sum ? sum.index + 1 : 1}
                            </span>
                          </div>

                          <div className="mt-1 flex items-center justify-between gap-2">
                            <span className="truncate text-[11px] text-neutral-500">
                              {sum ? `${sum.stage}・${sum.title}` : ''}
                            </span>
                            <div className="flex shrink-0 items-center gap-1">
                              {isSelfStudy && (
                                <span className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700">
                                  自習
                                </span>
                              )}
                              {isFreeSelect && (
                                <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-bold text-teal-800">
                                  自由
                                </span>
                              )}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </aside>

        {/* Right: Student Control Workspace */}
        <main className="rounded-2xl border border-neutral-200 bg-white p-6 sm:p-8">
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
                  生徒報告をもとにAIが自動修正し、全704ステップ監査＆ビルド検証を通過して本番反映された変更点です。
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
            <div className="py-16 text-center text-xs text-neutral-400">
              左の名簿から生徒を選択してください。
            </div>
          ) : (
            <>
              {/* Student Header + Per-Student Mode Toggles + Tabs */}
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
                        onClick={() => setEditingProfile(true)}
                        className="inline-flex items-center gap-1 rounded-lg border border-neutral-200 bg-white px-2 py-1 text-[11px] font-semibold text-neutral-600 transition hover:border-teal-500 hover:text-teal-800"
                      >
                        <Pencil className="h-3 w-3" />
                        <span>プロフィール修正</span>
                      </button>
                    </div>
                    <p className="mt-1 text-xs text-neutral-500">
                      STEP {currentSummary.index + 1} / {ALL_MICRO_STEPS.length}（
                      {currentSummary.stage}・{currentSummary.title}）
                    </p>
                  </div>

                  {/* Per-Student Mode Switches (Moved here from cramped sidebar rows!) */}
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

                <div className="flex flex-wrap rounded-lg bg-neutral-100 p-1 text-xs font-semibold">
                  {(
                    [
                      ['grading', '採点・ステップ設定'],
                      ['history', `得点履歴・メモ (${selectedProgress.approvals.length})`],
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

                  {/* Diagnostic Remediation Links (不合格時はおすすめレベルを強調提示！) */}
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

              {/* TAB 2: Per-Student Self-Study & Multi-Attempt Score History */}
              {activeTab === 'history' && (() => {
                const approvals = selectedProgress.approvals;
                const selfStudyCount = approvals.filter((a) => a.mode === 'self-study').length;
                const teacherCount = approvals.filter((a) => a.mode === 'teacher').length;
                const avgAccuracy = approvals.length
                  ? Math.round(
                      approvals.reduce((sum, a) => sum + a.accuracyPercent, 0) /
                        approvals.length
                    )
                  : null;

                // Group attempts by stepId (chronological oldest -> newest inside each step)
                const groupedMap = new Map<
                  string,
                  {
                    stepId: string;
                    attempts: typeof approvals;
                    latestAt: string;
                    everPassed: boolean;
                  }
                >();
                for (const app of approvals) {
                  const existing = groupedMap.get(app.stepId);
                  if (existing) {
                    existing.attempts.push(app);
                    if (app.passed) existing.everPassed = true;
                  } else {
                    groupedMap.set(app.stepId, {
                      stepId: app.stepId,
                      attempts: [app],
                      latestAt: app.approvedAt,
                      everPassed: app.passed,
                    });
                  }
                }
                const stepGroups = Array.from(groupedMap.values()).map((g) => ({
                  ...g,
                  chronological: [...g.attempts].reverse(),
                }));
                const repeatedLevelCount = stepGroups.filter(
                  (g) => g.chronological.length >= 2
                ).length;

                return (
                  <div className="mt-6 space-y-6">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap gap-2 text-xs">
                        <span className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 font-semibold text-neutral-700">
                          自習提出 <strong className="text-neutral-900">{selfStudyCount}</strong> 回
                        </span>
                        <span className="rounded-lg border border-neutral-200 bg-neutral-50 px-3 py-1.5 font-semibold text-neutral-700">
                          対面採点 <strong className="text-neutral-900">{teacherCount}</strong> 回
                        </span>
                        <span className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 font-semibold text-amber-900">
                          複数回繰り返したステップ{' '}
                          <strong>{repeatedLevelCount}</strong> 件
                        </span>
                        {avgAccuracy !== null && (
                          <span className="rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 font-semibold text-teal-900">
                            平均正答率 <strong>{avgAccuracy}%</strong>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={handleExportLogs}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-200 px-3 py-1.5 text-xs font-semibold text-neutral-700 hover:bg-neutral-50"
                      >
                        <Download className="h-3.5 w-3.5" />
                        <span>学習ログJSON出力</span>
                      </button>
                    </div>

                    {/* Level-by-Level Repetition & Score Progression */}
                    <div>
                      <h3 className="text-xs font-bold text-neutral-700">
                        ステップ別 得点・繰り返し挑戦の記録
                      </h3>
                      {stepGroups.length === 0 ? (
                        <p className="mt-2 text-xs text-neutral-400">
                          まだ提出記録はありません。生徒が自習で提出するか、教員が採点すると自動で記録されます。
                        </p>
                      ) : (
                        <div className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                          {stepGroups.map((group) => {
                            const s = getStepSummary(group.stepId);
                            const count = group.chronological.length;
                            return (
                              <div key={group.stepId} className="space-y-2 px-4 py-3.5 text-xs">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-neutral-600">
                                      STEP {s.index + 1}
                                    </span>
                                    <span className="font-bold text-neutral-900">
                                      {s.stage}・{s.title}
                                    </span>
                                    <span
                                      className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                                        count >= 2
                                          ? 'bg-amber-100 text-amber-900'
                                          : 'bg-neutral-100 text-neutral-600'
                                      }`}
                                    >
                                      {count}回挑戦
                                    </span>
                                  </div>
                                  <span
                                    className={`text-[11px] font-bold ${
                                      group.everPassed ? 'text-emerald-700' : 'text-amber-700'
                                    }`}
                                  >
                                    {group.everPassed ? '合格済' : '再挑戦中'}
                                  </span>
                                </div>

                                {/* Score progression pills (1回目 → 2回目 → 3回目...) */}
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {group.chronological.map((att, idx) => (
                                    <div key={att.id} className="flex items-center gap-1.5">
                                      {idx > 0 && (
                                        <span className="text-neutral-300">→</span>
                                      )}
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold ${
                                          att.passed
                                            ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                                            : 'border-amber-200 bg-amber-50 text-amber-900'
                                        }`}
                                      >
                                        <span className="text-[10px] opacity-75">
                                          {idx + 1}回目
                                        </span>
                                        <span>
                                          {att.correctCount !== undefined && att.totalCount
                                            ? `${att.correctCount}/${att.totalCount}問`
                                            : ''}
                                        </span>
                                        <strong>{att.accuracyPercent}%</strong>
                                        <span className="text-[10px] opacity-70">
                                          ({att.mode === 'self-study' ? '自習' : '対面'})
                                        </span>
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Full Chronological Attempt Log */}
                    <div>
                      <h3 className="text-xs font-bold text-neutral-500">
                        全提出の詳細履歴（新しい順）
                      </h3>
                      {approvals.length === 0 ? (
                        <p className="mt-2 text-xs text-neutral-400">履歴はありません。</p>
                      ) : (
                        <div className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                          {approvals.map((app) => {
                            const s = getStepSummary(app.stepId);
                            const dateText = new Date(app.approvedAt).toLocaleString('ja-JP', {
                              month: 'numeric',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            });
                            return (
                              <div
                                key={app.id}
                                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="font-mono text-[11px] text-neutral-400">
                                      {dateText}
                                    </span>
                                    <span className="font-semibold text-neutral-900">
                                      STEP {s.index + 1} {s.title}
                                    </span>
                                    <span
                                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                                        app.mode === 'self-study'
                                          ? 'bg-teal-50 text-teal-800'
                                          : 'bg-neutral-100 text-neutral-700'
                                      }`}
                                    >
                                      {app.mode === 'self-study' ? '自習提出' : '教員採点'}
                                    </span>
                                    {app.variantId && (
                                      <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                        類題 #{app.variantId.split('-v')[1] || '1'}
                                      </span>
                                    )}
                                  </div>
                                  {app.comment && (
                                    <p className="mt-1 text-[11px] text-neutral-500">
                                      コメント: {app.comment}
                                    </p>
                                  )}
                                </div>
                                <span
                                  className={`shrink-0 font-bold ${
                                    app.passed ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {app.passed ? '合格' : '再挑戦'}{' '}
                                  {app.correctCount !== undefined && app.totalCount
                                    ? `${app.correctCount}/${app.totalCount}問（${app.accuracyPercent}%）`
                                    : `${app.accuracyPercent}%`}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xs font-bold text-neutral-500">
                        戻り学習の相関・効果ログ（週次アップデート用データ）
                      </h3>
                      {(selectedProgress.remediationOutcomes?.length ?? 0) === 0 ? (
                        <p className="mt-2 text-xs text-neutral-400">
                          まだ戻り学習の効果測定データはありません（戻り学習後に元の単元へ再挑戦すると自動記録されます）。
                        </p>
                      ) : (
                        <div className="mt-2 divide-y divide-neutral-100 rounded-xl border border-neutral-200">
                          {selectedProgress.remediationOutcomes?.map((rec) => {
                            const targetS = getStepSummary(rec.targetStepId);
                            const remS = getStepSummary(rec.remediationStepId);
                            return (
                              <div
                                key={rec.id}
                                className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                              >
                                <div>
                                  <span className="font-semibold text-neutral-900">
                                    {targetS.title}
                                  </span>
                                  <span className="mx-1.5 text-neutral-400">←</span>
                                  <span className="text-neutral-600">{remS.title}</span>
                                </div>
                                <span
                                  className={`font-bold ${
                                    rec.passedAfter ? 'text-emerald-700' : 'text-amber-700'
                                  }`}
                                >
                                  {rec.accuracyBefore}% → {rec.accuracyAfter}%（
                                  {rec.accuracyGain >= 0 ? `+${rec.accuracyGain}` : rec.accuracyGain}%・
                                  {rec.passedAfter ? '回復合格' : '再検討要'}）
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div>
                      <h3 className="text-xs font-bold text-neutral-500">質問・つまずきメモ</h3>
                      {selectedProgress.confusionNotes.length === 0 ? (
                        <p className="mt-2 text-xs text-neutral-400">メモはありません。</p>
                      ) : (
                        <div className="mt-2 space-y-2">
                          {selectedProgress.confusionNotes.map((n) => (
                            <div
                              key={n.id}
                              className="rounded-xl border border-neutral-200 bg-neutral-50 px-4 py-2.5 text-xs text-neutral-700"
                            >
                              <span className="mr-2 font-mono text-[11px] text-neutral-400">
                                {n.stepId}
                              </span>
                              {n.text}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })()}

              {/* TAB 3: Shared Variant Bank */}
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
                              <span className="font-semibold text-neutral-900">
                                {s.title}
                              </span>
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

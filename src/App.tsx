import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackModal } from './components/FeedbackModal';
import { LoginView } from './components/LoginView';
import { Navbar } from './components/Navbar';
import { PrimeSearchModal } from './components/PrimeSearchModal';
import { RoleSetupView, type RoleSetupPayload } from './components/RoleSetupView';
import { StudentDashboard } from './components/StudentDashboard';
import { StudentProfileModal } from './components/StudentProfileModal';
import { StudyGoalModal } from './components/StudyGoalModal';
import { TeacherDashboard } from './components/TeacherDashboard';
import { isHalfWidthKatakanaName, toHalfWidthKatakana } from './lib/kanaUtils';
import {
  clearUserSession,
  getSavedUser,
  getStudentAccounts,
  saveUserSession,
  signOutFirebase,
  subscribeFirebaseAuth,
  type FirebaseIdentity,
} from './lib/auth';
import { getStepSummary } from './lib/contentLoader';
import { isFirebaseConfigured } from './lib/firebase';
import {
  createDefaultStudentProgress,
  ensureUserInFirestore,
  fetchUserProfileFromFirestore,
  promoteStudentToTeacherInFirestore,
  removeFriendNiceFromFirestore,
  saveAnonymousStandingToFirestore,
  saveRemediationOutcomeToFirestore,
  saveStudentProgressToFirestore,
  sendFriendNiceToFirestore,
  subscribeAnonymousStandings,
  subscribeFriendNices,
  subscribeSharedVariantsFromFirestore,
  subscribeSingleStudentProgress,
  subscribeTeacherDashboardData,
} from './lib/firestoreSync';
import {
  buildAnonymousStandingEntry,
  buildFriendNiceId,
  computeStudentStandings,
  type AnonymousStandingEntry,
  type FriendNiceReaction,
} from './lib/standings';
import {
  assignStudentStep,
  loadProgressStore,
  purgeDateRecordsForStudent,
  recordClarityRating,
  recordConfusionNote,
  resetProgressStore,
  saveProgressStore,
  setActiveVariantForStep,
  setStudentFollowUpAcknowledged,
  submitStepAttempt,
  toggleFavoriteFriend,
  toggleStudentFreeSelect,
  toggleStudentSelfStudy,
  updateStudentPassThreshold,
  updateStudentStudyGoal,
  updateStudentTestScope,
  type ProgressMap,
} from './lib/store';
import {
  loadSharedVariantPool,
  saveSharedVariantPool,
} from './lib/variantStore';
import type {
  StudentProgress,
  UserAccount,
  VariantProblemSet,
} from './types/curriculum';

const TEACHER_PREVIEW_STORAGE_KEY = 'mathstep_teacher_preview_progress_v1';

function createTeacherPreviewProgress(uid: string): StudentProgress {
  const base = createDefaultStudentProgress(uid);
  return {
    ...base,
    selfStudyEnabled: true,
    freeSelectEnabled: true,
    freeSelectReviewPending: false,
  };
}

function loadTeacherPreviewProgress(uid: string): StudentProgress {
  try {
    const raw = localStorage.getItem(TEACHER_PREVIEW_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StudentProgress;
      if (parsed && typeof parsed.currentStepId === 'string') {
        return { ...createTeacherPreviewProgress(uid), ...parsed, studentId: uid };
      }
    }
  } catch {
    // ignore
  }
  return createTeacherPreviewProgress(uid);
}

export default function App() {
  const [user, setUser] = useState<UserAccount | null>(() =>
    isFirebaseConfigured ? null : getSavedUser()
  );
  const [pendingIdentity, setPendingIdentity] = useState<FirebaseIdentity | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured);
  const [students, setStudents] = useState<UserAccount[]>(() =>
    isFirebaseConfigured ? [] : getStudentAccounts()
  );
  const [progressStore, setProgressStore] = useState<ProgressMap>(() =>
    isFirebaseConfigured ? {} : loadProgressStore()
  );
  const [variantPool, setVariantPool] = useState<VariantProblemSet[]>(() =>
    loadSharedVariantPool()
  );
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [profileEditOpen, setProfileEditOpen] = useState(false);
  const [studentGoalModalOpen, setStudentGoalModalOpen] = useState(false);
  const [primeSearchOpen, setPrimeSearchOpen] = useState(false);
  const [studentSelectedViewStepId, setStudentSelectedViewStepId] = useState<string | null>(null);
  const [googleDisplayName, setGoogleDisplayName] = useState<string>('');
  const [teacherOpenFeedbackCount, setTeacherOpenFeedbackCount] = useState<number>(0);
  const [teacherNotificationsOpen, setTeacherNotificationsOpen] = useState<boolean>(false);
  const [standingEntries, setStandingEntries] = useState<AnonymousStandingEntry[]>([]);
  const [standingEntriesLoaded, setStandingEntriesLoaded] = useState<boolean>(false);
  const [friendNices, setFriendNices] = useState<FriendNiceReaction[]>([]);
  const [teacherViewMode, setTeacherViewMode] = useState<'teacher' | 'student'>('teacher');
  const [teacherPreviewProgress, setTeacherPreviewProgress] = useState<StudentProgress>(() =>
    loadTeacherPreviewProgress('teacher-preview')
  );
  const syncedStandingHashRef = useRef<Map<string, string>>(new Map());

  const saveTeacherPreview = useCallback((next: StudentProgress) => {
    setTeacherPreviewProgress(next);
    try {
      localStorage.setItem(TEACHER_PREVIEW_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  // Subscribe to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = subscribeFirebaseAuth((identity) => {
      if (!identity) {
        setUser(null);
        setPendingIdentity(null);
        setGoogleDisplayName('');
        setAuthReady(true);
        return;
      }

      setGoogleDisplayName(identity.name || '');

      fetchUserProfileFromFirestore(identity.uid)
        .then(async (profile) => {
          if (profile) {
            // 既存生徒でもGoogleアカウントに紐づく半角カタカナ名があれば自動で最新同期する
            const normalizedKana = toHalfWidthKatakana(identity.name || '');
            if (
              profile.role === 'student' &&
              isHalfWidthKatakanaName(normalizedKana) &&
              profile.name !== normalizedKana
            ) {
              const syncedProfile: UserAccount = {
                ...profile,
                name: normalizedKana,
                initials: normalizedKana.slice(0, 1).toUpperCase(),
              };
              setUser(syncedProfile);
              setPendingIdentity(null);
              void ensureUserInFirestore(syncedProfile).catch(() => {});
            } else {
              setUser(profile);
              setPendingIdentity(null);
            }
          } else {
            setUser(null);
            setPendingIdentity(identity);
          }
        })
        .catch(() => {
          setUser(null);
          setPendingIdentity(identity);
        })
        .finally(() => {
          setAuthReady(true);
        });
    });
    return unsub;
  }, []);

  // Subscribe to Firestore real-time data based on role (optimized to minimize Firestore reads)
  useEffect(() => {
    if (!isFirebaseConfigured || !user) return;
    setStandingEntriesLoaded(false);

    if (user.role === 'student') {
      // ※ 生徒は共有類題コレクション全件を購読しない（必要な1ステップ分だけ variantStore がオンデマンド取得）
      const unsubProg = subscribeSingleStudentProgress(user.id, (prog) => {
        setProgressStore((prev) => ({ ...prev, [user.id]: prog }));
      });
      const unsubStandings = subscribeAnonymousStandings((entries) => {
        setStandingEntries(entries);
        setStandingEntriesLoaded(true);
      });
      const unsubNices = subscribeFriendNices((nices) => {
        setFriendNices(nices);
      });
      return () => {
        unsubProg();
        unsubStandings();
        unsubNices();
      };
    }

    // 教員のみ共有類題一覧＋全生徒データ＋立ち位置を購読
    const unsubVariants = subscribeSharedVariantsFromFirestore((remoteVariants) => {
      setVariantPool(remoteVariants);
      saveSharedVariantPool(remoteVariants);
    });
    const unsubTeacher = subscribeTeacherDashboardData((remoteStudents, remoteProgress) => {
      setStudents(remoteStudents);
      setProgressStore(remoteProgress);
    });
    const unsubStandings = subscribeAnonymousStandings((entries) => {
      setStandingEntries(entries);
      setStandingEntriesLoaded(true);
    });
    return () => {
      unsubVariants();
      unsubTeacher();
      unsubStandings();
    };
  }, [user]);

  // 教員が「生徒体験モード」を開いている間だけフレンドのナイス一覧を購読
  useEffect(() => {
    if (!isFirebaseConfigured || !user || user.role !== 'teacher' || teacherViewMode !== 'student') {
      return;
    }
    return subscribeFriendNices((nices) => {
      setFriendNices(nices);
    });
  }, [user, teacherViewMode]);

  // 生徒本人の立ち位置・直近クリア吹き出しを自動同期（既存と同一なら書き込みスキップ）
  const activeStudentProgressForSync =
    user?.role === 'student' ? progressStore[user.id] : undefined;
  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      !user ||
      user.role !== 'student' ||
      !activeStudentProgressForSync ||
      !standingEntriesLoaded
    ) {
      return;
    }
    const entry = buildAnonymousStandingEntry(user, activeStudentProgressForSync);
    const sig = `${entry.displayName || ''}|${entry.classGroup}|${entry.completedCount}|${entry.currentStepNumber}|${entry.weeklyClearedCount}|${entry.weeklySolvedCount}|${entry.totalSolvedProblems}|${entry.recentClear?.clearedAt || ''}`;
    const existing = standingEntries.find((e) => e.studentId === user.id);
    const existingSig = existing
      ? `${existing.displayName || ''}|${existing.classGroup}|${existing.completedCount}|${existing.currentStepNumber}|${existing.weeklyClearedCount}|${existing.weeklySolvedCount}|${existing.totalSolvedProblems}|${existing.recentClear?.clearedAt || ''}`
      : '';
    if (existingSig === sig || syncedStandingHashRef.current.get(user.id) === sig) return;
    syncedStandingHashRef.current.set(user.id, sig);
    void saveAnonymousStandingToFirestore(entry);
  }, [user, activeStudentProgressForSync, standingEntries, standingEntriesLoaded]);

  // 教員がダッシュボードを開いた際、未同期または差分がある生徒だけバックフィル同期（無駄な書き込みゼロ）
  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      !user ||
      user.role !== 'teacher' ||
      students.length === 0 ||
      !standingEntriesLoaded
    ) {
      return;
    }
    const existingById = new Map(standingEntries.map((e) => [e.studentId, e]));
    for (const stu of students) {
      const prog = progressStore[stu.id];
      if (!prog) continue;
      const entry = buildAnonymousStandingEntry(stu, prog);
      const sig = `${entry.displayName || ''}|${entry.classGroup}|${entry.completedCount}|${entry.currentStepNumber}|${entry.weeklyClearedCount}|${entry.weeklySolvedCount}|${entry.totalSolvedProblems}|${entry.recentClear?.clearedAt || ''}`;
      const existing = existingById.get(stu.id);
      const existingSig = existing
        ? `${existing.displayName || ''}|${existing.classGroup}|${existing.completedCount}|${existing.currentStepNumber}|${existing.weeklyClearedCount}|${existing.weeklySolvedCount}|${existing.totalSolvedProblems}|${existing.recentClear?.clearedAt || ''}`
        : '';
      if (existingSig === sig || syncedStandingHashRef.current.get(stu.id) === sig) continue;
      syncedStandingHashRef.current.set(stu.id, sig);
      void saveAnonymousStandingToFirestore(entry);
    }
  }, [user, students, progressStore, standingEntries, standingEntriesLoaded]);

  const refreshVariantPool = useCallback(() => {
    setVariantPool(loadSharedVariantPool());
  }, []);

  const persistIfFirebase = (prog: StudentProgress | undefined) => {
    if (isFirebaseConfigured && prog) {
      void saveStudentProgressToFirestore(prog);
    }
  };

  const handleDemoLogin = (account: UserAccount) => {
    if (!isFirebaseConfigured) {
      saveUserSession(account);
    }
    setUser(account);
  };

  const handleCompleteRoleSetup = async (payload: RoleSetupPayload) => {
    if (!pendingIdentity) return;
    const newAccount: UserAccount = {
      id: pendingIdentity.uid,
      name: payload.displayName,
      email: pendingIdentity.email,
      role: payload.role,
      classLabel: payload.classLabel,
      ...(payload.grade ? { grade: payload.grade } : {}),
      ...(payload.classNumber ? { classNumber: payload.classNumber } : {}),
      ...(payload.studentNumber ? { studentNumber: payload.studentNumber } : {}),
      initials: payload.displayName.slice(0, 1).toUpperCase(),
    };
    await ensureUserInFirestore(newAccount);
    setPendingIdentity(null);
    setUser(newAccount);
  };

  const handleLogout = () => {
    if (isFirebaseConfigured) {
      void signOutFirebase();
    } else {
      clearUserSession();
    }
    setTeacherViewMode('teacher');
    setPendingIdentity(null);
    setUser(null);
  };

  const friendDirectoryEntries = useMemo(() => {
    if (isFirebaseConfigured) {
      return standingEntries;
    }
    return students
      .filter((s) => progressStore[s.id])
      .map((s) => buildAnonymousStandingEntry(s, progressStore[s.id]));
  }, [standingEntries, students, progressStore]);

  // 教員が生徒体験モードのとき、クラスのテスト範囲があれば自動引き継ぎしてテストできるようにする
  const sampleTeacherTestScope = useMemo(() => {
    if (!user || user.role !== 'teacher') return undefined;
    for (const s of students) {
      const ts = progressStore[s.id]?.testScope;
      if (ts && ts.ranges?.length > 0) return ts;
    }
    return undefined;
  }, [user, students, progressStore]);

  const isTeacherPreviewingStudent =
    user?.role === 'teacher' && teacherViewMode === 'student';

  const currentStudentStandings = useMemo(() => {
    if (!user) return null;
    if (user.role === 'student') {
      const stuProg = progressStore[user.id] ?? createDefaultStudentProgress(user.id);
      const myEntry = buildAnonymousStandingEntry(user, stuProg);
      return computeStudentStandings(myEntry, friendDirectoryEntries);
    }
    if (teacherViewMode === 'student') {
      const myEntry = buildAnonymousStandingEntry(user, teacherPreviewProgress);
      return computeStudentStandings(myEntry, friendDirectoryEntries);
    }
    return null;
  }, [user, teacherViewMode, teacherPreviewProgress, friendDirectoryEntries, progressStore]);

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] text-xs font-medium text-neutral-500">
        読み込み中...
      </div>
    );
  }

  if (pendingIdentity && !user) {
    return (
      <RoleSetupView
        name={pendingIdentity.name}
        email={pendingIdentity.email}
        onComplete={handleCompleteRoleSetup}
        onCancel={handleLogout}
      />
    );
  }

  if (!user) {
    return <LoginView onDemoLogin={handleDemoLogin} />;
  }

  const effectiveRole: 'student' | 'teacher' = isTeacherPreviewingStudent
    ? 'student'
    : user.role;
  const isStudentView = effectiveRole === 'student';

  const currentStudentProgress: StudentProgress | null =
    user.role === 'student'
      ? progressStore[user.id] ?? createDefaultStudentProgress(user.id)
      : isTeacherPreviewingStudent
        ? {
            ...teacherPreviewProgress,
            studentId: user.id,
            ...(teacherPreviewProgress.testScope
              ? {}
              : sampleTeacherTestScope
                ? { testScope: sampleTeacherTestScope }
                : {}),
          }
        : null;

  const currentStepTitle =
    isStudentView && currentStudentProgress
      ? getStepSummary(currentStudentProgress.currentStepId).title
      : '教員管理';

  const applyStudentStoreMutation = (
    mutate: (base: ProgressMap, targetId: string) => ProgressMap
  ) => {
    if (!currentStudentProgress) return;
    if (isTeacherPreviewingStudent) {
      const tempBase: ProgressMap = { [user.id]: currentStudentProgress };
      const next = mutate(tempBase, user.id);
      if (next[user.id]) {
        saveTeacherPreview(next[user.id]);
      }
      return;
    }
    setProgressStore((prev) => {
      const base = prev[user.id]
        ? prev
        : { ...prev, [user.id]: currentStudentProgress };
      const next = mutate(base, user.id);
      persistIfFirebase(next[user.id]);
      return next;
    });
  };

  const handleUpdateUserProfile = async (updated: UserAccount) => {
    if (isFirebaseConfigured) {
      await ensureUserInFirestore(updated);
    }
    if (user && user.id === updated.id) {
      setUser(updated);
      if (!isFirebaseConfigured) {
        saveUserSession(updated);
      }
    }
    setStudents((prev) =>
      prev.map((s) => (s.id === updated.id ? updated : s))
    );
  };

  const normalizedGoogleKana = toHalfWidthKatakana(googleDisplayName || '');
  const lockedStudentGoogleKana = isHalfWidthKatakanaName(normalizedGoogleKana)
    ? normalizedGoogleKana
    : undefined;

  const handleStudentSelectStep = (stepId: string | null) => {
    if (
      stepId &&
      isStudentView &&
      currentStudentProgress?.freeSelectEnabled
    ) {
      applyStudentStoreMutation((base, uid) => assignStudentStep(base, uid, stepId));
      setStudentSelectedViewStepId(null);
    } else {
      setStudentSelectedViewStepId(stepId);
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6F4]">
      <Navbar
        user={user}
        effectiveRole={effectiveRole}
        onSwitchTeacherViewMode={
          user.role === 'teacher'
            ? (mode) => {
                setTeacherViewMode(mode);
                setStudentSelectedViewStepId(null);
              }
            : undefined
        }
        stepSubtitle={currentStepTitle}
        onOpenFeedback={() => setFeedbackOpen(true)}
        onOpenPrimeSearch={() => setPrimeSearchOpen(true)}
        onOpenProfileEdit={
          user.role === 'student' ? () => setProfileEditOpen(true) : undefined
        }
        studentProgress={currentStudentProgress}
        studentSelectedViewStepId={studentSelectedViewStepId}
        onStudentSelectViewStepId={handleStudentSelectStep}
        onOpenStudentGoalModal={
          isStudentView ? () => setStudentGoalModalOpen(true) : undefined
        }
        teacherNotificationCount={teacherOpenFeedbackCount}
        teacherNotificationActive={teacherNotificationsOpen}
        onToggleTeacherNotifications={
          user.role === 'teacher' && !isTeacherPreviewingStudent
            ? () => setTeacherNotificationsOpen((prev) => !prev)
            : undefined
        }
        onLogout={handleLogout}
      />

      {/* 教員アカウントの「生徒モード体験中」コントロールバー（本番データに影響せずテスト可能） */}
      {isTeacherPreviewingStudent && currentStudentProgress && (
        <div className="border-b border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-950">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-md bg-amber-500 px-2 py-0.5 text-[10px] font-black text-white">
                生徒体験モード
              </span>
              <span className="font-semibold">
                教員テスト用サンドボックス（ここでの解答・進捗は本番の生徒データやランキングには反映されません）
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  saveTeacherPreview({
                    ...currentStudentProgress,
                    freeSelectEnabled: !currentStudentProgress.freeSelectEnabled,
                  })
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  currentStudentProgress.freeSelectEnabled
                    ? 'border-teal-600 bg-teal-700 text-white'
                    : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                }`}
              >
                自由選択: {currentStudentProgress.freeSelectEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() =>
                  saveTeacherPreview({
                    ...currentStudentProgress,
                    selfStudyEnabled: !currentStudentProgress.selfStudyEnabled,
                  })
                }
                className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                  currentStudentProgress.selfStudyEnabled
                    ? 'border-teal-600 bg-teal-700 text-white'
                    : 'border-amber-300 bg-white text-amber-900 hover:bg-amber-100'
                }`}
              >
                自習モード: {currentStudentProgress.selfStudyEnabled ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => {
                  saveTeacherPreview(createTeacherPreviewProgress(user.id));
                  setStudentSelectedViewStepId(null);
                }}
                className="rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 hover:bg-amber-100"
              >
                テスト進捗リセット
              </button>
              <button
                type="button"
                onClick={() => {
                  setTeacherViewMode('teacher');
                  setStudentSelectedViewStepId(null);
                }}
                className="rounded-lg bg-slate-900 px-3 py-1 text-[11px] font-black text-white hover:bg-slate-800"
              >
                教員モードへ戻る
              </button>
            </div>
          </div>
        </div>
      )}

      {primeSearchOpen && (
        <PrimeSearchModal
          role={effectiveRole}
          studentProgress={currentStudentProgress}
          onSelectStep={isStudentView ? handleStudentSelectStep : undefined}
          onClose={() => setPrimeSearchOpen(false)}
        />
      )}

      {studentGoalModalOpen && isStudentView && currentStudentProgress && (
        <StudyGoalModal
          studentName={user.name}
          progress={currentStudentProgress}
          editorRole="student"
          onSave={(goal) => {
            applyStudentStoreMutation((base, uid) =>
              updateStudentStudyGoal(base, uid, goal)
            );
          }}
          onClose={() => setStudentGoalModalOpen(false)}
        />
      )}

      {profileEditOpen && user.role === 'student' && (
        <StudentProfileModal
          student={user}
          allowNameEdit={!lockedStudentGoogleKana}
          lockedGoogleKanaName={lockedStudentGoogleKana}
          editorRole="student"
          onSave={handleUpdateUserProfile}
          onClose={() => setProfileEditOpen(false)}
        />
      )}

      {feedbackOpen && (
        <FeedbackModal
          user={user}
          currentStepId={currentStudentProgress?.currentStepId}
          currentStepTitle={currentStepTitle}
          onClose={() => setFeedbackOpen(false)}
        />
      )}

      {isStudentView && currentStudentProgress ? (
        <StudentDashboard
          user={user}
          progress={currentStudentProgress}
          standings={currentStudentStandings}
          friendEntries={friendDirectoryEntries}
          friendNices={friendNices}
          onToggleFavoriteFriend={(friendId) => {
            applyStudentStoreMutation((base, uid) =>
              toggleFavoriteFriend(base, uid, friendId)
            );
          }}
          onToggleFriendNice={(friend) => {
            if (!friend.recentClear || friend.studentId === user.id) return;
            const niceId = buildFriendNiceId(
              friend.studentId,
              user.id,
              friend.recentClear.clearedAt
            );
            const already = friendNices.some((n) => n.id === niceId);
            if (already) {
              setFriendNices((prev) => prev.filter((n) => n.id !== niceId));
              if (!isTeacherPreviewingStudent) {
                void removeFriendNiceFromFirestore(niceId);
              }
            } else {
              const reaction: FriendNiceReaction = {
                id: niceId,
                targetStudentId: friend.studentId,
                fromStudentId: user.id,
                fromDisplayName: (user.name || '生徒').slice(0, 100),
                stepNumber: friend.recentClear.stepNumber,
                clearedAt: friend.recentClear.clearedAt,
                createdAt: new Date().toISOString(),
              };
              setFriendNices((prev) => [...prev.filter((n) => n.id !== niceId), reaction]);
              if (!isTeacherPreviewingStudent) {
                void sendFriendNiceToFirestore(reaction);
              }
            }
          }}
          selectedViewStepId={studentSelectedViewStepId}
          onSelectViewStepId={setStudentSelectedViewStepId}
          onRateClarity={(stepId, score) => {
            applyStudentStoreMutation((base, uid) =>
              recordClarityRating(base, uid, stepId, score)
            );
          }}
          onAddConfusionNote={(stepId, note) => {
            applyStudentStoreMutation((base, uid) =>
              recordConfusionNote(base, uid, stepId, note)
            );
          }}
          onSelfGradeSubmit={(stepId, correctCount, totalCount, variantId) => {
            const accuracyPercent = Math.round((correctCount / totalCount) * 100);
            if (isTeacherPreviewingStudent) {
              const tempBase: ProgressMap = { [user.id]: currentStudentProgress };
              const result = submitStepAttempt(tempBase, {
                studentId: user.id,
                stepId,
                accuracyPercent,
                correctCount,
                totalCount,
                mode: 'self-study',
                approvedBy: `${user.name}（生徒体験テスト）`,
                variantId,
              });
              if (result.store[user.id]) {
                saveTeacherPreview(result.store[user.id]);
              }
              return { passed: result.passed, nextStepId: result.nextStepId };
            }
            const base = progressStore[user.id]
              ? progressStore
              : { ...progressStore, [user.id]: currentStudentProgress };
            const result = submitStepAttempt(base, {
              studentId: user.id,
              stepId,
              accuracyPercent,
              correctCount,
              totalCount,
              mode: 'self-study',
              approvedBy: `${user.name}（自習自己採点）`,
              variantId,
            });
            setProgressStore(result.store);
            persistIfFirebase(result.store[user.id]);
            if (isFirebaseConfigured && result.newRemediationOutcome) {
              void saveRemediationOutcomeToFirestore(result.newRemediationOutcome);
            }
            return { passed: result.passed, nextStepId: result.nextStepId };
          }}
          onStartRemediation={(
            remediationStepId,
            fromTargetStepId,
            lastAccuracy,
            studentReason
          ) => {
            applyStudentStoreMutation((base, uid) => {
              const withNote = studentReason
                ? recordConfusionNote(
                    base,
                    uid,
                    fromTargetStepId,
                    `[つまずき診断] ${studentReason}`
                  )
                : base;
              return assignStudentStep(withNote, uid, remediationStepId, {
                fromTargetStepId,
                lastAccuracy,
              });
            });
          }}
          onSelectVariantNumber={(stepId, variantNumber) => {
            applyStudentStoreMutation((base, uid) =>
              setActiveVariantForStep(base, uid, stepId, variantNumber)
            );
          }}
          onVariantPoolChanged={refreshVariantPool}
        />
      ) : (
        <TeacherDashboard
          teacher={user}
          students={students}
          progressStore={progressStore}
          variantPool={variantPool}
          notificationsOpen={teacherNotificationsOpen}
          onNotificationsOpenChange={setTeacherNotificationsOpen}
          onOpenFeedbackCountChange={setTeacherOpenFeedbackCount}
          onApproveStep={(studentId, stepId, accuracyPercent, comment, correctCount) => {
            const totalCount = getStepSummary(stepId).questionCount;
            const resolvedCorrect =
              correctCount !== undefined
                ? correctCount
                : Math.round((accuracyPercent / 100) * totalCount);
            const result = submitStepAttempt(progressStore, {
              studentId,
              stepId,
              accuracyPercent,
              correctCount: resolvedCorrect,
              totalCount,
              mode: 'teacher',
              approvedBy: user.name,
              comment,
            });
            setProgressStore(result.store);
            persistIfFirebase(result.store[studentId]);
            if (isFirebaseConfigured && result.newRemediationOutcome) {
              void saveRemediationOutcomeToFirestore(result.newRemediationOutcome);
            }
            return { passed: result.passed };
          }}
          onAssignStep={(studentId, stepId, remediationMeta) => {
            setProgressStore((prev) => {
              const next = assignStudentStep(prev, studentId, stepId, remediationMeta);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onToggleSelfStudy={(studentId, enabled) => {
            setProgressStore((prev) => {
              const next = toggleStudentSelfStudy(prev, studentId, enabled);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onBulkToggleSelfStudy={(enabled, targetStudentIds) => {
            let next = progressStore;
            const ids = targetStudentIds ?? students.map((s) => s.id);
            for (const sid of ids) {
              next = toggleStudentSelfStudy(next, sid, enabled);
              persistIfFirebase(next[sid]);
            }
            setProgressStore(next);
          }}
          onToggleFreeSelect={(studentId, enabled) => {
            setProgressStore((prev) => {
              const next = toggleStudentFreeSelect(prev, studentId, enabled);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onBulkToggleFreeSelect={(enabled, targetStudentIds) => {
            let next = progressStore;
            const ids = targetStudentIds ?? students.map((s) => s.id);
            for (const sid of ids) {
              next = toggleStudentFreeSelect(next, sid, enabled);
              persistIfFirebase(next[sid]);
            }
            setProgressStore(next);
          }}
          onResolveFirstLoginFreeSelect={(decisions) => {
            let next = progressStore;
            for (const [stuId, allowFree] of Object.entries(decisions)) {
              next = toggleStudentFreeSelect(next, stuId, allowFree);
              persistIfFirebase(next[stuId]);
            }
            setProgressStore(next);
          }}
          onUpdatePassThreshold={(studentId, threshold) => {
            setProgressStore((prev) => {
              const next = updateStudentPassThreshold(prev, studentId, threshold);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onUpdateStudyGoal={(studentId, goal) => {
            setProgressStore((prev) => {
              const next = updateStudentStudyGoal(prev, studentId, goal);
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onToggleFollowUpAck={(studentId, acknowledged) => {
            setProgressStore((prev) => {
              const next = setStudentFollowUpAcknowledged(
                prev,
                studentId,
                acknowledged ? user.name : null
              );
              persistIfFirebase(next[studentId]);
              return next;
            });
          }}
          onBulkUpdateTestScope={(studentIds, scope) => {
            setProgressStore((prev) => {
              let next = prev;
              for (const sid of studentIds) {
                next = updateStudentTestScope(next, sid, scope);
                persistIfFirebase(next[sid]);
              }
              return next;
            });
          }}
          onUpdateStudentProfile={handleUpdateUserProfile}
          onPromoteStudentToTeacher={async (stu) => {
            await promoteStudentToTeacherInFirestore(stu);
            setStudents((prev) => prev.filter((s) => s.id !== stu.id));
            setStandingEntries((prev) => prev.filter((e) => e.studentId !== stu.id));
          }}
          onBatchPurgeDateRecords={async (targetDateJst, studentIds) => {
            const nextStore: ProgressMap = { ...progressStore };
            const writes: Array<Promise<void>> = [];
            for (const sid of studentIds) {
              const cur = nextStore[sid];
              if (!cur) continue;
              const cleaned = purgeDateRecordsForStudent(cur, targetDateJst);
              nextStore[sid] = cleaned;
              if (isFirebaseConfigured) {
                writes.push(saveStudentProgressToFirestore(cleaned));
              }
            }
            saveProgressStore(nextStore);
            setProgressStore(nextStore);
            if (writes.length > 0) {
              await Promise.all(writes);
            }
          }}
          onResetDemo={() => setProgressStore(resetProgressStore())}
        />
      )}
    </div>
  );
}

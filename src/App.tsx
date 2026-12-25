import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { LoginView } from './components/LoginView';
import { Navbar } from './components/Navbar';
import { RoleSetupView, type RoleSetupPayload } from './components/RoleSetupView';

// 教員・生徒ビューとモーダルを動的分割（生徒は教員用コードを一切ダウンロードしない）
const TeacherDashboard = lazy(() =>
  import('./components/TeacherDashboard').then((m) => ({ default: m.TeacherDashboard }))
);
const StudentDashboard = lazy(() =>
  import('./components/StudentDashboard').then((m) => ({ default: m.StudentDashboard }))
);
const FeedbackModal = lazy(() =>
  import('./components/FeedbackModal').then((m) => ({ default: m.FeedbackModal }))
);
const PrimeSearchModal = lazy(() =>
  import('./components/PrimeSearchModal').then((m) => ({ default: m.PrimeSearchModal }))
);
const StudentProfileModal = lazy(() =>
  import('./components/StudentProfileModal').then((m) => ({ default: m.StudentProfileModal }))
);
const StudentStepPickerModal = lazy(() =>
  import('./components/StudentStepPickerModal').then((m) => ({ default: m.StudentStepPickerModal }))
);
const StudyGoalModal = lazy(() =>
  import('./components/StudyGoalModal').then((m) => ({ default: m.StudyGoalModal }))
);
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
import { getStepSummary, resolveStepId } from './lib/contentLoader';
import { isFirebaseConfigured } from './lib/firebase';
import {
  createDefaultStudentProgress,
  deleteTeacherGroupFromFirestore,
  ensureUserInFirestore,
  fetchAnonymousStandingsOnce,
  fetchFriendNicesOnce,
  fetchSharedVariantsOnce,
  fetchTeacherGroupsOnce,
  fetchUserProfileWithStatus,
  promoteStudentToTeacherInFirestore,
  removeFriendNiceFromFirestore,
  saveAnonymousStandingToFirestore,
  saveRemediationOutcomeToFirestore,
  saveStudentProgressToFirestore,
  saveTeacherGroupToFirestore,
  sendFriendNiceToFirestore,
  subscribeSingleStudentProgress,
  subscribeTeacherDashboardData,
  updateStudentActiveViewingStepInFirestore,
  type SyncConnectionStatus,
} from './lib/firestoreSync';
import {
  buildMoshi2025K1JanGroup,
  MOSHI_2025_K1_JAN_GROUP_ID,
} from './lib/presetGroups';
import {
  expandStepRangesToStepIds,
  getStudentAssignments,
} from './lib/testScopeUtils';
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
  updateStudentSelfStudyBlockedRanges,
  updateStudentStudyGoal,
  updateStudentTestScope,
  type ProgressMap,
} from './lib/store';
import {
  clearPendingProgress,
  hasProgressDiffFromRemote,
  loadPendingProgress,
  mergePendingWithRemote,
  savePendingProgress,
} from './lib/pendingProgressSync';
import {
  loadSharedVariantPool,
  saveSharedVariantPool,
} from './lib/variantStore';
import type {
  StudentProgress,
  TeacherGroup,
  UserAccount,
  VariantProblemSet,
} from './types/curriculum';

const TEACHER_PREVIEW_STORAGE_KEY = 'mathstep_teacher_preview_progress_v1';
const USER_PROFILE_CACHE_PREFIX = 'mathstep_user_profile_v1:';
const STUDENT_PROGRESS_CACHE_PREFIX = 'mathstep_student_progress_v1:';
const LEGACY_TEACHER_SNAPSHOT_CACHE_PREFIX = 'mathstep_teacher_snapshot_v1:';

function loadCachedUserProfile(uid: string): UserAccount | null {
  try {
    const raw = localStorage.getItem(`${USER_PROFILE_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as UserAccount;
    if (parsed && parsed.id === uid && (parsed.role === 'student' || parsed.role === 'teacher')) {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function saveCachedUserProfile(profile: UserAccount): void {
  try {
    localStorage.setItem(`${USER_PROFILE_CACHE_PREFIX}${profile.id}`, JSON.stringify(profile));
  } catch {
    // ignore
  }
}

function loadCachedStudentProgress(uid: string): StudentProgress | null {
  try {
    const raw = localStorage.getItem(`${STUDENT_PROGRESS_CACHE_PREFIX}${uid}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as StudentProgress;
    if (parsed && parsed.studentId === uid && typeof parsed.currentStepId === 'string') {
      return parsed;
    }
  } catch {
    // ignore
  }
  return null;
}

function saveCachedStudentProgress(progress: StudentProgress): void {
  try {
    localStorage.setItem(
      `${STUDENT_PROGRESS_CACHE_PREFIX}${progress.studentId}`,
      JSON.stringify(progress)
    );
  } catch {
    // ignore
  }
}

function clearCachedDataForUser(uid: string | undefined): void {
  if (!uid) return;
  try {
    localStorage.removeItem(`${USER_PROFILE_CACHE_PREFIX}${uid}`);
    localStorage.removeItem(`${STUDENT_PROGRESS_CACHE_PREFIX}${uid}`);
    localStorage.removeItem(`${LEGACY_TEACHER_SNAPSHOT_CACHE_PREFIX}${uid}`);
  } catch {
    // ignore
  }
}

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
  const [profileSyncErrorIdentity, setProfileSyncErrorIdentity] =
    useState<FirebaseIdentity | null>(null);
  const [authReady, setAuthReady] = useState<boolean>(!isFirebaseConfigured);
  const [studentProgressLoaded, setStudentProgressLoaded] = useState<boolean>(!isFirebaseConfigured);
  const [studentProgressSyncedFromServer, setStudentProgressSyncedFromServer] = useState<boolean>(
    !isFirebaseConfigured
  );
  const [teacherDataLoaded, setTeacherDataLoaded] = useState<boolean>(!isFirebaseConfigured);
  const [listenerSyncStatus, setListenerSyncStatus] = useState<SyncConnectionStatus>({
    reconnecting: false,
  });
  const [syncBannerVisible, setSyncBannerVisible] = useState<boolean>(false);
  const [syncBannerDismissed, setSyncBannerDismissed] = useState<boolean>(false);
  const [syncRetryNonce, setSyncRetryNonce] = useState<number>(0);
  const [pendingProgressInfo, setPendingProgressInfo] = useState<{
    savedAt: string;
    errorCode?: string;
  } | null>(null);
  const [pendingSyncing, setPendingSyncing] = useState<boolean>(false);
  const [pendingRecoveredToast, setPendingRecoveredToast] = useState<string | null>(null);
  const lastPendingFlushAtRef = useRef<number>(0);
  const latestStudentWriteSeqRef = useRef<number>(0);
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
  const [stepPickerOpen, setStepPickerOpen] = useState(false);
  const [primeSearchOpen, setPrimeSearchOpen] = useState(false);
  const [teacherGroups, setTeacherGroups] = useState<TeacherGroup[]>([]);
  const [studentSelectedViewStepId, setStudentSelectedViewStepId] = useState<string | null>(null);
  const [studentActiveAssignmentId, setStudentActiveAssignmentId] = useState<string | null>(null);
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
  const authRequestSeqRef = useRef<number>(0);

  const saveTeacherPreview = useCallback((next: StudentProgress) => {
    setTeacherPreviewProgress(next);
    try {
      localStorage.setItem(TEACHER_PREVIEW_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }, []);

  const syncUserProfileForIdentity = useCallback(
    async (identity: FirebaseIdentity, requestSeq: number) => {
      const cachedProfile = loadCachedUserProfile(identity.uid);
      if (cachedProfile) {
        // キャッシュ済みユーザーは即座にログイン状態を復元し、登録画面への誤遷移や待ち時間を無くす
        setUser(cachedProfile);
        setPendingIdentity(null);
        setProfileSyncErrorIdentity(null);
        setAuthReady(true);
      }

      const result = await fetchUserProfileWithStatus(identity.uid);
      if (authRequestSeqRef.current !== requestSeq) return;

      if (result.status === 'found') {
        const profile = result.user;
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
          saveCachedUserProfile(syncedProfile);
          setUser(syncedProfile);
          setPendingIdentity(null);
          setProfileSyncErrorIdentity(null);
          void ensureUserInFirestore(syncedProfile).catch(() => {});
        } else {
          saveCachedUserProfile(profile);
          setUser(profile);
          setPendingIdentity(null);
          setProfileSyncErrorIdentity(null);
        }
      } else if (result.status === 'not_found') {
        // サーバーが明確に「未登録」と返答したときだけアカウント登録画面へ案内する
        clearCachedDataForUser(identity.uid);
        setUser(null);
        setPendingIdentity(identity);
        setProfileSyncErrorIdentity(null);
      } else {
        // 一時的な通信エラー・アップデート直後の接続揺らぎでは絶対に新規登録画面へ飛ばさない
        // ※ キャッシュ済みユーザーはそのまま利用継続し、クラウド疎通状態はリアルタイム購読側で正確に監視する
        if (!cachedProfile) {
          setUser(null);
          setPendingIdentity(null);
          setProfileSyncErrorIdentity(identity);
        }
      }
      setAuthReady(true);
    },
    []
  );

  // Subscribe to Firebase Auth state
  useEffect(() => {
    if (!isFirebaseConfigured) return;
    const unsub = subscribeFirebaseAuth((identity) => {
      const seq = authRequestSeqRef.current + 1;
      authRequestSeqRef.current = seq;

      if (!identity) {
        setUser(null);
        setPendingIdentity(null);
        setProfileSyncErrorIdentity(null);
        setGoogleDisplayName('');
        setListenerSyncStatus({ reconnecting: false });
        setStudentProgressLoaded(false);
        setTeacherDataLoaded(false);
        setAuthReady(true);
        return;
      }

      setGoogleDisplayName(identity.name || '');
      void syncUserProfileForIdentity(identity, seq);
    });
    return unsub;
  }, [syncUserProfileForIdentity]);

  // 初回プロフィール取得エラー時のみ4秒ごとに自動再接続（登録画面には絶対に飛ばさない）
  useEffect(() => {
    if (!profileSyncErrorIdentity || user) return;
    const timer = setInterval(() => {
      const seq = authRequestSeqRef.current + 1;
      authRequestSeqRef.current = seq;
      void syncUserProfileForIdentity(profileSyncErrorIdentity, seq);
    }, 4000);
    return () => clearInterval(timer);
  }, [profileSyncErrorIdentity, user, syncUserProfileForIdentity]);

  // 同期バナーのデバウンス制御（3秒未満の一瞬の接続揺らぎではバナーを出さない）
  useEffect(() => {
    if (!listenerSyncStatus.reconnecting && !listenerSyncStatus.stalled) {
      setSyncBannerVisible(false);
      setSyncBannerDismissed(false);
      return;
    }
    if (listenerSyncStatus.stalled) {
      setSyncBannerVisible(true);
      return;
    }
    const timer = setTimeout(() => {
      setSyncBannerVisible(true);
    }, 3000);
    return () => clearTimeout(timer);
  }, [listenerSyncStatus.reconnecting, listenerSyncStatus.stalled]);

  const flushPendingStudentProgress = useCallback(
    async (
      studentId: string,
      overrideProgress?: StudentProgress,
      options?: { manual?: boolean }
    ) => {
      if (!isFirebaseConfigured) return;
      const now = Date.now();
      if (!options?.manual && now - lastPendingFlushAtRef.current < 15_000) {
        return;
      }
      const pendingEnv = loadPendingProgress(studentId);
      const targetProgress = overrideProgress ?? pendingEnv?.progress;
      if (!targetProgress) {
        setPendingProgressInfo(null);
        return;
      }

      lastPendingFlushAtRef.current = now;
      setPendingSyncing(true);
      const writeSeq = latestStudentWriteSeqRef.current;
      const res = await saveStudentProgressToFirestore(targetProgress);
      setPendingSyncing(false);

      if (res.ok) {
        // 送信中に別の新しい解答操作が発生していなければ未送信フラグを解除
        if (latestStudentWriteSeqRef.current === writeSeq) {
          clearPendingProgress(studentId);
          setPendingProgressInfo(null);
          setPendingRecoveredToast('端末に保護していた進捗をクラウドへ自動同期しました！');
          setTimeout(() => setPendingRecoveredToast(null), 5000);
        }
      } else {
        savePendingProgress(targetProgress, res.errorCode);
        setPendingProgressInfo({
          savedAt: new Date().toISOString(),
          errorCode: res.errorCode,
        });
      }
    },
    []
  );

  // Subscribe to Firestore real-time data based on role (通信量・動作負荷を徹底最適化)
  const userId = user?.id ?? null;
  const userRole = user?.role ?? null;
  useEffect(() => {
    if (!isFirebaseConfigured || !userId || !userRole) return;
    setStandingEntriesLoaded(false);
    setListenerSyncStatus({ reconnecting: false });

    if (userRole === 'student') {
      // 未送信の保護データがあれば最優先で復元（クラウド側が古くても絶対に巻き戻さない）
      const pendingEnv = loadPendingProgress(userId);
      const cachedProg = pendingEnv?.progress ?? loadCachedStudentProgress(userId);
      if (cachedProg) {
        setProgressStore((prev) => ({ ...prev, [userId]: cachedProg }));
      }
      if (pendingEnv) {
        setPendingProgressInfo({
          savedAt: pendingEnv.savedAt,
          errorCode: pendingEnv.errorCode,
        });
      } else {
        setPendingProgressInfo(null);
      }
      setStudentProgressLoaded(Boolean(cachedProg));
      setStudentProgressSyncedFromServer(false);

      // 自分の進捗（1ドキュメントのみ）をリアルタイム購読
      const unsubProg = subscribeSingleStudentProgress(
        userId,
        (remoteProg, meta) => {
          const isFromServer = !meta?.fromCache;
          const latestPending = loadPendingProgress(userId);
          if (latestPending) {
            // 未送信進捗がある間は古いサーバーデータで上書きせず、安全マージして自動再送信する
            const merged = mergePendingWithRemote(remoteProg, latestPending.progress);
            saveCachedStudentProgress(merged);
            setProgressStore((prev) => ({ ...prev, [userId]: merged }));
            setStudentProgressLoaded(true);
            if (isFromServer) setStudentProgressSyncedFromServer(true);

            if (hasProgressDiffFromRemote(remoteProg, merged)) {
              savePendingProgress(merged, latestPending.errorCode);
              void flushPendingStudentProgress(userId, merged);
            } else {
              clearPendingProgress(userId);
              setPendingProgressInfo(null);
            }
            return;
          }

          saveCachedStudentProgress(remoteProg);
          setProgressStore((prev) => ({ ...prev, [userId]: remoteProg }));
          setStudentProgressLoaded(true);
          if (isFromServer) setStudentProgressSyncedFromServer(true);
        },
        (status) => {
          setListenerSyncStatus(status);
        }
      );

      // 立ち位置・フレンド一覧とナイスは常時 onSnapshot を廃止（N^2 fan-out 読み取りを完全削減）
      // ログイン時に1回取得＋アクティブ時のみ5分間隔で緩やかに更新する
      let cancelled = false;
      const loadSocialOnce = () => {
        if (cancelled) return;
        void fetchAnonymousStandingsOnce()
          .then((entries) => {
            if (cancelled) return;
            setStandingEntries(entries);
            setStandingEntriesLoaded(true);
          })
          .catch(() => {});
        void fetchFriendNicesOnce()
          .then((nices) => {
            if (cancelled) return;
            setFriendNices(nices);
          })
          .catch(() => {});
      };
      loadSocialOnce();
      const socialTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.hidden) return;
        loadSocialOnce();
      }, 5 * 60 * 1000);

      return () => {
        cancelled = true;
        clearInterval(socialTimer);
        unsubProg();
        setListenerSyncStatus({ reconnecting: false });
      };
    }

    // 教員：旧バージョンの重い localStorage スナップショットがあれば掃除し、
    // 非同期・高速な Firestore IndexedDB 永続キャッシュに一本化する
    try {
      localStorage.removeItem(`${LEGACY_TEACHER_SNAPSHOT_CACHE_PREFIX}${userId}`);
    } catch {
      // ignore
    }

    // 教員は生徒一覧＋進捗のみ購読（共有類題はタブを開いたときだけオンデマンド取得・ランキング二重購読は廃止）
    const unsubTeacher = subscribeTeacherDashboardData(
      (remoteStudents, remoteProgress) => {
        setStudents(remoteStudents);
        setProgressStore(remoteProgress);
        setTeacherDataLoaded(true);
      },
      (status) => {
        setListenerSyncStatus(status);
      }
    );
    return () => {
      unsubTeacher();
      setListenerSyncStatus({ reconnecting: false });
    };
  }, [userId, userRole, syncRetryNonce, flushPendingStudentProgress]);

  // 教員グループ（複数所属・色分け課題）をログイン時に1回取得（ファンアウト課金ゼロ）
  // 教員初回表示時、模試対策プリセットグループが未作成であれば1回だけ自動登録する
  useEffect(() => {
    if (!userId || !user) {
      setTeacherGroups([]);
      return;
    }
    let cancelled = false;
    void fetchTeacherGroupsOnce()
      .then(async (list) => {
        if (cancelled) return;
        const seedKey = 'mathstep_seeded_grp_2025_k1_jan_moshi_v2';
        const alreadyExists = list.some((g) => g.id === MOSHI_2025_K1_JAN_GROUP_ID);
        let alreadySeeded = false;
        try {
          alreadySeeded = localStorage.getItem(seedKey) === '1';
        } catch {
          // ignore
        }

        if (user.role === 'teacher' && !alreadyExists && !alreadySeeded) {
          const preset = buildMoshi2025K1JanGroup(user);
          try {
            await saveTeacherGroupToFirestore(preset);
            try {
              localStorage.setItem(seedKey, '1');
            } catch {
              // ignore
            }
            if (!cancelled) {
              setTeacherGroups([...list, preset]);
            }
            return;
          } catch (err) {
            console.warn('[Firestore] 模試対策グループの自動登録をスキップしました:', err);
          }
        }
        if (alreadyExists) {
          try {
            localStorage.setItem(seedKey, '1');
          } catch {
            // ignore
          }
        }
        setTeacherGroups(list);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, userRole, syncRetryNonce]);

  const handleSaveTeacherGroup = useCallback(async (group: TeacherGroup) => {
    await saveTeacherGroupToFirestore(group);
    setTeacherGroups((prev) => {
      const exists = prev.some((g) => g.id === group.id);
      if (exists) {
        return prev.map((g) => (g.id === group.id ? group : g));
      }
      return [...prev, group];
    });
  }, []);

  const handleDeleteTeacherGroup = useCallback(async (groupId: string) => {
    await deleteTeacherGroupFromFirestore(groupId);
    setTeacherGroups((prev) => prev.filter((g) => g.id !== groupId));
  }, []);

  // ログイン生徒の「課題モード（activeAssignmentId）」と表示ステップを端末に記憶（再読込ややり直し生成を跨いでも維持）
  const hydratedAssignmentUserRef = useRef<string | null>(null);
  useEffect(() => {
    if (!userId) {
      hydratedAssignmentUserRef.current = null;
      setStudentActiveAssignmentId(null);
      setStudentSelectedViewStepId(null);
      return;
    }
    try {
      const savedAssign = localStorage.getItem(`mathstep_active_assignment_v1_${userId}`);
      const savedStep = localStorage.getItem(`mathstep_active_view_step_v1_${userId}`);
      setStudentActiveAssignmentId(savedAssign || null);
      setStudentSelectedViewStepId(savedAssign && savedStep ? savedStep : null);
    } catch {
      // ignore
    }
    hydratedAssignmentUserRef.current = userId;
  }, [userId]);

  useEffect(() => {
    if (!userId || hydratedAssignmentUserRef.current !== userId) return;
    try {
      if (studentActiveAssignmentId) {
        localStorage.setItem(`mathstep_active_assignment_v1_${userId}`, studentActiveAssignmentId);
      } else {
        localStorage.removeItem(`mathstep_active_assignment_v1_${userId}`);
      }
      if (studentActiveAssignmentId && studentSelectedViewStepId) {
        localStorage.setItem(`mathstep_active_view_step_v1_${userId}`, studentSelectedViewStepId);
      } else {
        localStorage.removeItem(`mathstep_active_view_step_v1_${userId}`);
      }
    } catch {
      // ignore
    }
  }, [userId, studentActiveAssignmentId, studentSelectedViewStepId]);

  // 生徒に未送信の保護進捗がある場合、オンライン復帰やタブ再表示時に自動でクラウド再送信を試みる
  useEffect(() => {
    if (!isFirebaseConfigured || !userId || userRole !== 'student' || !pendingProgressInfo) {
      return;
    }
    const triggerFlush = () => {
      if (typeof document !== 'undefined' && document.hidden) return;
      void flushPendingStudentProgress(userId);
    };
    window.addEventListener('online', triggerFlush);
    document.addEventListener('visibilitychange', triggerFlush);
    return () => {
      window.removeEventListener('online', triggerFlush);
      document.removeEventListener('visibilitychange', triggerFlush);
    };
  }, [userId, userRole, pendingProgressInfo, flushPendingStudentProgress]);

  // 教員が「生徒体験モード」を開いたときだけ立ち位置・ナイス一覧を1回取得（常時購読しない）
  useEffect(() => {
    if (!isFirebaseConfigured || !userId || userRole !== 'teacher' || teacherViewMode !== 'student') {
      return;
    }
    let cancelled = false;
    void fetchAnonymousStandingsOnce()
      .then((entries) => {
        if (!cancelled) {
          setStandingEntries(entries);
          setStandingEntriesLoaded(true);
        }
      })
      .catch(() => {});
    void fetchFriendNicesOnce()
      .then((nices) => {
        if (!cancelled) setFriendNices(nices);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, userRole, teacherViewMode]);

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
    setStandingEntries((prev) => [
      ...prev.filter((e) => e.studentId !== entry.studentId),
      entry,
    ]);
    void saveAnonymousStandingToFirestore(entry);
  }, [user, activeStudentProgressForSync, standingEntries, standingEntriesLoaded]);

  // 生徒がいま画面で開いて取り組んでいるステップID（自由選択・グループ課題・通常進度）を軽量同期
  // → 教員が「〇付け」を開いたとき、生徒が現在取り組んでいる正確なステップの解答を即表示できる
  const lastSyncedViewingStepRef = useRef<string | null>(null);
  useEffect(() => {
    if (
      !user ||
      user.role !== 'student' ||
      !activeStudentProgressForSync ||
      (isFirebaseConfigured && !studentProgressLoaded)
    ) {
      return;
    }
    const viewingStepId = resolveStepId(
      studentSelectedViewStepId ?? activeStudentProgressForSync.currentStepId
    );
    const syncKey = `${user.id}:${viewingStepId}`;
    if (activeStudentProgressForSync.activeViewingStepId === viewingStepId) {
      lastSyncedViewingStepRef.current = syncKey;
      return;
    }
    if (lastSyncedViewingStepRef.current === syncKey) return;
    lastSyncedViewingStepRef.current = syncKey;

    const nowIso = new Date().toISOString();
    const updatedProg: StudentProgress = {
      ...activeStudentProgressForSync,
      activeViewingStepId: viewingStepId,
      activeViewingUpdatedAt: nowIso,
    };
    saveCachedStudentProgress(updatedProg);
    setProgressStore((prev) => ({ ...prev, [user.id]: updatedProg }));

    if (isFirebaseConfigured) {
      void updateStudentActiveViewingStepInFirestore(
        user.id,
        viewingStepId,
        nowIso,
        updatedProg
      );
    }
  }, [
    user,
    activeStudentProgressForSync,
    studentSelectedViewStepId,
    studentProgressLoaded,
  ]);

  const refreshVariantPool = useCallback(() => {
    setVariantPool(loadSharedVariantPool());
  }, []);

  // 教員が「共有類題バンク」タブを開いたときだけオンデマンドで1回取得する
  const loadSharedVariantsForTeacher = useCallback(async () => {
    if (!isFirebaseConfigured) {
      setVariantPool(loadSharedVariantPool());
      return;
    }
    try {
      const remoteVariants = await fetchSharedVariantsOnce();
      setVariantPool(remoteVariants);
      saveSharedVariantPool(remoteVariants);
    } catch (err) {
      console.warn('[Firestore] 共有類題一覧の取得に失敗しました:', err);
    }
  }, []);

  const persistIfFirebase = (prog: StudentProgress | undefined) => {
    if (!isFirebaseConfigured || !prog) return;
    saveCachedStudentProgress(prog);

    const isSelfStudentWrite = user?.role === 'student' && prog.studentId === user.id;
    if (isSelfStudentWrite) {
      // まず端末へ保護保存してからクラウド送信（通信障害・クォータ上限でも絶対に消えない）
      const writeSeq = latestStudentWriteSeqRef.current + 1;
      latestStudentWriteSeqRef.current = writeSeq;
      savePendingProgress(prog);
      void saveStudentProgressToFirestore(prog).then((res) => {
        if (res.ok) {
          if (latestStudentWriteSeqRef.current === writeSeq) {
            clearPendingProgress(prog.studentId);
            setPendingProgressInfo(null);
          }
        } else {
          savePendingProgress(prog, res.errorCode);
          setPendingProgressInfo({
            savedAt: new Date().toISOString(),
            errorCode: res.errorCode,
          });
        }
      });
      return;
    }

    void saveStudentProgressToFirestore(prog);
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
    saveCachedUserProfile(newAccount);
    setPendingIdentity(null);
    setProfileSyncErrorIdentity(null);
    setUser(newAccount);
  };

  const handleLogout = () => {
    clearCachedDataForUser(user?.id ?? profileSyncErrorIdentity?.uid);
    if (isFirebaseConfigured) {
      void signOutFirebase();
    } else {
      clearUserSession();
    }
    setTeacherViewMode('teacher');
    setPendingIdentity(null);
    setProfileSyncErrorIdentity(null);
    setStudents([]);
    setProgressStore(isFirebaseConfigured ? {} : loadProgressStore());
    setStudentProgressLoaded(!isFirebaseConfigured);
    setTeacherDataLoaded(!isFirebaseConfigured);
    setListenerSyncStatus({ reconnecting: false });
    setSyncBannerVisible(false);
    setSyncBannerDismissed(false);
    setPendingProgressInfo(null);
    setPendingRecoveredToast(null);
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
      const stuProg = progressStore[user.id];
      if (!stuProg) return null;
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
      <div className="flex min-h-screen flex-col items-center justify-center gap-2 bg-[#F4F6F4] text-xs font-medium text-slate-600">
        <div className="h-6 w-6 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
        <span>アカウント情報を確認しています...</span>
      </div>
    );
  }

  if (profileSyncErrorIdentity && !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F4] px-4">
        <div className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto mb-3 h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
          <h1 className="text-base font-bold text-slate-900">
            クラウドと接続しています…
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-slate-600">
            アップデート反映や通信の一時的な遅延により、アカウント情報の読み込みに時間がかかっています。
            <br />
            学習データや生徒名簿は安全に保存されています。自動で再接続しています。
          </p>
          <div className="mt-5 flex items-center justify-center gap-2">
            <button
              type="button"
              onClick={() => {
                const seq = authRequestSeqRef.current + 1;
                authRequestSeqRef.current = seq;
                void syncUserProfileForIdentity(profileSyncErrorIdentity, seq);
              }}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800"
            >
              今すぐ再接続する
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-bold text-slate-600 transition hover:bg-slate-50"
            >
              ログアウト
            </button>
          </div>
        </div>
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

  // 初回同期完了前（ローカルキャッシュも未保持）に空の進捗(STEP1)や空の生徒名簿(0人)を表示しない
  const waitingForStudentData =
    isFirebaseConfigured &&
    user.role === 'student' &&
    !studentProgressLoaded &&
    !progressStore[user.id];

  const waitingForTeacherData =
    isFirebaseConfigured &&
    user.role === 'teacher' &&
    !teacherDataLoaded &&
    students.length === 0;

  if (waitingForStudentData || waitingForTeacherData) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-[#F4F6F4] px-4 text-center">
        <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
        <div className="text-sm font-bold text-slate-800">
          {waitingForTeacherData
            ? '生徒名簿と進捗データを同期しています...'
            : '学習データと進捗を読み込んでいます...'}
        </div>
        <p className="text-xs text-slate-500">
          データの準備ができ次第、自動で画面が表示されます。
        </p>
      </div>
    );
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
    if (isFirebaseConfigured && !studentProgressLoaded && !progressStore[user.id]) {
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
      saveCachedUserProfile(updated);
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

  const handleStudentSelectStep = (
    stepId: string | null,
    assignmentId?: string | null
  ) => {
    if (assignmentId && stepId) {
      // グループ課題・テスト範囲から選んだ場合：通常進度(currentStepId)は壊さず「課題モード」で進める
      setStudentActiveAssignmentId(assignmentId);
      setStudentSelectedViewStepId(stepId);
      return;
    }
    // 自由選択・PRIME検索・通常進度へ戻る：課題モードを解除し、普段の通常ステップ順として進める
    setStudentActiveAssignmentId(null);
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

  const currentStudentAssignments =
    isStudentView && currentStudentProgress
      ? getStudentAssignments(
          currentStudentProgress,
          teacherGroups,
          studentSelectedViewStepId ?? resolveStepId(currentStudentProgress.currentStepId),
          isTeacherPreviewingStudent
        )
      : [];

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
        studentAssignments={currentStudentAssignments}
        studentSelectedViewStepId={studentSelectedViewStepId}
        onOpenStepPicker={
          isStudentView ? () => setStepPickerOpen(true) : undefined
        }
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

      {/* 生徒の未送信進捗を端末保護中の安心バナー（復旧後に自動でクラウドへ同期） */}
      {user.role === 'student' && pendingProgressInfo && (
        <div className="border-b border-sky-200 bg-sky-50 px-4 py-1.5 text-xs font-semibold text-sky-950">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2.5">
            <span>
              この時間に進めた進捗はこの端末に安全に一時保存されています（クラウド復旧後に同じ端末で開くと自動で反映されます）
            </span>
            <button
              type="button"
              disabled={pendingSyncing}
              onClick={() => void flushPendingStudentProgress(user.id, undefined, { manual: true })}
              className="rounded-md bg-sky-700 px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:bg-sky-800 disabled:opacity-50"
            >
              {pendingSyncing ? '同期中...' : '今すぐクラウドへ保存'}
            </button>
          </div>
        </div>
      )}

      {/* 端末保護していた進捗の自動同期完了通知 */}
      {pendingRecoveredToast && (
        <div className="border-b border-emerald-200 bg-emerald-50 px-4 py-1.5 text-center text-xs font-bold text-emerald-900">
          {pendingRecoveredToast}
        </div>
      )}

      {/* 一時的なクラウド再接続インジケーター（3秒以上の障害時のみ表示・自動通信の有無を明示） */}
      {syncBannerVisible && !syncBannerDismissed && (
        <div className="border-b border-amber-200 bg-amber-50/95 px-4 py-1.5 text-xs font-semibold text-amber-950">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-2.5">
            <span>
              {listenerSyncStatus.errorCode === 'resource-exhausted'
                ? '本日のクラウド通信上限（Firebase無料枠）に達したため自動通信を停止中です（表示中のデータは保持されます・毎日16〜17時頃に自動リセット）'
                : listenerSyncStatus.stalled
                  ? 'クラウドとの自動再接続を停止しました（現在バックグラウンド通信は行っていません・表示中のデータは保持されています）'
                  : 'クラウドへ再接続しています…（自動再試行中・表示中のデータは保持されます）'}
            </span>
            {listenerSyncStatus.errorCode && (
              <span className="rounded bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] text-amber-800">
                {listenerSyncStatus.errorCode}
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setSyncBannerDismissed(false);
                setListenerSyncStatus({ reconnecting: false });
                setSyncRetryNonce((n) => n + 1);
              }}
              className="rounded-md bg-amber-700 px-2.5 py-0.5 text-[11px] font-bold text-white transition hover:bg-amber-800"
            >
              今すぐ再同期
            </button>
            <button
              type="button"
              onClick={() => setSyncBannerDismissed(true)}
              className="rounded-md border border-amber-300 bg-white px-2 py-0.5 text-[11px] font-bold text-amber-800 transition hover:bg-amber-100"
            >
              閉じる
            </button>
          </div>
        </div>
      )}

      {/* 教員アカウントの「生徒モード体験中」コントロールバー（本番データに影響せずテスト可能） */}
      {isTeacherPreviewingStudent && currentStudentProgress && (
        <div className="border-b border-amber-300 bg-amber-50 py-2 pl-4 pr-14 text-xs text-amber-950">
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

      <Suspense fallback={null}>
        {stepPickerOpen && isStudentView && currentStudentProgress && (
        <StudentStepPickerModal
          studentProgress={currentStudentProgress}
          assignments={currentStudentAssignments}
          activeStepId={
            studentSelectedViewStepId ?? resolveStepId(currentStudentProgress.currentStepId)
          }
          assignedStepId={resolveStepId(currentStudentProgress.currentStepId)}
          activeAssignmentId={studentActiveAssignmentId}
          isFreeSelectEnabled={Boolean(currentStudentProgress.freeSelectEnabled)}
          onSelectStep={handleStudentSelectStep}
          onClose={() => setStepPickerOpen(false)}
        />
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
      </Suspense>

      <Suspense
        fallback={
          <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-4 text-center">
            <div className="h-7 w-7 animate-spin rounded-full border-2 border-teal-700 border-t-transparent" />
            <div className="text-xs font-bold text-slate-600">画面を読み込んでいます...</div>
          </div>
        }
      >
      {isStudentView && currentStudentProgress ? (
        <StudentDashboard
          user={user}
          progress={currentStudentProgress}
          isProgressSyncedFromServer={
            isTeacherPreviewingStudent ? true : studentProgressSyncedFromServer
          }
          studentAssignments={currentStudentAssignments}
          onOpenStepPicker={() => setStepPickerOpen(true)}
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
          activeAssignmentId={studentActiveAssignmentId}
          onChangeActiveAssignmentId={setStudentActiveAssignmentId}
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
          onSelfGradeSubmit={(
            stepId,
            correctCount,
            totalCount,
            variantId,
            wrongProblemNumbers,
            options
          ) => {
            const accuracyPercent = Math.round((correctCount / totalCount) * 100);
            if (isTeacherPreviewingStudent) {
              const tempBase: ProgressMap = { [user.id]: currentStudentProgress };
              const result = submitStepAttempt(tempBase, {
                studentId: user.id,
                stepId,
                accuracyPercent,
                correctCount,
                totalCount,
                wrongProblemNumbers,
                groupId: options?.groupId,
                nextStepOverride: options?.nextStepOverride,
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
              wrongProblemNumbers,
              groupId: options?.groupId,
              nextStepOverride: options?.nextStepOverride,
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
          teacherGroups={teacherGroups}
          onSaveTeacherGroup={handleSaveTeacherGroup}
          onDeleteTeacherGroup={handleDeleteTeacherGroup}
          onLoadSharedVariants={loadSharedVariantsForTeacher}
          notificationsOpen={teacherNotificationsOpen}
          onNotificationsOpenChange={setTeacherNotificationsOpen}
          onOpenFeedbackCountChange={setTeacherOpenFeedbackCount}
          onApproveStep={(
            studentId,
            stepId,
            accuracyPercent,
            comment,
            correctCount,
            explicitTotalCount,
            variantId,
            wrongProblemNumbers,
            groupId
          ) => {
            const totalCount =
              explicitTotalCount !== undefined && explicitTotalCount > 0
                ? explicitTotalCount
                : getStepSummary(stepId).questionCount;
            const resolvedCorrect =
              correctCount !== undefined
                ? correctCount
                : Math.round((accuracyPercent / 100) * totalCount);

            // 教員がグループ課題のステップを採点した場合、合格時の次ステップを「同じグループ課題の次の未クリアSTEP」に設定する
            const resolvedStep = resolveStepId(stepId);
            const targetGroup =
              (groupId
                ? teacherGroups.find(
                    (g) =>
                      g.id === groupId &&
                      g.assignment?.ranges?.length &&
                      expandStepRangesToStepIds(g.assignment.ranges).includes(resolvedStep)
                  )
                : undefined) ??
              teacherGroups.find(
                (g) =>
                  g.memberStudentIds.includes(studentId) &&
                  g.assignment?.ranges?.length &&
                  expandStepRangesToStepIds(g.assignment.ranges).includes(resolvedStep)
              );

            let nextGroupStepOverride: string | null | undefined;
            if (targetGroup?.assignment?.ranges?.length) {
              const stepIds = expandStepRangesToStepIds(targetGroup.assignment.ranges);
              const stuProg = progressStore[studentId];
              const completedAfter = new Set([
                ...(stuProg?.completedStepIds ?? []).map((id) => resolveStepId(id)),
                resolvedStep,
              ]);
              const pos = stepIds.indexOf(resolvedStep);
              let nextCandidate: string | null = null;
              if (pos >= 0) {
                for (let i = pos + 1; i < stepIds.length; i += 1) {
                  if (!completedAfter.has(stepIds[i])) {
                    nextCandidate = stepIds[i];
                    break;
                  }
                }
              }
              if (!nextCandidate) {
                nextCandidate =
                  stepIds.find((sid) => !completedAfter.has(sid)) ?? null;
              }
              if (nextCandidate) {
                nextGroupStepOverride = nextCandidate;
              }
            }

            const result = submitStepAttempt(progressStore, {
              studentId,
              stepId,
              accuracyPercent,
              correctCount: resolvedCorrect,
              totalCount,
              wrongProblemNumbers,
              groupId: targetGroup?.id,
              nextStepOverride: nextGroupStepOverride,
              mode: 'teacher',
              approvedBy: user.name,
              comment,
              variantId,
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
          onBulkUpdateSelfStudyBlockedRanges={(studentIds, ranges) => {
            setProgressStore((prev) => {
              let next = prev;
              for (const sid of studentIds) {
                next = updateStudentSelfStudyBlockedRanges(next, sid, ranges);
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
            const writes: Array<Promise<unknown>> = [];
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
      </Suspense>
    </div>
  );
}

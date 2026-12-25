import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  RemediationOutcomeRecord,
  StudentProgress,
  TeacherGroup,
  UserAccount,
  VariantProblemSet,
} from '../types/curriculum';
import { db, isFirebaseConfigured } from './firebase';
import type { AnonymousStandingEntry, FriendNiceReaction } from './standings';
import { DEFAULT_PASS_THRESHOLD, type ProgressMap } from './store';

const COL_USERS = 'kumon_users';
const COL_PROGRESS = 'kumon_student_progress';
const COL_VARIANTS = 'kumon_shared_variants';
const COL_REMEDIATION_ANALYTICS = 'kumon_remediation_analytics';
const COL_APP_FEEDBACK = 'kumon_app_feedback';
const COL_LEADERBOARD = 'kumon_leaderboard_entries';
const COL_FRIEND_NICES = 'kumon_friend_nices';
const COL_TEACHER_GROUPS = 'kumon_teacher_groups';
const LOCAL_TEACHER_GROUPS_KEY = 'mathstep_teacher_groups_v1';

export type UserProfileFetchResult =
  | { status: 'found'; user: UserAccount }
  | { status: 'not_found' }
  | { status: 'error'; error: unknown };

export interface SyncConnectionStatus {
  reconnecting: boolean;
  /** 最大リトライ回数に達したか、権限エラー等で自動再試行を停止した状態 */
  stalled?: boolean;
  errorCode?: string;
}

const NON_RETRYABLE_FIRESTORE_CODES = new Set([
  'permission-denied',
  'unauthenticated',
  'failed-precondition',
  'invalid-argument',
  'resource-exhausted',
]);

function extractFirestoreErrorCode(err: unknown): string {
  if (typeof err === 'object' && err !== null && 'code' in err) {
    return String((err as { code?: unknown }).code || '');
  }
  return '';
}

/**
 * Firestore のリアルタイム購読を指数バックオフ付きで自動再接続するラッパー。
 * ・一時的な通信断やルール反映直後の瞬断が起きても既存データを消さずに復帰する
 * ・最大5回で自動停止し、無限通信（読み取り課金の増加）を防止する
 * ・ブラウザがオンライン復帰したときに自動で1回再接続する
 */
function subscribeWithAutoRetry(
  label: string,
  startListener: (
    onSuccess: () => void,
    onError: (err: unknown) => void
  ) => Unsubscribe,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  const MAX_RETRIES = 5;
  let disposed = false;
  let currentUnsub: Unsubscribe | null = null;
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let attempt = 0;
  let stalled = false;

  const cleanupCurrent = () => {
    if (currentUnsub) {
      try {
        currentUnsub();
      } catch {
        // ignore
      }
      currentUnsub = null;
    }
  };

  const connect = () => {
    if (disposed) return;
    stalled = false;
    cleanupCurrent();
    currentUnsub = startListener(
      () => {
        if (disposed) return;
        attempt = 0;
        stalled = false;
        onConnectionStateChange?.({ reconnecting: false });
      },
      (err) => {
        if (disposed) return;
        const code = extractFirestoreErrorCode(err);
        cleanupCurrent();

        // 権限エラーなど再試行しても解決しないエラー、または最大回数到達時は通信を停止する
        if (NON_RETRYABLE_FIRESTORE_CODES.has(code) || attempt >= MAX_RETRIES) {
          console.warn(`[Firestore:${label}] 自動再接続を停止しました (${code || 'error'}):`, err);
          stalled = true;
          onConnectionStateChange?.({
            reconnecting: false,
            stalled: true,
            errorCode: code || 'sync-error',
          });
          return;
        }

        console.warn(
          `[Firestore:${label}] 一時的な同期エラー (${attempt + 1}/${MAX_RETRIES})。自動で再接続します:`,
          err
        );
        onConnectionStateChange?.({
          reconnecting: true,
          stalled: false,
          errorCode: code || undefined,
        });
        const delayMs = Math.min(1500 * Math.pow(2, attempt), 15000);
        attempt += 1;
        retryTimer = setTimeout(() => {
          retryTimer = null;
          connect();
        }, delayMs);
      }
    );
  };

  const handleOnline = () => {
    if (disposed || !stalled) return;
    attempt = 0;
    connect();
  };

  const handleVisibilityChange = () => {
    if (disposed || !stalled) return;
    if (typeof document !== 'undefined' && !document.hidden) {
      attempt = 0;
      connect();
    }
  };

  if (typeof window !== 'undefined') {
    window.addEventListener('online', handleOnline);
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', handleVisibilityChange);
  }

  connect();

  return () => {
    disposed = true;
    if (typeof window !== 'undefined') {
      window.removeEventListener('online', handleOnline);
    }
    if (typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    }
    if (retryTimer !== null) {
      clearTimeout(retryTimer);
      retryTimer = null;
    }
    cleanupCurrent();
  };
}

export interface FeedbackAITriage {
  decision: 'adopted' | 'pending_corroboration' | 'rejected' | 'ignored';
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  reason: string;
  judgedBy: string;
  visualSummary?: string;
  suggestedRuleUpdate?: {
    target: 'noiseKeywords' | 'policyConflictKeywords' | 'highSignalBugKeywords' | 'none';
    pattern: string;
  };
}

export interface FeedbackImplementRequest {
  requestedAt: string;
  requestedBy: string;
  teacherComment?: string;
  issueNumber?: string;
  issueUrl?: string;
}

export interface AppFeedbackRecord {
  id: string;
  userId: string;
  userRole: string;
  category: string;
  message: string;
  stepId: string;
  stepTitle: string;
  createdAt: string;
  status: 'open' | 'resolved';
  screenshotDataUrl?: string;
  aiTriage?: FeedbackAITriage;
  implementRequest?: FeedbackImplementRequest;
}

export async function saveAppFeedbackToFirestore(
  feedback: AppFeedbackRecord
): Promise<void> {
  try {
    const localKey = 'mathstep_app_feedback_v1';
    const existing = JSON.parse(localStorage.getItem(localKey) || '[]');
    existing.unshift(feedback);
    localStorage.setItem(localKey, JSON.stringify(existing.slice(0, 100)));
  } catch {
    // Ignore local storage errors
  }

  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(doc(db, COL_APP_FEEDBACK, feedback.id), stripUndefined(feedback));
  } catch (err) {
    console.error('[Firestore] フィードバックの保存に失敗しました:', err);
  }
}

export function subscribeAppFeedbacks(
  onUpdate: (items: AppFeedbackRecord[]) => void,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    try {
      const local = JSON.parse(
        localStorage.getItem('mathstep_app_feedback_v1') || '[]'
      ) as AppFeedbackRecord[];
      onUpdate(local);
    } catch {
      onUpdate([]);
    }
    return () => {};
  }

  const firestore = db;
  return subscribeWithAutoRetry(
    'feedbacks',
    (onSuccess, onError) =>
      onSnapshot(
        collection(firestore, COL_APP_FEEDBACK),
        (snap) => {
          onSuccess();
          const list = snap.docs
            .map((d) => d.data() as AppFeedbackRecord)
            .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
          onUpdate(list);
        },
        onError
      ),
    onConnectionStateChange
  );
}

export async function updateAppFeedbackStatus(
  feedback: AppFeedbackRecord,
  status: 'open' | 'resolved'
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, COL_APP_FEEDBACK, feedback.id),
      stripUndefined({ ...feedback, status })
    );
  } catch (err) {
    console.error('[Firestore] フィードバック状態の更新に失敗しました:', err);
  }
}

export async function updateAppFeedbackImplementRequest(
  feedback: AppFeedbackRecord,
  implementRequest: FeedbackImplementRequest
): Promise<void> {
  try {
    const localKey = 'mathstep_app_feedback_v1';
    const existing = JSON.parse(localStorage.getItem(localKey) || '[]') as AppFeedbackRecord[];
    const next = existing.map((item) =>
      item.id === feedback.id ? { ...item, implementRequest } : item
    );
    localStorage.setItem(localKey, JSON.stringify(next));
  } catch {
    // Ignore local storage errors
  }

  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, COL_APP_FEEDBACK, feedback.id),
      stripUndefined({ ...feedback, implementRequest })
    );
  } catch (err) {
    console.error('[Firestore] 実装リクエスト情報の保存に失敗しました:', err);
  }
}

export function createDefaultStudentProgress(studentId: string): StudentProgress {
  return {
    studentId,
    selfStudyEnabled: true,
    freeSelectEnabled: true,
    freeSelectReviewPending: true,
    passThresholdPercent: DEFAULT_PASS_THRESHOLD,
    completedStepIds: [],
    currentStepId: 'E1-ADD1-001',
    streakCount: 0,
    totalSolvedProblems: 0,
    activeVariantByStep: {},
    reviewQueueStepIds: [],
    clarityRatings: {},
    confusionNotes: [],
    approvals: [],
  };
}

export async function fetchUserProfileWithStatus(
  uid: string
): Promise<UserProfileFetchResult> {
  if (!isFirebaseConfigured || !db) {
    return { status: 'error', error: new Error('Firebase未設定') };
  }
  const userRef = doc(db, COL_USERS, uid);
  const retryDelays = [0, 500, 1200, 2500];
  let lastError: unknown = null;

  for (let i = 0; i < retryDelays.length; i += 1) {
    if (retryDelays[i] > 0) {
      await new Promise((r) => setTimeout(r, retryDelays[i]));
    }
    try {
      // 1回目は永続キャッシュも含め高速確認。キャッシュに無い場合のみサーバーへ直接問い合わせる
      const snap = i === 0 ? await getDoc(userRef) : await getDocFromServer(userRef);
      if (snap.exists()) {
        return { status: 'found', user: snap.data() as UserAccount };
      }
      if (snap.metadata.fromCache) {
        const serverSnap = await getDocFromServer(userRef);
        if (serverSnap.exists()) {
          return { status: 'found', user: serverSnap.data() as UserAccount };
        }
        return { status: 'not_found' };
      }
      return { status: 'not_found' };
    } catch (err) {
      lastError = err;
      const code = extractFirestoreErrorCode(err);
      if (NON_RETRYABLE_FIRESTORE_CODES.has(code)) {
        break;
      }
    }
  }

  return { status: 'error', error: lastError };
}

export async function fetchUserProfileFromFirestore(
  uid: string
): Promise<UserAccount | null> {
  const result = await fetchUserProfileWithStatus(uid);
  if (result.status === 'found') return result.user;
  if (result.status === 'error') throw result.error;
  return null;
}

export async function ensureUserInFirestore(user: UserAccount): Promise<void> {
  if (!isFirebaseConfigured || !db) return;

  await setDoc(
    doc(db, COL_USERS, user.id),
    {
      ...user,
      updatedAt: new Date().toISOString(),
    },
    { merge: true }
  );

  if (user.role === 'student') {
    const progRef = doc(db, COL_PROGRESS, user.id);
    try {
      // キャッシュのみを見て既存進捗を上書きしないよう、必ずサーバー上で未作成を確認する
      const snap = await getDocFromServer(progRef);
      if (!snap.exists()) {
        await setDoc(progRef, createDefaultStudentProgress(user.id));
      }
    } catch (err) {
      console.warn('[Firestore] 初期進捗の存在確認をスキップしました（既存データ保護）:', err);
    }
  }
}

/**
 * 既存の生徒アカウントを教員アカウントへ昇格する（教員のみ実行可能）
 * ・kumon_users の role を 'teacher' に更新
 * ・生徒用ランキング／フレンド欄（kumon_leaderboard_entries）から削除
 */
export async function promoteStudentToTeacherInFirestore(
  student: UserAccount,
  departmentLabel = '数学科'
): Promise<UserAccount> {
  const promoted: UserAccount = {
    id: student.id,
    name: (student.name || '教員').slice(0, 100),
    email: student.email || '',
    role: 'teacher',
    classLabel: (departmentLabel || '数学科').slice(0, 100),
    initials: (student.initials || student.name?.slice(0, 1) || 'T').slice(0, 10).toUpperCase(),
  };

  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, COL_USERS, student.id), {
      ...promoted,
      updatedAt: new Date().toISOString(),
    });
    // 生徒のフレンド欄・ランキングから除外（ドキュメントが存在しない場合のエラーは無視）
    try {
      await deleteDoc(doc(db, COL_LEADERBOARD, student.id));
    } catch {
      // ignore if leaderboard doc didn't exist
    }
  }
  return promoted;
}

function stripUndefined<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => stripUndefined(item)) as unknown as T;
  }
  if (value !== null && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v !== undefined) {
        result[k] = stripUndefined(v);
      }
    }
    return result as T;
  }
  return value;
}

export async function saveStudentProgressToFirestore(
  progress: StudentProgress
): Promise<{ ok: boolean; errorCode?: string }> {
  if (!isFirebaseConfigured || !db) return { ok: true };
  try {
    await setDoc(
      doc(db, COL_PROGRESS, progress.studentId),
      stripUndefined(progress)
    );
    return { ok: true };
  } catch (err) {
    const code = extractFirestoreErrorCode(err);
    console.error('[Firestore] 進捗データの保存に失敗しました:', err);
    return { ok: false, errorCode: code || 'write-error' };
  }
}

/**
 * 生徒が現在画面に表示して取り組んでいるステップIDだけを軽量に同期する。
 * updateDoc で2項目のみ更新するため、教員が同時に採点しても他フィールドを上書きしない。
 */
export async function updateStudentActiveViewingStepInFirestore(
  studentId: string,
  stepId: string,
  updatedAt: string,
  fallbackFullProgress?: StudentProgress
): Promise<boolean> {
  if (!isFirebaseConfigured || !db) return true;
  const ref = doc(db, COL_PROGRESS, studentId);
  try {
    await updateDoc(ref, {
      activeViewingStepId: stepId,
      activeViewingUpdatedAt: updatedAt,
    });
    return true;
  } catch (err) {
    const code = extractFirestoreErrorCode(err);
    if (code === 'not-found' && fallbackFullProgress) {
      const res = await saveStudentProgressToFirestore({
        ...fallbackFullProgress,
        activeViewingStepId: stepId,
        activeViewingUpdatedAt: updatedAt,
      });
      return res.ok;
    }
    console.warn('[Firestore] 取組中ステップの同期をスキップしました:', code || err);
    return false;
  }
}

export function subscribeSingleStudentProgress(
  studentId: string,
  onUpdate: (progress: StudentProgress, meta?: { fromCache: boolean }) => void,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }
  const firestore = db;
  const ref = doc(firestore, COL_PROGRESS, studentId);
  return subscribeWithAutoRetry(
    'studentProgress',
    (onSuccess, onError) =>
      onSnapshot(
        ref,
        (snap) => {
          onSuccess();
          if (snap.exists()) {
            onUpdate(snap.data() as StudentProgress, {
              fromCache: snap.metadata.fromCache,
            });
          } else if (!snap.metadata.fromCache) {
            // キャッシュ未保持の瞬間ではなく、サーバー側で本当に未作成と確定したときだけ初期進捗を使う
            onUpdate(createDefaultStudentProgress(studentId), { fromCache: false });
          }
        },
        onError
      ),
    onConnectionStateChange
  );
}

export function subscribeTeacherDashboardData(
  onUpdate: (students: UserAccount[], progressMap: ProgressMap) => void,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  const firestore = db;
  let latestStudents: UserAccount[] = [];
  let latestProgress: ProgressMap = {};
  let usersLoaded = false;
  let progressLoaded = false;
  let usersStatus: SyncConnectionStatus = { reconnecting: false };
  let progressStatus: SyncConnectionStatus = { reconnecting: false };

  const notifyConnection = () => {
    const reconnecting = Boolean(usersStatus.reconnecting || progressStatus.reconnecting);
    const stalled = !reconnecting && Boolean(usersStatus.stalled || progressStatus.stalled);
    const errorCode = usersStatus.errorCode || progressStatus.errorCode;
    onConnectionStateChange?.({ reconnecting, stalled, errorCode });
  };

  const emit = () => {
    // 生徒一覧と進捗コレクションの両方が初回取得完了するまで反映しない
    // （未取得の進捗を仮データで埋めて初回ログイン確認ポップアップが一瞬だけ表示・消失する競合を防ぐ）
    if (!usersLoaded || !progressLoaded) return;
    const mergedProgress: ProgressMap = { ...latestProgress };
    for (const s of latestStudents) {
      if (!mergedProgress[s.id]) {
        mergedProgress[s.id] = createDefaultStudentProgress(s.id);
      }
    }
    onUpdate(latestStudents, mergedProgress);
  };

  const studentsQuery = query(
    collection(firestore, COL_USERS),
    where('role', '==', 'student')
  );
  const unsubUsers = subscribeWithAutoRetry(
    'teacherStudents',
    (onSuccess, onError) =>
      onSnapshot(
        studentsQuery,
        (snap) => {
          onSuccess();
          // 初回キャッシュ空スナップショットで「生徒0人」と誤判定しない
          if (snap.metadata.fromCache && snap.empty && !usersLoaded) return;
          latestStudents = snap.docs
            .map((d) => d.data() as UserAccount)
            .sort((a, b) => {
              const gCmp = (a.grade || '').localeCompare(b.grade || '', 'ja');
              if (gCmp !== 0) return gCmp;
              const cCmp = (a.classNumber ?? 99) - (b.classNumber ?? 99);
              if (cCmp !== 0) return cCmp;
              const nCmp = (a.studentNumber ?? 999) - (b.studentNumber ?? 999);
              if (nCmp !== 0) return nCmp;
              return a.name.localeCompare(b.name, 'ja');
            });
          usersLoaded = true;
          emit();
        },
        onError
      ),
    (status) => {
      usersStatus = status;
      notifyConnection();
    }
  );

  const unsubProgress = subscribeWithAutoRetry(
    'teacherProgress',
    (onSuccess, onError) =>
      onSnapshot(
        collection(firestore, COL_PROGRESS),
        (snap) => {
          onSuccess();
          if (snap.metadata.fromCache && snap.empty && !progressLoaded) return;
          const map: ProgressMap = {};
          for (const d of snap.docs) {
            map[d.id] = d.data() as StudentProgress;
          }
          latestProgress = map;
          progressLoaded = true;
          emit();
        },
        onError
      ),
    (status) => {
      progressStatus = status;
      notifyConnection();
    }
  );

  return () => {
    unsubUsers();
    unsubProgress();
  };
}

export async function saveRemediationOutcomeToFirestore(
  outcome: RemediationOutcomeRecord
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, COL_REMEDIATION_ANALYTICS, outcome.id),
      stripUndefined(outcome)
    );
  } catch (err) {
    console.error('[Firestore] 戻り学習相関データの保存に失敗しました:', err);
  }
}

export async function fetchSharedVariantFromFirestore(
  stepId: string,
  variantNumber: number
): Promise<VariantProblemSet | null> {
  if (!isFirebaseConfigured || !db) return null;
  const variantId = `${stepId}-v${variantNumber}`;
  const ref = doc(db, COL_VARIANTS, variantId);
  try {
    // サーバー上の正規版（先勝ち確定済みの共有類題）を直接取得し、古いキャッシュによる再生成・食い違いを防止
    const snap = await getDocFromServer(ref);
    if (!snap.exists()) return null;
    return snap.data() as VariantProblemSet;
  } catch {
    try {
      const cached = await getDoc(ref);
      if (!cached.exists()) return null;
      return cached.data() as VariantProblemSet;
    } catch {
      return null;
    }
  }
}

/**
 * 共有類題を「先勝ち（Write-Once）」トランザクションで保存する。
 * 別の生徒が先に同じ (stepId, variantNumber) を確定していた場合は上書きせず、
 * すでに確定している正規版を返すことで、生徒同士・教員の〇付け画面の問題を100%一致させる。
 */
export async function saveSharedVariantIfAbsentToFirestore(
  variant: VariantProblemSet,
  isExistingValid?: (existing: VariantProblemSet) => boolean
): Promise<VariantProblemSet> {
  if (!isFirebaseConfigured || !db) return variant;
  const firestore = db;
  const cleaned = stripUndefined({
    ...variant,
    markdown: (variant.markdown || '').slice(0, 48000),
  });
  const ref = doc(firestore, COL_VARIANTS, cleaned.id);
  try {
    return await runTransaction(firestore, async (tx) => {
      const snap = await tx.get(ref);
      if (snap.exists()) {
        const existing = snap.data() as VariantProblemSet;
        const valid = isExistingValid
          ? isExistingValid(existing)
          : Array.isArray(existing.problems) && existing.problems.length > 0;
        if (valid) {
          return existing;
        }
      }
      tx.set(ref, cleaned);
      return cleaned;
    });
  } catch (err) {
    console.warn('[Firestore] 共有類題のトランザクション保存に失敗しました:', err);
    // 競合等でトランザクションが失敗した場合も、既にサーバーにある正規版を優先取得する
    const remote = await fetchSharedVariantFromFirestore(
      cleaned.stepId,
      cleaned.variantNumber
    );
    if (
      remote &&
      (isExistingValid
        ? isExistingValid(remote)
        : Array.isArray(remote.problems) && remote.problems.length > 0)
    ) {
      return remote;
    }
    return cleaned;
  }
}

export async function saveSharedVariantToFirestore(
  variant: VariantProblemSet
): Promise<void> {
  await saveSharedVariantIfAbsentToFirestore(variant);
}

export function subscribeSharedVariantsFromFirestore(
  onUpdate: (variants: VariantProblemSet[]) => void,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }
  const firestore = db;
  return subscribeWithAutoRetry(
    'sharedVariants',
    (onSuccess, onError) =>
      onSnapshot(
        collection(firestore, COL_VARIANTS),
        (snap) => {
          onSuccess();
          if (snap.metadata.fromCache && snap.empty) return;
          const list = snap.docs
            .map((d) => d.data() as VariantProblemSet)
            .sort((a, b) => a.id.localeCompare(b.id));
          onUpdate(list);
        },
        onError
      ),
    onConnectionStateChange
  );
}

export async function saveAnonymousStandingToFirestore(
  entry: AnonymousStandingEntry
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(doc(db, COL_LEADERBOARD, entry.studentId), stripUndefined(entry));
  } catch (err) {
    console.error('[Firestore] 匿名立ち位置データの保存に失敗しました:', err);
  }
}

export function subscribeAnonymousStandings(
  onUpdate: (entries: AnonymousStandingEntry[]) => void,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onUpdate([]);
    return () => {};
  }
  const firestore = db;
  let hasDelivered = false;
  return subscribeWithAutoRetry(
    'standings',
    (onSuccess, onError) =>
      onSnapshot(
        collection(firestore, COL_LEADERBOARD),
        (snap) => {
          onSuccess();
          if (snap.metadata.fromCache && snap.empty && !hasDelivered) return;
          hasDelivered = true;
          const list = snap.docs.map((d) => d.data() as AnonymousStandingEntry);
          onUpdate(list);
        },
        onError
      ),
    onConnectionStateChange
  );
}

const LOCAL_NICES_KEY = 'mathstep_friend_nices_v1';
const NICE_LOOKBACK_DAYS = 14;

export function subscribeFriendNices(
  onUpdate: (nices: FriendNiceReaction[]) => void,
  onConnectionStateChange?: (status: SyncConnectionStatus) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    try {
      const local = JSON.parse(localStorage.getItem(LOCAL_NICES_KEY) || '[]') as FriendNiceReaction[];
      onUpdate(Array.isArray(local) ? local : []);
    } catch {
      onUpdate([]);
    }
    return () => {};
  }
  const firestore = db;
  // 過去14日分のみ購読（長期運用しても読み取り件数が無制限に増えないように最適化）
  const cutoffIso = new Date(
    Date.now() - NICE_LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  const recentNicesQuery = query(
    collection(firestore, COL_FRIEND_NICES),
    where('createdAt', '>=', cutoffIso)
  );
  return subscribeWithAutoRetry(
    'friendNices',
    (onSuccess, onError) =>
      onSnapshot(
        recentNicesQuery,
        (snap) => {
          onSuccess();
          const list = snap.docs.map((d) => d.data() as FriendNiceReaction);
          onUpdate(list);
        },
        onError
      ),
    onConnectionStateChange
  );
}

export async function sendFriendNiceToFirestore(
  reaction: FriendNiceReaction
): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    try {
      const cur = JSON.parse(localStorage.getItem(LOCAL_NICES_KEY) || '[]') as FriendNiceReaction[];
      const next = [...cur.filter((r) => r.id !== reaction.id), reaction];
      localStorage.setItem(LOCAL_NICES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return;
  }
  try {
    await setDoc(doc(db, COL_FRIEND_NICES, reaction.id), stripUndefined(reaction));
  } catch (err) {
    console.error('[Firestore] ナイス！の送信に失敗しました:', err);
  }
}

export async function removeFriendNiceFromFirestore(niceId: string): Promise<void> {
  if (!isFirebaseConfigured || !db) {
    try {
      const cur = JSON.parse(localStorage.getItem(LOCAL_NICES_KEY) || '[]') as FriendNiceReaction[];
      const next = cur.filter((r) => r.id !== niceId);
      localStorage.setItem(LOCAL_NICES_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    return;
  }
  try {
    await deleteDoc(doc(db, COL_FRIEND_NICES, niceId));
  } catch (err) {
    console.error('[Firestore] ナイス！の取消に失敗しました:', err);
  }
}

/**
 * ご意見・要望一覧を1回だけ取得（常時 onSnapshot を廃止し通信量・メモリ負荷を削減）
 */
export async function fetchAppFeedbacksOnce(): Promise<AppFeedbackRecord[]> {
  if (!isFirebaseConfigured || !db) {
    try {
      const local = JSON.parse(
        localStorage.getItem('mathstep_app_feedback_v1') || '[]'
      ) as AppFeedbackRecord[];
      return Array.isArray(local) ? local : [];
    } catch {
      return [];
    }
  }
  const snap = await getDocs(collection(db, COL_APP_FEEDBACK));
  return snap.docs
    .map((d) => d.data() as AppFeedbackRecord)
    .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
}

/**
 * 共有類題バンクをオンデマンドで1回だけ取得（教員が類題タブを開いたときのみ使用）
 */
export async function fetchSharedVariantsOnce(): Promise<VariantProblemSet[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, COL_VARIANTS));
  return snap.docs
    .map((d) => d.data() as VariantProblemSet)
    .sort((a, b) => a.id.localeCompare(b.id));
}

/**
 * 匿名立ち位置・フレンド一覧を1回だけ取得（生徒全員へのリアルタイム fan-out 課金をゼロ化）
 */
export async function fetchAnonymousStandingsOnce(): Promise<AnonymousStandingEntry[]> {
  if (!isFirebaseConfigured || !db) return [];
  const snap = await getDocs(collection(db, COL_LEADERBOARD));
  return snap.docs.map((d) => d.data() as AnonymousStandingEntry);
}

/**
 * 過去14日分のフレンド「ナイス！」を1回だけ取得（リアルタイム fan-out 課金をゼロ化）
 */
export async function fetchFriendNicesOnce(): Promise<FriendNiceReaction[]> {
  if (!isFirebaseConfigured || !db) {
    try {
      const local = JSON.parse(localStorage.getItem(LOCAL_NICES_KEY) || '[]') as FriendNiceReaction[];
      return Array.isArray(local) ? local : [];
    } catch {
      return [];
    }
  }
  const cutoffIso = new Date(
    Date.now() - NICE_LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  const recentNicesQuery = query(
    collection(db, COL_FRIEND_NICES),
    where('createdAt', '>=', cutoffIso)
  );
  const snap = await getDocs(recentNicesQuery);
  return snap.docs.map((d) => d.data() as FriendNiceReaction);
}

function loadLocalTeacherGroups(): TeacherGroup[] {
  try {
    const raw = localStorage.getItem(LOCAL_TEACHER_GROUPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as TeacherGroup[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveLocalTeacherGroups(groups: TeacherGroup[]): void {
  try {
    localStorage.setItem(LOCAL_TEACHER_GROUPS_KEY, JSON.stringify(groups));
  } catch {
    // ignore
  }
}

/**
 * 教員が作成した生徒グループ（複数所属・グループ別課題対応）を1回取得
 */
export async function fetchTeacherGroupsOnce(): Promise<TeacherGroup[]> {
  if (!isFirebaseConfigured || !db) {
    return loadLocalTeacherGroups();
  }
  try {
    const snap = await getDocs(collection(db, COL_TEACHER_GROUPS));
    const list = snap.docs
      .map((d) => d.data() as TeacherGroup)
      .sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
    saveLocalTeacherGroups(list);
    return list;
  } catch (err) {
    console.warn('[Firestore] グループ一覧の取得に失敗しました（ローカルキャッシュを利用）:', err);
    return loadLocalTeacherGroups();
  }
}

export async function saveTeacherGroupToFirestore(group: TeacherGroup): Promise<void> {
  const cleaned = stripUndefined(group);
  if (isFirebaseConfigured && db) {
    await setDoc(doc(db, COL_TEACHER_GROUPS, cleaned.id), cleaned);
  }
  const currentLocal = loadLocalTeacherGroups();
  saveLocalTeacherGroups([
    ...currentLocal.filter((g) => g.id !== cleaned.id),
    cleaned,
  ]);
}

export async function deleteTeacherGroupFromFirestore(groupId: string): Promise<void> {
  const currentLocal = loadLocalTeacherGroups();
  saveLocalTeacherGroups(currentLocal.filter((g) => g.id !== groupId));
  if (!isFirebaseConfigured || !db) return;
  await deleteDoc(doc(db, COL_TEACHER_GROUPS, groupId));
}

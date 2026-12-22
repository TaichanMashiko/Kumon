import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  setDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  RemediationOutcomeRecord,
  StudentProgress,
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
  onUpdate: (items: AppFeedbackRecord[]) => void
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

  return onSnapshot(
    collection(db, COL_APP_FEEDBACK),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as AppFeedbackRecord)
        .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      onUpdate(list);
    },
    (err) => {
      console.error('[Firestore] フィードバック一覧の取得に失敗しました:', err);
      onUpdate([]);
    }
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

export async function fetchUserProfileFromFirestore(
  uid: string
): Promise<UserAccount | null> {
  if (!isFirebaseConfigured || !db) return null;
  const snap = await getDoc(doc(db, COL_USERS, uid));
  if (!snap.exists()) return null;
  return snap.data() as UserAccount;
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
    const snap = await getDoc(progRef);
    if (!snap.exists()) {
      await setDoc(progRef, createDefaultStudentProgress(user.id));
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
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  try {
    await setDoc(
      doc(db, COL_PROGRESS, progress.studentId),
      stripUndefined(progress)
    );
  } catch (err) {
    console.error('[Firestore] 進捗データの保存に失敗しました:', err);
  }
}

export function subscribeSingleStudentProgress(
  studentId: string,
  onUpdate: (progress: StudentProgress) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }
  const ref = doc(db, COL_PROGRESS, studentId);
  return onSnapshot(ref, (snap) => {
    if (snap.exists()) {
      onUpdate(snap.data() as StudentProgress);
    } else {
      onUpdate(createDefaultStudentProgress(studentId));
    }
  });
}

export function subscribeTeacherDashboardData(
  onUpdate: (students: UserAccount[], progressMap: ProgressMap) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }

  let latestStudents: UserAccount[] = [];
  let latestProgress: ProgressMap = {};
  let usersLoaded = false;
  let progressLoaded = false;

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
    collection(db, COL_USERS),
    where('role', '==', 'student')
  );
  const unsubUsers = onSnapshot(studentsQuery, (snap) => {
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
  });

  const unsubProgress = onSnapshot(collection(db, COL_PROGRESS), (snap) => {
    const map: ProgressMap = {};
    for (const d of snap.docs) {
      map[d.id] = d.data() as StudentProgress;
    }
    latestProgress = map;
    progressLoaded = true;
    emit();
  });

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
  const snap = await getDoc(doc(db, COL_VARIANTS, variantId));
  if (!snap.exists()) return null;
  return snap.data() as VariantProblemSet;
}

export async function saveSharedVariantToFirestore(
  variant: VariantProblemSet
): Promise<void> {
  if (!isFirebaseConfigured || !db) return;
  await setDoc(doc(db, COL_VARIANTS, variant.id), variant, { merge: true });
}

export function subscribeSharedVariantsFromFirestore(
  onUpdate: (variants: VariantProblemSet[]) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    return () => {};
  }
  return onSnapshot(collection(db, COL_VARIANTS), (snap) => {
    const list = snap.docs
      .map((d) => d.data() as VariantProblemSet)
      .sort((a, b) => a.id.localeCompare(b.id));
    onUpdate(list);
  });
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
  onUpdate: (entries: AnonymousStandingEntry[]) => void
): Unsubscribe {
  if (!isFirebaseConfigured || !db) {
    onUpdate([]);
    return () => {};
  }
  return onSnapshot(
    collection(db, COL_LEADERBOARD),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as AnonymousStandingEntry);
      onUpdate(list);
    },
    (err) => {
      console.error('[Firestore] 匿名立ち位置データの取得に失敗しました:', err);
      onUpdate([]);
    }
  );
}

const LOCAL_NICES_KEY = 'mathstep_friend_nices_v1';
const NICE_LOOKBACK_DAYS = 14;

export function subscribeFriendNices(
  onUpdate: (nices: FriendNiceReaction[]) => void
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
  // 過去14日分のみ購読（長期運用しても読み取り件数が無制限に増えないように最適化）
  const cutoffIso = new Date(
    Date.now() - NICE_LOOKBACK_DAYS * 24 * 60 * 60 * 1000
  ).toISOString();
  const recentNicesQuery = query(
    collection(db, COL_FRIEND_NICES),
    where('createdAt', '>=', cutoffIso)
  );
  return onSnapshot(
    recentNicesQuery,
    (snap) => {
      const list = snap.docs.map((d) => d.data() as FriendNiceReaction);
      onUpdate(list);
    },
    (err) => {
      console.error('[Firestore] フレンド「ナイス！」の取得に失敗しました:', err);
      onUpdate([]);
    }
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

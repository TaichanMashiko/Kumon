export interface StepStats {
  total_attempts: number;
  pass_rate_avg: number;
  clarity_score: number;
  confused_notes: string[];
}

export interface StepFrontmatter {
  id: string;
  title: string;
  stage: string;
  category: string;
  order: number;
  prerequisites: string[];
  question_count?: number;
  stats: StepStats;
  version: number;
  last_updated: string;
}

export interface StepDocument {
  frontmatter: StepFrontmatter;
  body: string;
  filePath: string;
  isAuxiliary: boolean;
}

export interface CurriculumStepNode {
  id: string;
  title: string;
  order: number;
  prerequisites: string[];
  file: string;
  is_auxiliary?: boolean;
  question_count?: number;
}

export interface CurriculumUnit {
  unit_id: string;
  title: string;
  stage: string;
  stage_level: 1 | 2 | 3 | 4; // 1:小学 2:中学 3:高校基礎 4:大学受験(数Ⅲ)
  category: string;
  description: string;
  steps: CurriculumStepNode[];
}

export interface CurriculumMap {
  version: number;
  last_updated: string;
  pass_threshold_percent?: number;
  units: CurriculumUnit[];
}

export type UserRole = 'student' | 'teacher';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  classLabel: string;
  grade?: string;
  classNumber?: number;
  studentNumber?: number;
  initials: string;
}

export interface ClarityRating {
  stepId: string;
  score: 1 | 2 | 3 | 4 | 5;
  updatedAt: string;
}

export interface ConfusionNoteEntry {
  id: string;
  stepId: string;
  text: string;
  createdAt: string;
}

export interface ApprovalRecord {
  id: string;
  stepId: string;
  accuracyPercent: number;
  correctCount?: number;
  totalCount?: number;
  /** 間違えた問題番号（1始まり・昇順ユニーク） */
  wrongProblemNumbers?: number[];
  /** グループ課題として採点・提出された場合のグループID */
  groupId?: string;
  passed: boolean;
  mode: 'teacher' | 'self-study';
  variantId?: string;
  approvedBy: string;
  approvedAt: string;
  comment?: string;
}

export interface VariantProblemItem {
  prompt: string;
  answer: string;
}

export interface VariantProblemSet {
  id: string;
  stepId: string;
  variantNumber: number;
  questionCount: number;
  markdown: string;
  problems?: VariantProblemItem[];
  createdAt: string;
  createdBy: 'gemini' | 'preset';
}

export interface AiChatMessage {
  id: string;
  role: 'student' | 'tutor';
  text: string;
  createdAt: string;
}

export interface ActiveRemediationContext {
  targetStepId: string;
  remediationStepId: string;
  accuracyBefore: number;
  startedAt: string;
  remediationPassed?: boolean;
}

export interface RemediationOutcomeRecord {
  id: string;
  studentId: string;
  targetStepId: string;
  remediationStepId: string;
  accuracyBefore: number;
  accuracyAfter: number;
  accuracyGain: number;
  passedAfter: boolean;
  recordedAt: string;
}

export interface StepRange {
  startStepId: string;
  endStepId: string;
  /** 任意の区間ラベル（例：数学Ⅰ、数学A） */
  label?: string;
}

export type GroupColorKey =
  | 'indigo'
  | 'emerald'
  | 'rose'
  | 'amber'
  | 'sky'
  | 'violet'
  | 'orange'
  | 'teal';

export interface GroupAssignment {
  /** 課題・宿題名（例：冬休み課題・二次関数） */
  title: string;
  /** 提出期限（任意、YYYY-MM-DD） */
  dueDate?: string;
  /** 対象ステップ範囲（複数単元跨ぎ・最大30区間） */
  ranges: StepRange[];
  /** true のとき、この課題区間内のみ生徒の自習モード（自己採点提出）を禁止し教員確認必須にする */
  disallowSelfStudy?: boolean;
  /** disallowSelfStudy が false/未設定のときに、この課題区間のみ個別に自習禁止とする生徒UID一覧 */
  selfStudyBlockedStudentIds?: string[];
  /** disallowSelfStudy が true のときに、この課題区間のみ個別に自習許可とする生徒UID一覧 */
  selfStudyAllowedStudentIds?: string[];
  updatedBy: string;
  updatedAt: string;
}

export interface TeacherGroup {
  id: string;
  /** グループ名（例：高1 数学ⅠA習熟、数Ⅱ補習） */
  name: string;
  /** グループ作成・担当教員のUID */
  teacherUid: string;
  /** 担当教員名（生徒側の色分け表示に使用） */
  teacherName: string;
  /** 教科や補足メモ（任意、例：数学Ⅰ、数学A） */
  subjectLabel?: string;
  /** 生徒画面でどの教員・グループの課題か判別する色 */
  color: GroupColorKey;
  /** 所属する生徒のUID一覧（複数グループに重複所属可能） */
  memberStudentIds: string[];
  /** このグループに出している宿題・課題範囲（任意） */
  assignment?: GroupAssignment;
  createdAt: string;
  updatedAt: string;
}

export interface TestScope {
  /** テスト名（例：2学期期末テスト） */
  title: string;
  /** テスト日（任意、YYYY-MM-DD） */
  examDate?: string;
  /** 複数単元を跨げるテスト範囲区間（最大30区間） */
  ranges: StepRange[];
  /** true のとき、このテスト範囲区間内のみ生徒の自習モード（自己採点提出）を禁止し教員確認必須にする */
  disallowSelfStudy?: boolean;
  updatedBy: string;
  updatedAt: string;
}

export interface StudyGoal {
  /** 到達したい目標ステップID（複数範囲時は最終範囲の終点ステップID） */
  targetStepId: string;
  /** 目標期限日（YYYY-MM-DD、ローカル日付） */
  targetDate: string;
  /** 任意の目標メモ（例：中間テストまで、数Ⅰ＋数A） */
  label?: string;
  /** 複数単元を跨ぐ目標範囲（任意・最大30区間。未指定時は従来通り現在位置〜targetStepId） */
  ranges?: StepRange[];
  setBy: 'student' | 'teacher';
  updatedAt: string;
}

export interface FollowUpAcknowledgment {
  /** 確認時点のステップID */
  stepId: string;
  /** 確認時点の提出回数（新たに提出・不合格が増えたら自動で再アラート） */
  attemptCount: number;
  acknowledgedAt: string;
  acknowledgedBy: string;
}

export interface StudentProgress {
  studentId: string;
  selfStudyEnabled: boolean;
  /** レベル自由選択モード（初回ログイン時はONで開始し、教員がポップアップで権限を確定） */
  freeSelectEnabled?: boolean;
  /** 初回ログイン直後で、教員によるレベル自由選択権限の確認待ちフラグ */
  freeSelectReviewPending?: boolean;
  passThresholdPercent: number; // default 90 (self-study enforces >= 90)
  completedStepIds: string[];
  currentStepId: string;
  /** 生徒がいま画面に表示して取り組んでいるステップID（自由選択・グループ課題・通常進度のいずれも含む） */
  activeViewingStepId?: string;
  /** activeViewingStepId の最終更新日時（ISO 8601） */
  activeViewingUpdatedAt?: string;
  streakCount: number;
  totalSolvedProblems: number;
  /** stepId -> active variant index (0 = original, 1+ = variant set #) */
  activeVariantByStep: Record<string, number>;
  /** stepIds that had <90% attempt and are queued for spaced review */
  reviewQueueStepIds: string[];
  /** Tracks active remediation loop so we measure whether returning to a prerequisite fixes the target step */
  activeRemediation?: ActiveRemediationContext;
  /** Historical remediation correlation outcomes for weekly curriculum evolution */
  remediationOutcomes?: RemediationOutcomeRecord[];
  /** いつまでに・どこまで進めるかの学習目標 */
  studyGoal?: StudyGoal;
  /** 教員が設定したテスト範囲（ステップ自由選択OFFの生徒でも範囲内のステップは選択可能） */
  testScope?: TestScope;
  /** 教員が指定した「自習モード禁止区間」（この区間内のみ自己採点提出を禁止し教員確認必須にする） */
  selfStudyBlockedRanges?: StepRange[];
  /** 教員が「要確認・要フォローを確認済み（レベル維持でOK）」と判断した記録 */
  followUpAcknowledged?: FollowUpAcknowledgment;
  /** LoL風フレンド欄でお気に入り登録した友人のユーザーID一覧 */
  favoriteFriendIds?: string[];
  clarityRatings: Record<string, ClarityRating>;
  confusionNotes: ConfusionNoteEntry[];
  approvals: ApprovalRecord[];
}

export interface FeedbackStepLog {
  step_id: string;
  new_attempts: number;
  accuracy_samples: number[];
  clarity_scores: number[];
  confused_notes: string[];
}

export interface FeedbackExportLog {
  exported_at: string;
  source: string;
  steps: FeedbackStepLog[];
  remediation_outcomes: RemediationOutcomeRecord[];
}

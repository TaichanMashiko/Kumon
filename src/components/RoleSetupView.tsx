import { useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { UserRole } from '../types/curriculum';

export interface RoleSetupPayload {
  role: UserRole;
  displayName: string;
  classLabel: string;
  grade?: string;
  classNumber?: number;
  studentNumber?: number;
}

interface RoleSetupViewProps {
  name: string;
  email: string;
  onComplete: (payload: RoleSetupPayload) => Promise<void>;
  onCancel: () => void;
}

const GRADE_OPTIONS = [
  '小学1年',
  '小学2年',
  '小学3年',
  '小学4年',
  '小学5年',
  '小学6年',
  '中学1年',
  '中学2年',
  '中学3年',
  '高校1年',
  '高校2年',
  '高校3年',
];

const CLASS_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);
const STUDENT_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

const KANA_MAP: Record<string, string> = {
  ガ: 'ｶﾞ', ギ: 'ｷﾞ', グ: 'ｸﾞ', ゲ: 'ｹﾞ', ゴ: 'ｺﾞ',
  ザ: 'ｻﾞ', ジ: 'ｼﾞ', ズ: 'ｽﾞ', ゼ: 'ｾﾞ', ゾ: 'ｿﾞ',
  ダ: 'ﾀﾞ', ヂ: 'ﾁﾞ', ヅ: 'ﾂﾞ', デ: 'ﾃﾞ', ド: 'ﾄﾞ',
  バ: 'ﾊﾞ', ビ: 'ﾋﾞ', ブ: 'ﾌﾞ', ベ: 'ﾍﾞ', ボ: 'ﾎﾞ',
  パ: 'ﾊﾟ', ピ: 'ﾋﾟ', プ: 'ﾌﾟ', ペ: 'ﾍﾟ', ポ: 'ﾎﾟ',
  ヴ: 'ｳﾞ', ヷ: 'ﾜﾞ', ヺ: 'ｦﾞ',
  ア: 'ｱ', イ: 'ｲ', ウ: 'ｳ', エ: 'ｴ', オ: 'ｵ',
  カ: 'ｶ', キ: 'ｷ', ク: 'ｸ', ケ: 'ｹ', コ: 'ｺ',
  サ: 'ｻ', シ: 'ｼ', ス: 'ｽ', セ: 'ｾ', ソ: 'ｿ',
  タ: 'ﾀ', チ: 'ﾁ', ツ: 'ﾂ', テ: 'ﾃ', ト: 'ﾄ',
  ナ: 'ﾅ', ニ: 'ﾆ', ヌ: 'ﾇ', ネ: 'ﾈ', ノ: 'ﾉ',
  ハ: 'ﾊ', ヒ: 'ﾋ', フ: 'ﾌ', ヘ: 'ﾍ', ホ: 'ﾎ',
  マ: 'ﾏ', ミ: 'ﾐ', ム: 'ﾑ', メ: 'ﾒ', モ: 'ﾓ',
  ヤ: 'ﾔ', ユ: 'ﾕ', ヨ: 'ﾖ',
  ラ: 'ﾗ', リ: 'ﾘ', ル: 'ﾙ', レ: 'ﾚ', ロ: 'ﾛ',
  ワ: 'ﾜ', ヲ: 'ｦ', ン: 'ﾝ',
  ァ: 'ｧ', ィ: 'ｨ', ゥ: 'ｩ', ェ: 'ｪ', ォ: 'ｫ',
  ッ: 'ｯ', ャ: 'ｬ', ュ: 'ｭ', ョ: 'ｮ',
  ー: 'ｰ', '・': '･',
};

/**
 * ひらがな・全角カタカナ・全角スペースを半角カタカナへ正規化する
 */
function toHalfWidthKatakana(raw: string): string {
  // ひらがな (U+3041〜U+3096) を全角カタカナへ変換
  const toKata = raw
    .replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60))
    .replace(/[\u3000\s]+/g, ' ')
    .trim();

  let out = '';
  for (const ch of toKata) {
    out += KANA_MAP[ch] ?? ch;
  }
  return out;
}

function isHalfWidthKatakanaName(str: string): boolean {
  return /^[ｦ-ﾟ]+(?:\s+[ｦ-ﾟ]+)*$/.test(str.trim());
}

export function RoleSetupView({
  name,
  email,
  onComplete,
  onCancel,
}: RoleSetupViewProps) {
  const normalizedGoogleName = toHalfWidthKatakana(name || '');
  const hasAutoHalfWidthKana = isHalfWidthKatakanaName(normalizedGoogleName);

  const [role, setRole] = useState<UserRole>('student');
  const [studentKanaName, setStudentKanaName] = useState(
    hasAutoHalfWidthKana ? normalizedGoogleName : ''
  );
  const [teacherName, setTeacherName] = useState(name || '');
  const [grade, setGrade] = useState('高校1年');
  const [classNumber, setClassNumber] = useState<number>(1);
  const [studentNumber, setStudentNumber] = useState<number>(1);
  const [teacherDept, setTeacherDept] = useState('数学科');
  const [passcode, setPasscode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const requiredPasscode = (import.meta.env.VITE_TEACHER_PASSCODE || '').trim();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (role === 'student') {
      const finalKana = hasAutoHalfWidthKana
        ? normalizedGoogleName
        : toHalfWidthKatakana(studentKanaName);
      if (!finalKana || !isHalfWidthKatakanaName(finalKana)) {
        setError('お名前は半角カタカナで入力してください（例：ﾔﾏﾀﾞ ﾀﾛｳ）。');
        return;
      }

      setSubmitting(true);
      setError(null);
      try {
        await onComplete({
          role: 'student',
          displayName: finalKana,
          classLabel: `${grade} ${classNumber}組 ${studentNumber}番`,
          grade,
          classNumber,
          studentNumber,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : '登録に失敗しました。もう一度お試しください。'
        );
        setSubmitting(false);
      }
      return;
    }

    const cleanTeacher = teacherName.trim();
    if (!cleanTeacher) {
      setError('お名前を入力してください。');
      return;
    }
    if (requiredPasscode && passcode.trim() !== requiredPasscode) {
      setError('教員パスコードが正しくありません。');
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await onComplete({
        role: 'teacher',
        displayName: cleanTeacher,
        classLabel: teacherDept.trim() || '数学科',
      });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '登録に失敗しました。もう一度お試しください。'
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F4F6F4] px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-8 shadow-[0_2px_12px_rgba(15,23,42,0.06)]">
        <h1 className="text-lg font-bold tracking-tight text-slate-900">
          アカウント登録
        </h1>
        <p className="mt-1 text-xs text-slate-500">{email}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          {/* Role Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRole('student');
                setError(null);
              }}
              className={`rounded-xl border py-3 text-sm font-semibold transition ${
                role === 'student'
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              生徒
            </button>
            <button
              type="button"
              onClick={() => {
                setRole('teacher');
                setError(null);
              }}
              className={`rounded-xl border py-3 text-sm font-semibold transition ${
                role === 'teacher'
                  ? 'border-teal-700 bg-teal-700 text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              教員
            </button>
          </div>

          {/* Student: Auto Half-Width Katakana Name from Google Account + Grade/Class/Number ONLY */}
          {role === 'student' ? (
            <>
              {hasAutoHalfWidthKana ? (
                <div className="rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3">
                  <div className="text-[11px] font-bold text-teal-800">
                    お名前（Googleアカウントから自動取得）
                  </div>
                  <div className="mt-1 font-mono text-base font-bold text-slate-900">
                    {normalizedGoogleName}
                  </div>
                  <p className="mt-1 text-[11px] text-teal-900/75">
                    ※ 学年・組・出席番号のみ選択してください
                  </p>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    お名前（半角カタカナ）
                  </label>
                  <input
                    type="text"
                    value={studentKanaName}
                    onChange={(e) => setStudentKanaName(e.target.value)}
                    onBlur={() => setStudentKanaName((v) => toHalfWidthKatakana(v))}
                    placeholder="例：ﾔﾏﾀﾞ ﾀﾛｳ"
                    className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                  />
                  <p className="mt-1.5 text-[11px] text-slate-400">
                    ※ 半角カタカナで統一されます（全角カタカナ・ひらがなで入力しても自動で半角カタカナに変換されます）
                  </p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">学年</label>
                  <select
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">組</label>
                  <select
                    value={classNumber}
                    onChange={(e) => setClassNumber(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                  >
                    {CLASS_NUMBERS.map((c) => (
                      <option key={c} value={c}>
                        {c}組
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">出席番号</label>
                  <select
                    value={studentNumber}
                    onChange={(e) => setStudentNumber(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-2.5 text-sm font-medium text-slate-900 focus:border-teal-700 focus:bg-white focus:outline-none"
                  >
                    {STUDENT_NUMBERS.map((n) => (
                      <option key={n} value={n}>
                        {n}番
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block text-xs font-semibold text-slate-700">お名前</label>
                <input
                  type="text"
                  value={teacherName}
                  onChange={(e) => setTeacherName(e.target.value)}
                  placeholder="例：山田 太郎"
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700">担当教科</label>
                <input
                  type="text"
                  value={teacherDept}
                  onChange={(e) => setTeacherDept(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
                />
              </div>
            </>
          )}

          {role === 'teacher' && requiredPasscode && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                教員パスコード
              </label>
              <input
                type="password"
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
            </div>
          )}

          {error && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {error}
            </p>
          )}

          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={onCancel}
              className="text-xs font-medium text-slate-500 hover:text-slate-900"
            >
              戻る
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
              はじめる
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

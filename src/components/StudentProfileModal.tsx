import { useState } from 'react';
import { Loader2, UserCog, X } from 'lucide-react';
import {
  CLASS_NUMBERS,
  GRADE_OPTIONS,
  isHalfWidthKatakanaName,
  parseStudentProfileDefaults,
  STUDENT_NUMBERS,
  toHalfWidthKatakana,
} from '../lib/kanaUtils';
import type { UserAccount } from '../types/curriculum';

interface StudentProfileModalProps {
  student: UserAccount;
  /** 教員が編集しているか、またはGoogle表示名が半角カタカナ未設定の場合に名前欄を編集可にする */
  allowNameEdit: boolean;
  /** 本人編集時にGoogleアカウントから自動取得された半角カタカナ名（あれば優先固定） */
  lockedGoogleKanaName?: string;
  editorRole: 'student' | 'teacher';
  onSave: (updated: UserAccount) => Promise<void>;
  onClose: () => void;
}

export function StudentProfileModal({
  student,
  allowNameEdit,
  lockedGoogleKanaName,
  editorRole,
  onSave,
  onClose,
}: StudentProfileModalProps) {
  const defaults = parseStudentProfileDefaults(student);
  const initialName = lockedGoogleKanaName || toHalfWidthKatakana(student.name || '');

  const [nameInput, setNameInput] = useState(initialName);
  const [grade, setGrade] = useState(defaults.grade);
  const [classNumber, setClassNumber] = useState(defaults.classNumber);
  const [studentNumber, setStudentNumber] = useState(defaults.studentNumber);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const finalName = lockedGoogleKanaName
      ? lockedGoogleKanaName
      : allowNameEdit
      ? toHalfWidthKatakana(nameInput)
      : student.name;

    if (allowNameEdit && (!finalName || !isHalfWidthKatakanaName(finalName))) {
      setError('お名前は半角カタカナで入力してください（例：ﾔﾏﾀﾞ ﾀﾛｳ）。');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const updated: UserAccount = {
        ...student,
        name: finalName,
        initials: finalName.slice(0, 1).toUpperCase(),
        grade,
        classNumber,
        studentNumber,
        classLabel: `${grade} ${classNumber}組 ${studentNumber}番`,
      };
      await onSave(updated);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : '保存に失敗しました。もう一度お試しください。'
      );
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 px-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label="生徒プロフィールの修正"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
          <div className="flex items-center gap-2">
            <UserCog className="h-4 w-4 text-teal-700" />
            <h2 className="text-sm font-bold text-slate-900">
              {editorRole === 'teacher' ? '生徒プロフィールの修正' : 'プロフィールの修正'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
            aria-label="閉じる"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Name Display or Half-Width Katakana Edit */}
          {lockedGoogleKanaName || !allowNameEdit ? (
            <div className="rounded-xl border border-teal-200 bg-teal-50/60 px-4 py-3">
              <div className="text-[11px] font-bold text-teal-800">
                お名前（Googleアカウントと自動連携・半角カタカナ）
              </div>
              <div className="mt-1 font-mono text-base font-bold text-slate-900">
                {lockedGoogleKanaName || student.name}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">{student.email}</div>
            </div>
          ) : (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                お名前（半角カタカナ）
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                onBlur={() => setNameInput((v) => toHalfWidthKatakana(v))}
                placeholder="例：ﾔﾏﾀﾞ ﾀﾛｳ"
                className="mt-1.5 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-teal-700 focus:outline-none"
              />
              <p className="mt-1 text-[11px] text-slate-400">
                ※ 全角カタカナ・ひらがなで入力しても自動で半角カタカナに変換されます
              </p>
            </div>
          )}

          {/* Grade / Class / Attendance Number */}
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

          {error && (
            <p className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
              {error}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
            >
              キャンセル
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-5 py-2 text-xs font-bold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>保存する</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

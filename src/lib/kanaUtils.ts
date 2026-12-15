export const GRADE_OPTIONS = [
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
] as const;

export const CLASS_NUMBERS = Array.from({ length: 12 }, (_, i) => i + 1);
export const STUDENT_NUMBERS = Array.from({ length: 45 }, (_, i) => i + 1);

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
export function toHalfWidthKatakana(raw: string): string {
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

export function isHalfWidthKatakanaName(str: string): boolean {
  return /^[ｦ-ﾟ]+(?:\s+[ｦ-ﾟ]+)*$/.test(str.trim());
}

/**
 * 既存生徒の classLabel（例: "高校1年 2組 15番"）から学年・組・番号の初期値を復元する
 */
export function parseStudentProfileDefaults(student: {
  grade?: string;
  classNumber?: number;
  studentNumber?: number;
  classLabel?: string;
}): { grade: string; classNumber: number; studentNumber: number } {
  let grade = student.grade || '';
  let classNumber = student.classNumber;
  let studentNumber = student.studentNumber;

  const label = student.classLabel || '';
  if (!grade) {
    const matchedGrade = GRADE_OPTIONS.find((g) => label.includes(g));
    grade = matchedGrade || '高校1年';
  }
  if (typeof classNumber !== 'number') {
    const cm = label.match(/(\d+)\s*組/);
    classNumber = cm ? Number(cm[1]) : 1;
  }
  if (typeof studentNumber !== 'number') {
    const nm = label.match(/(\d+)\s*番/);
    studentNumber = nm ? Number(nm[1]) : 1;
  }

  return {
    grade,
    classNumber: Math.min(12, Math.max(1, classNumber)),
    studentNumber: Math.min(45, Math.max(1, studentNumber)),
  };
}

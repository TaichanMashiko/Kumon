import { ALL_MICRO_STEPS, MICRO_STEPS_BY_ID } from './contentLoader';
import { PRIME_UNITS_BY_ID } from '../curriculum/primeEngine';

export type PrimeSubjectFilter = 'all' | '数学Ⅰ' | '数学A';

export interface PrimeStepIndexEntry {
  stepId: string;
  stepNumber: number; // 1-based
  subject: '数学Ⅰ' | '数学A';
  stage: string;
  category: string;
  title: string;
  sectionTitle: string;
  rangeLabel: string;
  questionCount: number;
  codes: string[];
  problemNumbers: number[];
  minProblemNum: number | null;
  maxProblemNum: number | null;
}

export interface PrimeSearchMatch {
  entry: PrimeStepIndexEntry;
  matchKind: 'exact_code' | 'exact_number' | 'range_hit' | 'keyword' | 'browse';
  matchedCodes: string[];
}

function normalizeQuery(raw: string): string {
  return raw
    .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[Ａ-Ｚａ-ｚ]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/（/g, '(')
    .replace(/）/g, ')')
    .replace(/[－ー―]/g, '-')
    .replace(/\u3000/g, ' ')
    .trim();
}

function extractMainProblemNumber(code: string): number | null {
  const m = code.match(/^(\d+)/);
  if (!m) return null;
  const n = parseInt(m[1], 10);
  return Number.isNaN(n) ? null : n;
}

let cachedIndex: PrimeStepIndexEntry[] | null = null;

/**
 * 全880ステップから PRIME 収録ステップの問題番号インデックスを構築
 */
export function getPrimeStepIndex(): PrimeStepIndexEntry[] {
  if (cachedIndex) return cachedIndex;

  const entries: PrimeStepIndexEntry[] = [];
  ALL_MICRO_STEPS.forEach((step, idx) => {
    const spec = MICRO_STEPS_BY_ID[step.id];
    if (!spec || spec.template !== 'prime_workbook') return;
    const unitId = String(spec.params?.unitId ?? '');
    const unit = PRIME_UNITS_BY_ID.get(unitId);
    if (!unit) return;

    const sliceStart = Number(spec.params?.sliceStart ?? 0);
    const sliceEnd = Number(spec.params?.sliceEnd ?? unit.slots.length);
    const slice = unit.slots.slice(sliceStart, sliceEnd);
    const codes = slice.map((sl) => sl.code);
    const numSet = new Set<number>();
    for (const c of codes) {
      const n = extractMainProblemNumber(c);
      if (n !== null) numSet.add(n);
    }
    const problemNumbers = Array.from(numSet).sort((a, b) => a - b);
    const minProblemNum = problemNumbers.length > 0 ? problemNumbers[0] : null;
    const maxProblemNum =
      problemNumbers.length > 0 ? problemNumbers[problemNumbers.length - 1] : null;

    const rangeLabel =
      minProblemNum !== null && maxProblemNum !== null
        ? minProblemNum === maxProblemNum
          ? `No.${minProblemNum}`
          : `No.${minProblemNum}〜${maxProblemNum}`
        : unit.rangeLabel;

    entries.push({
      stepId: step.id,
      stepNumber: idx + 1,
      subject: unit.subject,
      stage: step.stage,
      category: step.category,
      title: step.title,
      sectionTitle: unit.sectionTitle,
      rangeLabel,
      questionCount: step.questionCount,
      codes,
      problemNumbers,
      minProblemNum,
      maxProblemNum,
    });
  });

  cachedIndex = entries;
  return entries;
}

/**
 * PRIMEの問題番号（例：「123」「45(2)」「数A 12」「因数分解」）から該当ステップを検索
 */
export function searchPrimeSteps(
  rawQuery: string,
  subjectFilter: PrimeSubjectFilter = 'all'
): PrimeSearchMatch[] {
  const index = getPrimeStepIndex();
  let normalized = normalizeQuery(rawQuery);

  // 入力内の「数学Ⅰ」「数1」「数I」「数学A」「数A」を自動解釈して科目フィルタ補助
  let effectiveSubject: PrimeSubjectFilter = subjectFilter;
  if (/^(?:数学|数)?[ⅠI1]\s+/.test(normalized)) {
    if (effectiveSubject === 'all') effectiveSubject = '数学Ⅰ';
    normalized = normalized.replace(/^(?:数学|数)?[ⅠI1]\s+/, '').trim();
  } else if (/^(?:数学|数)?[Aa]\s+/.test(normalized)) {
    if (effectiveSubject === 'all') effectiveSubject = '数学A';
    normalized = normalized.replace(/^(?:数学|数)?[Aa]\s+/, '').trim();
  }
  normalized = normalized.replace(/^(?:PRIME|prime|問|No\.?|#)\s*/i, '').trim();

  const pool =
    effectiveSubject === 'all'
      ? index
      : index.filter((e) => e.subject === effectiveSubject);

  if (!normalized) {
    return pool.map((entry) => ({
      entry,
      matchKind: 'browse',
      matchedCodes: [],
    }));
  }

  // パターン1: 小問付き番号（例: "123(2)" or "123-2" or "123 2"）
  const subMatch = normalized.match(/^(\d+)\s*(?:\((\d+)\)|[-ー](\d+)|\s+(\d+))$/);
  if (subMatch) {
    const mainNum = parseInt(subMatch[1], 10);
    const subNum = subMatch[2] || subMatch[3] || subMatch[4];
    const targetCode = `${mainNum}(${subNum})`;

    const exactCodeHits: PrimeSearchMatch[] = [];
    const exactNumHits: PrimeSearchMatch[] = [];
    const rangeHits: PrimeSearchMatch[] = [];

    for (const entry of pool) {
      if (entry.codes.includes(targetCode)) {
        exactCodeHits.push({ entry, matchKind: 'exact_code', matchedCodes: [targetCode] });
      } else if (entry.problemNumbers.includes(mainNum)) {
        exactNumHits.push({
          entry,
          matchKind: 'exact_number',
          matchedCodes: entry.codes.filter((c) => extractMainProblemNumber(c) === mainNum),
        });
      } else if (
        entry.minProblemNum !== null &&
        entry.maxProblemNum !== null &&
        mainNum >= entry.minProblemNum &&
        mainNum <= entry.maxProblemNum
      ) {
        rangeHits.push({ entry, matchKind: 'range_hit', matchedCodes: [] });
      }
    }
    return [...exactCodeHits, ...exactNumHits, ...rangeHits];
  }

  // パターン2: 問題番号のみ（例: "123"）
  const numOnly = normalized.match(/^(\d+)$/);
  if (numOnly) {
    const targetNum = parseInt(numOnly[1], 10);
    const exactNumHits: PrimeSearchMatch[] = [];
    const rangeHits: PrimeSearchMatch[] = [];

    for (const entry of pool) {
      if (entry.problemNumbers.includes(targetNum)) {
        exactNumHits.push({
          entry,
          matchKind: 'exact_number',
          matchedCodes: entry.codes.filter((c) => extractMainProblemNumber(c) === targetNum),
        });
      } else if (
        entry.minProblemNum !== null &&
        entry.maxProblemNum !== null &&
        targetNum >= entry.minProblemNum &&
        targetNum <= entry.maxProblemNum
      ) {
        rangeHits.push({ entry, matchKind: 'range_hit', matchedCodes: [] });
      }
    }
    return [...exactNumHits, ...rangeHits];
  }

  // パターン3: 単元名・キーワード検索
  const lower = normalized.toLowerCase();
  return pool
    .filter((entry) => {
      const hay = `${entry.subject} ${entry.stage} ${entry.category} ${entry.sectionTitle} ${entry.title} ${entry.rangeLabel} step${entry.stepNumber}`.toLowerCase();
      return hay.includes(lower);
    })
    .map((entry) => ({
      entry,
      matchKind: 'keyword' as const,
      matchedCodes: [],
    }));
}

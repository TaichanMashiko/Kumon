import { MICRO_STEPS_BY_ID } from '../curriculum';
import { generateWorksheetData, renderStepMarkdown } from '../curriculum/mathEngine';
import {
  getPrimeOriginalProblems,
  getPrimeSucceedSupplements,
} from '../curriculum/primeEngine';
import type { StepDocument, VariantProblemSet } from '../types/curriculum';
import { buildAuthJsonHeaders } from './apiClient';
import { isFirebaseConfigured } from './firebase';
import {
  fetchSharedVariantFromFirestore,
  saveSharedVariantIfAbsentToFirestore,
} from './firestoreSync';

const VARIANT_POOL_KEY = 'mathstep_shared_variant_pool_v6';

export const PRESET_VARIANTS: VariantProblemSet[] = [];

export function loadSharedVariantPool(): VariantProblemSet[] {
  try {
    const raw = localStorage.getItem(VARIANT_POOL_KEY);
    if (!raw) return [];
    return JSON.parse(raw) as VariantProblemSet[];
  } catch {
    return [];
  }
}

export function saveSharedVariantPool(pool: VariantProblemSet[]): void {
  try {
    localStorage.setItem(VARIANT_POOL_KEY, JSON.stringify(pool));
  } catch {
    // Ignore storage errors
  }
}

export function upsertSharedVariant(variant: VariantProblemSet): VariantProblemSet[] {
  const pool = loadSharedVariantPool();
  const idx = pool.findIndex(
    (v) => v.stepId === variant.stepId && v.variantNumber === variant.variantNumber
  );
  if (idx >= 0) {
    pool[idx] = variant;
  } else {
    pool.push(variant);
  }
  saveSharedVariantPool(pool);
  return pool;
}

function shouldUseGeminiForVariants(stage: string): boolean {
  return stage.startsWith('高校') || stage.startsWith('大学入試');
}

function isValidCachedVariantForStep(
  v: VariantProblemSet | null | undefined,
  expectedCount: number,
  primeOriginals: Array<{ prompt: string; answer: string }> | null,
  expectedSucceedCount = 0
): boolean {
  if (!v || !Array.isArray(v.problems) || v.problems.length !== expectedCount) {
    return false;
  }
  if (primeOriginals && primeOriginals.length > 0) {
    // PRIME 統合ステップでは先頭に必ず PRIME 原題がそのまま含まれていることを検証
    for (let i = 0; i < primeOriginals.length; i += 1) {
      if (v.problems[i]?.prompt !== primeOriginals[i].prompt) {
        return false;
      }
    }
    // サクシード補充層がある単元では、その直後にサクシード問題が配置されていることを検証
    for (let j = 0; j < expectedSucceedCount; j += 1) {
      const p = v.problems[primeOriginals.length + j]?.prompt ?? '';
      if (!p.startsWith('**【サクシード')) {
        return false;
      }
    }
  }
  return true;
}

export type VariantLoadPhase = 'checking' | 'generating_first' | 'generating_retry';

export async function getOrGenerateVariantSet(
  step: StepDocument,
  variantNumber: number,
  onStatusChange?: (phase: VariantLoadPhase) => void
): Promise<{
  variant: VariantProblemSet;
  source: 'firestore-cache' | 'local-cache' | 'generator' | 'gemini';
}> {
  onStatusChange?.('checking');
  const stepId = step.frontmatter.id;
  const spec = MICRO_STEPS_BY_ID[stepId];
  const questionCount = spec?.questionCount ?? step.frontmatter.question_count ?? 10;
  const isPrimeWorkbook = spec?.template === 'prime_workbook';
  const primeOriginals = isPrimeWorkbook && spec ? getPrimeOriginalProblems(spec) : null;
  const succeedCount = isPrimeWorkbook ? Number(spec?.params?.succeedSupplementCount ?? 0) : 0;
  const aiCount = isPrimeWorkbook ? Number(spec?.params?.aiSupplementCount ?? 0) : 0;
  // Firestoreルール (variantNumber >= 1) に適合させるため、PRIMEの初回(0)はv1、再挑戦1はv2…として共有保存
  const storageVariantNum = isPrimeWorkbook ? variantNumber + 1 : Math.max(1, variantNumber);

  const isValidForThisStep = (v: VariantProblemSet | null | undefined) =>
    isValidCachedVariantForStep(v, questionCount, primeOriginals, succeedCount);

  // 1. Check Firestore shared pool first (サーバー正規版を直接参照 -> 生徒同士・教員画面の完全一致を保証)
  if (isFirebaseConfigured && (!isPrimeWorkbook || aiCount > 0)) {
    const remoteHit = await fetchSharedVariantFromFirestore(stepId, storageVariantNum);
    if (isValidForThisStep(remoteHit)) {
      upsertSharedVariant(remoteHit!);
      return { variant: remoteHit!, source: 'firestore-cache' };
    }
  }

  // 2. Check local shared cache (Firebase有効時は先勝ちトランザクションでサーバーと一致させてから採用)
  const localPool = loadSharedVariantPool();
  const localHit = localPool.find(
    (v) =>
      v.stepId === stepId &&
      v.variantNumber === storageVariantNum &&
      isValidForThisStep(v)
  );
  if (localHit) {
    if (isFirebaseConfigured && (!isPrimeWorkbook || aiCount > 0)) {
      const canonical = await saveSharedVariantIfAbsentToFirestore(
        localHit,
        isValidForThisStep
      );
      upsertSharedVariant(canonical);
      return {
        variant: canonical,
        source: canonical.id === localHit.id && canonical.createdAt === localHit.createdAt
          ? 'local-cache'
          : 'firestore-cache',
      };
    }
    return { variant: localHit, source: 'local-cache' };
  }

  // 3A. PRIME 3層統合ドリル（PRIME原題 ＋ サクシード同範囲問題 ＋ Gemini AI類題）：
  if (isPrimeWorkbook && spec && primeOriginals) {
    // 過去のバリエーション（v1..v(storageVariantNum-1)）の補充問題を集めて重複生成を防ぐ
    const prevSucceedPrompts = new Set<string>();
    const previousSupplementPrompts: string[] = [];
    for (const prev of localPool) {
      if (prev.stepId === stepId && prev.variantNumber < storageVariantNum && Array.isArray(prev.problems)) {
        for (const pr of prev.problems.slice(primeOriginals.length)) {
          if (!pr?.prompt) continue;
          if (pr.prompt.startsWith('**【サクシード')) {
            prevSucceedPrompts.add(pr.prompt);
          } else {
            previousSupplementPrompts.push(pr.prompt);
          }
        }
      }
    }

    // 2層目: 同範囲サクシード問題（使える単元ではAIより優先して組み込む）
    const succeedSupplements = getPrimeSucceedSupplements(spec, variantNumber, prevSucceedPrompts);

    // 3層目: まだ10問/20問に足りない分（aiCount > 0）だけ Gemini API で新規AI類題生成！
    const needAiCount = Math.max(0, questionCount - primeOriginals.length - succeedSupplements.length);
    if (needAiCount > 0) {
      onStatusChange?.(variantNumber === 0 ? 'generating_first' : 'generating_retry');
      try {
        const headers = await buildAuthJsonHeaders();
        const res = await fetch('/api/generate-variants', {
          method: 'POST',
          headers,
          body: JSON.stringify({
            mode: 'prime_supplement',
            stepId,
            title: step.frontmatter.title,
            stage: step.frontmatter.stage,
            category: step.frontmatter.category,
            questionCount,
            variantNumber: storageVariantNum,
            primeOriginals,
            succeedSupplements,
            supplementCount: needAiCount,
            previousSupplementPrompts,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            variant: VariantProblemSet;
            reused: boolean;
          };
          if (isValidCachedVariantForStep(data.variant, questionCount, primeOriginals, succeedSupplements.length)) {
            const canonical = isFirebaseConfigured
              ? await saveSharedVariantIfAbsentToFirestore(data.variant, isValidForThisStep)
              : data.variant;
            upsertSharedVariant(canonical);
            return {
              variant: canonical,
              source: canonical.createdAt === data.variant.createdAt ? 'gemini' : 'firestore-cache',
            };
          }
        }
      } catch {
        // API混雑・通信エラー時のみ下のフォールバックへ安全に切替
      }
    }

    // PRIME＋サクシードのみで完結（needAiCount === 0）またはAPIフォールバック
    const generated = generateWorksheetData(spec, variantNumber);
    const fallbackVariant: VariantProblemSet = {
      id: `${stepId}-v${storageVariantNum}`,
      stepId,
      variantNumber: storageVariantNum,
      questionCount: generated.questionCount,
      markdown: renderStepMarkdown(spec, variantNumber).slice(0, 48000),
      problems: generated.problems,
      createdAt: new Date().toISOString(),
      createdBy: 'preset',
    };
    const canonical =
      isFirebaseConfigured && needAiCount > 0
        ? await saveSharedVariantIfAbsentToFirestore(fallbackVariant, isValidForThisStep)
        : fallbackVariant;
    upsertSharedVariant(canonical);
    return {
      variant: canonical,
      source: canonical.createdAt === fallbackVariant.createdAt ? 'generator' : 'firestore-cache',
    };
  }

  // 3B. 高校・大学入試レベル（PRIME以外）は Gemini API で「真の類題」を生成し、先勝ちトランザクションで全員同一セットを共有！
  if (shouldUseGeminiForVariants(step.frontmatter.stage)) {
    onStatusChange?.('generating_retry');
    try {
      const originalData = spec ? generateWorksheetData(spec, 0) : null;
      const headers = await buildAuthJsonHeaders();
      const res = await fetch('/api/generate-variants', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          mode: 'full',
          stepId,
          title: step.frontmatter.title,
          stage: step.frontmatter.stage,
          category: step.frontmatter.category,
          questionCount,
          variantNumber,
          originalProblems: originalData?.problems ?? [],
        }),
      });

      if (res.ok) {
        const data = (await res.json()) as {
          variant: VariantProblemSet;
          reused: boolean;
        };
        if (data.variant?.problems && data.variant.problems.length > 0) {
          const canonical = isFirebaseConfigured
            ? await saveSharedVariantIfAbsentToFirestore(data.variant, isValidForThisStep)
            : data.variant;
          upsertSharedVariant(canonical);
          return {
            variant: canonical,
            source: canonical.createdAt === data.variant.createdAt ? 'gemini' : 'firestore-cache',
          };
        }
      }
    } catch {
      // Fallback gracefully to zero-overlap deterministic generator below
    }
  }

  // 4. 小中計算ドリル（重複排除＋虫食い/文章題構造変化）＆フォールバック
  if (spec) {
    const generated = generateWorksheetData(spec, variantNumber);
    const variant: VariantProblemSet = {
      id: `${stepId}-v${variantNumber}`,
      stepId,
      variantNumber,
      questionCount: generated.questionCount,
      markdown: renderStepMarkdown(spec, variantNumber).slice(0, 48000),
      problems: generated.problems,
      createdAt: new Date().toISOString(),
      createdBy: 'preset',
    };
    const canonical = isFirebaseConfigured
      ? await saveSharedVariantIfAbsentToFirestore(variant, isValidForThisStep)
      : variant;
    upsertSharedVariant(canonical);
    return {
      variant: canonical,
      source: canonical.createdAt === variant.createdAt ? 'generator' : 'firestore-cache',
    };
  }

  throw new Error('類題の生成に失敗しました。');
}

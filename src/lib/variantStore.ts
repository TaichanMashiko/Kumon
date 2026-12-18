import { MICRO_STEPS_BY_ID } from '../curriculum';
import { generateWorksheetData, renderStepMarkdown } from '../curriculum/mathEngine';
import { getPrimeOriginalProblems } from '../curriculum/primeEngine';
import type { StepDocument, VariantProblemSet } from '../types/curriculum';
import { isFirebaseConfigured } from './firebase';
import {
  fetchSharedVariantFromFirestore,
  saveSharedVariantToFirestore,
} from './firestoreSync';

const VARIANT_POOL_KEY = 'mathstep_shared_variant_pool_v4';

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
  primeOriginals: Array<{ prompt: string; answer: string }> | null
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
  }
  return true;
}

export async function getOrGenerateVariantSet(
  step: StepDocument,
  variantNumber: number
): Promise<{
  variant: VariantProblemSet;
  source: 'firestore-cache' | 'local-cache' | 'generator' | 'gemini';
}> {
  const stepId = step.frontmatter.id;
  const spec = MICRO_STEPS_BY_ID[stepId];
  const questionCount = spec?.questionCount ?? step.frontmatter.question_count ?? 10;
  const isPrimeWorkbook = spec?.template === 'prime_workbook';
  const primeOriginals = isPrimeWorkbook && spec ? getPrimeOriginalProblems(spec) : null;
  // Firestoreルール (variantNumber >= 1) に適合させるため、PRIMEの初回(0)はv1、再挑戦1はv2…として共有保存
  const storageVariantNum = isPrimeWorkbook ? variantNumber + 1 : Math.max(1, variantNumber);

  // 1. Check Firestore shared pool first (shared across ALL students & devices -> APIコスト最小化)
  if (isFirebaseConfigured) {
    const remoteHit = await fetchSharedVariantFromFirestore(stepId, storageVariantNum);
    if (isValidCachedVariantForStep(remoteHit, questionCount, primeOriginals)) {
      upsertSharedVariant(remoteHit!);
      return { variant: remoteHit!, source: 'firestore-cache' };
    }
  }

  // 2. Check local shared cache
  const localPool = loadSharedVariantPool();
  const localHit = localPool.find(
    (v) =>
      v.stepId === stepId &&
      v.variantNumber === storageVariantNum &&
      isValidCachedVariantForStep(v, questionCount, primeOriginals)
  );
  if (localHit) {
    if (isFirebaseConfigured && localHit.createdBy === 'gemini') {
      void saveSharedVariantToFirestore(localHit);
    }
    return { variant: localHit, source: 'local-cache' };
  }

  // 3A. PRIME 統合ドリル（初回も再挑戦も）：
  //     先頭に必ず PRIME 原題そのままを置き、10問/20問に足りない分を Gemini API で新規AI類題生成！
  if (isPrimeWorkbook && spec && primeOriginals) {
    const supplementCount = Math.max(0, questionCount - primeOriginals.length);
    if (supplementCount > 0) {
      // 過去のバリエーション（v1..v(storageVariantNum-1)）のAI類題部分を集めて重複生成を防ぐ
      const previousSupplementPrompts: string[] = [];
      for (const prev of localPool) {
        if (prev.stepId === stepId && prev.variantNumber < storageVariantNum && Array.isArray(prev.problems)) {
          for (const pr of prev.problems.slice(primeOriginals.length)) {
            if (pr?.prompt) previousSupplementPrompts.push(pr.prompt);
          }
        }
      }

      try {
        const res = await fetch('/api/generate-variants', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            mode: 'prime_supplement',
            stepId,
            title: step.frontmatter.title,
            stage: step.frontmatter.stage,
            category: step.frontmatter.category,
            questionCount,
            variantNumber: storageVariantNum,
            primeOriginals,
            supplementCount,
            previousSupplementPrompts,
          }),
        });

        if (res.ok) {
          const data = (await res.json()) as {
            variant: VariantProblemSet;
            reused: boolean;
          };
          if (isValidCachedVariantForStep(data.variant, questionCount, primeOriginals)) {
            upsertSharedVariant(data.variant);
            if (isFirebaseConfigured) {
              await saveSharedVariantToFirestore(data.variant);
            }
            return { variant: data.variant, source: 'gemini' };
          }
        }
      } catch {
        // API混雑・通信エラー時のみ下のフォールバックへ安全に切替
      }
    }

    // PRIME フォールバック（PRIME原題は必ず先頭に保持＋コード類題で補充。Firestoreには上書きしない）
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
    return { variant: fallbackVariant, source: 'generator' };
  }

  // 3B. 高校・大学入試レベル（PRIME以外）は Gemini API で「真の類題」を生成し、Firestore へ保存して全生徒で再利用！
  if (shouldUseGeminiForVariants(step.frontmatter.stage)) {
    try {
      const originalData = spec ? generateWorksheetData(spec, 0) : null;
      const res = await fetch('/api/generate-variants', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
          upsertSharedVariant(data.variant);
          if (isFirebaseConfigured) {
            await saveSharedVariantToFirestore(data.variant);
          }
          return { variant: data.variant, source: 'gemini' };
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
      markdown: renderStepMarkdown(spec, variantNumber),
      problems: generated.problems,
      createdAt: new Date().toISOString(),
      createdBy: 'preset',
    };
    upsertSharedVariant(variant);
    if (isFirebaseConfigured) {
      void saveSharedVariantToFirestore(variant);
    }
    return { variant, source: 'generator' };
  }

  throw new Error('類題の生成に失敗しました。');
}

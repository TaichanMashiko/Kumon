import type { GeneratedProblem, StageGroup, WorkedExample } from './mathEngine';

export interface PrimeProblemSlot {
  /** PRIME 問題集内の正確な番号 (例: "1(1)", "19", "62(6)") */
  code: string;
  /** PRIME 収録の原題（A問題ステップの v0 でそのまま出題） */
  original: GeneratedProblem;
  /** 同型類題ジェネレータ（A問題ステップの再挑戦 v1〜、および「類題演習」ステップで使用） */
  makeSimilar: (rng: () => number, variant: number) => GeneratedProblem;
}

export interface PrimeUnitDef {
  unitId: string;
  subject: '数学Ⅰ' | '数学A';
  stage: StageGroup;
  category: string;
  sectionTitle: string;
  rangeLabel: string;
  explanation: string;
  workedExample: WorkedExample;
  remediationIds: string[];
  slots: PrimeProblemSlot[];
}

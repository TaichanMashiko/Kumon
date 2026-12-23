import type { StepRange, TeacherGroup, UserAccount } from '../types/curriculum';

export const MOSHI_2025_K1_JAN_GROUP_ID = 'grp-2025-k1-jan-moshi';

/**
 * 2025年度 ベネッセ総合学力テスト（高1・1月 数学）全6大問に対応した厳選ステップ範囲（24区間・全50ステップ）
 * ・必答：大問1（小問集合）、大問2（数と式・2次不等式）、大問3（2次関数）
 * ・選択：大問4（図形と計量）、大問5（確率）、大問6（図形の性質）
 */
export const MOSHI_2025_K1_JAN_RANGES: StepRange[] = [
  // 【必答】大問1・2・3
  { startStepId: 'H1S-POLY-004', endStepId: 'H1S-POLY-004', label: '大問1(1) 展開の特定項の係数' },
  { startStepId: 'H1-CUBIC-003', endStepId: 'H1-CUBIC-003', label: '大問2[1] 整数部分と小数部分' },
  { startStepId: 'P1-2-2B-A', endStepId: 'P1-2-2B-A', label: '大問2[1] PRIME 整数・小数部分' },
  { startStepId: 'H1S-INEQ-003', endStepId: 'H1S-INEQ-004', label: '大問2[2] 文字係数1次不等式' },
  { startStepId: 'P1-3-2B-A', endStepId: 'P1-3-3-A', label: '大問1(4) 1次不等式・文章題' },
  { startStepId: 'H1S-SET-001', endStepId: 'H1S-SET-002', label: '大問1(3) 集合・補集合' },
  { startStepId: 'H1-LOGIC-001', endStepId: 'H1-LOGIC-002', label: '大問1(3) 必要・十分条件' },
  { startStepId: 'H1-QF-SQ-001', endStepId: 'H1-QF-SQ-002', label: '大問3(1) 平方完成と頂点' },
  { startStepId: 'H1S-QF-MD-001', endStepId: 'H1S-QF-MD-002', label: '大問3(3) 放物線の平行移動' },
  { startStepId: 'H1-QF-MM-002', endStepId: 'H1-QF-MM-003', label: '大問1(2) 2次関数 最大・最小' },
  { startStepId: 'H1S-QF-MM2-002', endStepId: 'H1S-QF-MM2-002', label: '大問1(2) 最大最小から係数決定' },
  { startStepId: 'H1-QF-DISC-001', endStepId: 'H1-QF-DISC-001', label: '大問3(2) 判別式Dと共有点' },
  { startStepId: 'P1-C3-6-A', endStepId: 'H1-QINEQ-002', label: '大問2[2]・3 共有点と2次不等式' },
  { startStepId: 'H1S-QINEQ2-004', endStepId: 'H1S-QINEQ2-005', label: '大問2[2]・3 文字2次不等式・線分長' },
  { startStepId: 'H1-QF-LOC-001', endStepId: 'P1-C3-8-A', label: '大問2[2]・3 解の配置(2解正)・連立' },
  // 【選択】大問4 図形と計量
  { startStepId: 'J3-CIRC-ANG-003', endStepId: 'J3-CIRC-ANG-003', label: '大問4(2)基礎 半円の円周角90°' },
  { startStepId: 'H1-TRIG-V-001', endStepId: 'H1-TRIG-V-003', label: '大問4(1) 三角比の相互関係' },
  { startStepId: 'H1-TRIG-TH-001', endStepId: 'H1-TRIG-TH-006', label: '大問4 正弦・余弦定理・面積' },
  // 【選択】大問5 確率
  { startStepId: 'HA-PROB-003', endStepId: 'PA-1-4-A', label: '大問5 基本・反復試行の確率' },
  { startStepId: 'PA-1-5-A', endStepId: 'PA-1-5-A', label: '大問5 PRIME 独立・反復試行' },
  // 【選択】大問6 図形の性質
  { startStepId: 'HA-GEOM-001', endStepId: 'HA-GEOM-004', label: '大問6(1)(2) 角の二等分線・方べき' },
  { startStepId: 'HAS-TRI-003', endStepId: 'HAS-TRI-003', label: '大問6(3) 三角形の重心' },
  { startStepId: 'HA-CEVA-002', endStepId: 'PA-2-2-A', label: '大問6(3) メネラウスの定理' },
  { startStepId: 'HAS-CIRC-003', endStepId: 'HAS-CIRC-003', label: '大問6(1) 方べきの定理(接線型)' },
];

export function buildMoshi2025K1JanGroup(teacher: UserAccount): TeacherGroup {
  const now = new Date().toISOString();
  const teacherName = (teacher.name || '担当教員').slice(0, 100);
  return {
    id: MOSHI_2025_K1_JAN_GROUP_ID,
    name: '高1 1月進研模試対策',
    teacherUid: teacher.id,
    teacherName,
    subjectLabel: '数ⅠA模試',
    color: 'rose',
    memberStudentIds: [],
    assignment: {
      title: '2025高1・1月進研模試対策（全6大問）',
      ranges: MOSHI_2025_K1_JAN_RANGES,
      updatedBy: teacherName,
      updatedAt: now,
    },
    createdAt: now,
    updatedAt: now,
  };
}

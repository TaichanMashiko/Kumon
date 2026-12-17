import type { StageGroup } from './mathEngine';

export const STAGE_TO_KUMON_RANK: Record<StageGroup, string> = {
  小学校1年: 'A教材相当',
  小学校2年: 'B〜C教材相当',
  小学校3年: 'C教材相当',
  小学校4年: 'D教材相当',
  小学校5年: 'E教材相当',
  小学校6年: 'F教材相当',
  中学校1年: 'G教材相当',
  中学校2年: 'H教材相当',
  中学校3年: 'I教材相当',
  '高校 数学Ⅰ': 'J教材相当',
  '高校 数学A': 'J教材相当',
  '高校 数学Ⅱ': 'K教材相当',
  '高校 数学B': 'M教材相当',
  '高校 数学C': 'K〜M教材相当',
  '高校 数学Ⅲ': 'L〜N教材相当',
  '大学入試（茨城大・筑波大）': 'M〜O教材相当',
};

/**
 * ステップIDのプレフィックスから「解けなかったときに戻るべき基礎ステップID」を定義
 * 高校 → 中学 → 小学まで一貫して診断・戻り学習が可能
 */
export const PREFIX_REMEDIATION_MAP: Record<string, string[]> = {
  // 中学 → 小学
  'J1-SGN': ['E2-ADD3-001', 'E2-SUB2-001'],
  'J1-EXP': ['J1-SGN-ADD-001', 'J1-SGN-SUB-001'],
  'J1-EQ': ['J1-EXP-ADD-001', 'E6-EQ-001'],
  'J2-SIM': ['J1-EQ-5-001', 'J1-EXP-SUB-001'],
  'J2-FUNC': ['J1-EQ-4-001', 'J2-SIM-1-001'],
  'J2-ANG': ['E2-ADD3-001', 'E2-SUB2-001'],
  'J2-TRI': ['J2-ANG-001', 'J1-EQ-4-001'],
  'J3-EXP': ['J1-SGN-MUL-001', 'J2-POLY-ADD-001'],
  'J3-FAC': ['J3-EXP-1-001', 'E2-KUKU-ALL-001'],
  'J3-SQRT': ['E2-KUKU-ALL-001', 'E5-RED-001'],
  'J3-QUAD': ['J3-FAC-1-001', 'J1-EQ-4-001'],
  'J3-SIM': ['E6-RATIO-001', 'J1-EQ-3-001'],
  'J3-PAR-RATIO': ['J3-SIM-001', 'E6-RATIO-001'],
  'J3-CIRC-ANG': ['J2-ANG-001', 'J2-TRI-001'],
  'J3-CIRC-QUAD': ['J3-CIRC-ANG-001', 'J2-ANG-001'],
  'J3-PYTH': ['J3-SQRT-1-001', 'J3-QUAD-1-001'],

  // 高校 数学Ⅰ → 中学・小学
  'H1-EXP': ['J3-FAC-1-001', 'J3-EXP-1-001', 'J1-SGN-MUL-001'],
  'H1-SYM': ['J3-EXP-2-001', 'J1-EXP-ADD-001'],
  'H1-DSQRT': ['J3-SQRT-1-001', 'J3-EXP-2-001'],
  'H1-ABS': ['J1-EQ-4-001', 'J1-SGN-ADD-001'],
  'H1-LOGIC': ['J3-QUAD-1-001', 'J1-SGN-ADD-001'],
  'H1-QF-SQ': ['J3-EXP-2-001', 'E5-FADD-001'],
  'H1-QF-MM': ['H1-QF-SQ-001', 'J2-FUNC-1-001'],
  'H1-QF-DISC': ['J3-QUAD-1-001', 'J1-EQ-4-001'],
  'H1-QINEQ': ['J3-FAC-1-001', 'J3-QUAD-1-001'],
  'H1-TRIG-V': ['J3-PYTH-1-001', 'J3-SQRT-2-001', 'E6-FMUL-001'],
  'H1-TRIG-TH': ['H1-TRIG-V-001', 'J3-PYTH-1-001', 'E6-FMUL-001'],
  'H1-STAT': ['E5-DECDIV-001', 'E4-DEC1-001'],
  'H1-CUBIC': ['H1-EXP-001', 'J3-SQRT-1-001'],
  'H1-QF-LOC': ['H1-QF-DISC-001', 'H1-QF-SQ-001'],
  'H1-CORR': ['H1-STAT-001', 'E5-DECDIV-001'],

  // サクシード 数学Ⅰ → 既存数Ⅰ・中学
  'H1S-POLY': ['J2-POLY-ADD-001', 'J1-SGN-MUL-001'],
  'H1S-EXP2': ['H1-EXP-001', 'J3-EXP-2-001'],
  'H1S-FAC2': ['H1-EXP-003', 'J3-FAC-1-001'],
  'H1S-REAL': ['J3-SQRT-2-001', 'H1-SYM-001'],
  'H1S-INEQ': ['H1-ABS-001', 'J1-EQ-4-001'],
  'H1S-SET': ['H1S-INEQ-001', 'J1-SGN-ADD-001'],
  'H1S-PROP': ['H1-LOGIC-001', 'H1S-SET-001'],
  'H1S-QF-MD': ['H1-QF-SQ-001', 'J2-FUNC-1-001'],
  'H1S-QF-MM2': ['H1-QF-MM-001', 'H1-QF-SQ-001'],
  'H1S-QINEQ2': ['H1-QINEQ-001', 'H1-QF-DISC-001'],
  'H1S-TRIG-EQ': ['H1-TRIG-V-001', 'J3-PYTH-1-001'],
  'H1S-TRIG-GEO': ['H1-TRIG-TH-001', 'H1-TRIG-V-001'],
  'H1S-DATA1': ['H1-STAT-001', 'E5-DECDIV-001'],
  'H1S-DATA2': ['H1-CORR-001', 'H1-STAT-001'],
  'P1-': ['H1-EXP-001', 'H1-QF-SQ-001', 'H1-TRIG-V-001'],

  // 高校 数学A → 中学・小学
  'HA-PC': ['J2-PROB-1-001', 'E3-MUL22-001'],
  'HA-PC-ADV': ['HA-PC-001', 'HA-PC-003'],
  'HA-PROB': ['HA-PC-001', 'E6-FMUL-001', 'E5-FADD-001'],
  'HA-COND': ['HA-PROB-001', 'E6-FDIV-001'],
  'HA-GEOM': ['J3-PAR-RATIO-001', 'J3-CIRC-ANG-001', 'J3-SIM-001'],
  'HA-CEVA': ['J3-PAR-RATIO-001', 'J3-SIM-001', 'HA-GEOM-001'],
  'HA-INT': ['E5-GCD-001', 'E3-DIV2-001'],
  'HA-EUCLID': ['HA-INT-001', 'E5-GCD-001'],

  // サクシード 数学A → 既存数A・数Ⅰ・中学
  'HAS-SETCNT': ['H1S-SET-001', 'E5-GCD-001'],
  'HAS-COUNT': ['J2-PROB-1-001', 'E3-MUL22-001'],
  'HAS-PERM2': ['HA-PC-001', 'HAS-COUNT-001'],
  'HAS-COMB2': ['HA-PC-003', 'HA-PC-ADV-001'],
  'HAS-PROB2': ['HA-PROB-001', 'HA-PC-003'],
  'HAS-BAYES': ['HA-COND-001', 'HA-PROB-001'],
  'HAS-TRI': ['HA-GEOM-001', 'J3-PAR-RATIO-001', 'J3-SIM-001'],
  'HAS-CIRC': ['J3-CIRC-ANG-001', 'J3-CIRC-QUAD-001', 'HA-GEOM-003'],
  'HAS-SPACE': ['J3-PYTH-1-001', 'H1-TRIG-TH-003'],
  'HAS-DIV': ['HA-INT-001', 'E5-GCD-001'],
  'HAS-DIOPH': ['HA-EUCLID-001', 'HAS-DIV-001'],
  'HAS-BASE': ['HA-INT-003', 'J3-PYTH-1-001'],
  'PA-': ['HA-PC-001', 'HA-GEOM-001', 'HA-INT-001'],

  // 高校 数学Ⅱ → 数Ⅰ・中学・小学
  'H2-BINOM': ['HA-PC-003', 'J3-EXP-2-001'],
  'H2-AMGM': ['H1-EXP-001', 'J3-SQRT-1-001'],
  'H2-CMP': ['H1-SYM-001', 'J3-QUAD-1-001'],
  'H2-REM': ['J1-EXP-ADD-001', 'J1-SGN-MUL-001'],
  'H2-GEOM': ['J2-FUNC-1-001', 'J3-SQRT-2-001', 'J3-PYTH-1-001'],
  'H2-CIRCLE': ['H2-GEOM-001', 'J2-FUNC-1-001'],
  'H2-TRIG': ['H1-TRIG-V-001', 'J3-SQRT-1-001', 'E5-FADD-001'],
  'H2-TRIG-LOG': ['H2-TRIG-001', 'H2-EXPLOG-003'],
  'H2-EXPLOG': ['J1-EQ-4-001', 'E6-FDIV-001'],
  'H2-DIFF-AP': ['J3-FAC-1-001', 'J2-FUNC-1-001'],
  'H2-INT-AREA': ['J3-QUAD-1-001', 'E5-FSUB-001', 'E6-FMUL-001'],

  // 高校 数学B・C・Ⅲ → 数ⅠⅡ・中学
  'HB-SEQ': ['J1-EQ-4-001', 'J2-FUNC-1-001'],
  'HB-SIGMA': ['HB-SEQ-001', 'J1-EXP-ADD-001'],
  'HB-DIFF': ['HB-SIGMA-001', 'HB-SEQ-001'],
  'HB-REC': ['HB-SEQ-003', 'J1-EQ-5-001'],
  'HB-STAT': ['HA-PROB-003', 'E6-FMUL-001'],
  'HB-NORM': ['HB-STAT-001', 'H1-STAT-001'],
  'HC-VEC': ['J1-EQ-4-001', 'J3-PYTH-1-001'],
  'HC-POS': ['HC-VEC-001', 'E6-RATIO-001'],
  'HC-CONIC': ['H1-QF-SQ-001', 'J3-SQRT-1-001'],
  'HC-HYP': ['HC-CONIC-001', 'H2-TRIG-001'],
  'HC-CMP': ['H2-CMP-001', 'H2-TRIG-001'],
  'HC-CGEOM': ['HC-CMP-001', 'H2-CIRCLE-001'],
  'H3-LIM': ['HB-SEQ-003', 'E6-FDIV-001'],
  'H3-SQUEEZE': ['H3-LIM-001', 'H2-TRIG-001'],
  'H3-DIFF': ['H2-DIFF-AP-001', 'H2-TRIG-001'],
  'H3-DIFF-ADV': ['H3-DIFF-001', 'H2-DIFF-AP-003'],
  'H3-INT-SUB': ['H3-DIFF-001', 'H2-INT-AREA-001', 'E6-FMUL-001'],
  'H3-INT-PARTS': ['H3-DIFF-001', 'H3-INT-SUB-001'],
  'H3-INT-VOL': ['H2-INT-AREA-001', 'H3-INT-SUB-001'],
  'H3-YVOL': ['H3-INT-VOL-001', 'H3-INT-SUB-001'],
};

export function resolveRemediationIds(
  stepId: string,
  explicitIds?: string[]
): string[] {
  if (explicitIds && explicitIds.length > 0) {
    return explicitIds;
  }
  const matchedKey = Object.keys(PREFIX_REMEDIATION_MAP)
    .sort((a, b) => b.length - a.length)
    .find((prefix) => stepId.startsWith(prefix));
  return matchedKey ? PREFIX_REMEDIATION_MAP[matchedKey] : [];
}

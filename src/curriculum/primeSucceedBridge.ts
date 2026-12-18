import type { GeneratedProblem } from './mathEngine';
import { generateSucceedProblem } from './succeedEngine';

export interface SucceedSourceSpec {
  template: string;
  params: Record<string, number | string | boolean>;
  label: string;
}

/**
 * PRIME 数学Ⅰ+A の各単元と、同レベル・同範囲でそのまま流用できる
 * サクシード数学Ⅰ+A テンプレートの厳密な対応表。
 * 難易度が飛びすぎたり範囲がずれる単元は意図的に割り当てず、AI類題のみで補充する。
 */
export const PRIME_TO_SUCCEED_MAP: Record<string, SucceedSourceSpec[]> = {
  // ===== 数学Ⅰ 1章 数と式 =====
  'P1-1-1': [
    { template: 'suc_h1_poly_ops', params: { mode: 'deg_coef' }, label: 'サクシード 数学Ⅰ 1章 整式の次数・係数' },
  ],
  'P1-1-2A': [
    { template: 'suc_h1_poly_ops', params: { mode: 'add_sub' }, label: 'サクシード 数学Ⅰ 1章 整式の加減・指数法則' },
  ],
  'P1-1-2B': [
    { template: 'suc_h1_expand_adv', params: { mode: 'trinomial' }, label: 'サクシード 数学Ⅰ 1章 式の展開' },
  ],
  'P1-1-2C': [
    { template: 'suc_h1_expand_adv', params: { mode: 'trinomial' }, label: 'サクシード 数学Ⅰ 1章 式の展開' },
    { template: 'suc_h1_expand_adv', params: { mode: 'cubic_formula' }, label: 'サクシード 数学Ⅰ 1章 3次式の展開' },
  ],
  'P1-1-3C': [
    { template: 'suc_h1_factor_adv', params: { mode: 'multi_var' }, label: 'サクシード 数学Ⅰ 1章 因数分解の工夫' },
  ],
  'P1-2-1A': [
    { template: 'suc_h1_real_radicals', params: { mode: 'recurring' }, label: 'サクシード 数学Ⅰ 1章 実数・循環小数' },
  ],
  'P1-2-1B': [
    { template: 'suc_h1_real_radicals', params: { mode: 'abs_sqrt' }, label: 'サクシード 数学Ⅰ 1章 絶対値と根号' },
  ],
  'P1-2-2A': [
    { template: 'suc_h1_real_radicals', params: { mode: 'abs_sqrt' }, label: 'サクシード 数学Ⅰ 1章 根号の計算' },
  ],
  'P1-2-2B': [
    { template: 'suc_h1_real_radicals', params: { mode: 'rationalize' }, label: 'サクシード 数学Ⅰ 1章 有理化・対称式' },
  ],
  'P1-3-1': [
    { template: 'suc_h1_lin_ineq', params: { mode: 'basic_sim' }, label: 'サクシード 数学Ⅰ 1章 1次不等式' },
  ],
  'P1-3-2A': [
    { template: 'suc_h1_lin_ineq', params: { mode: 'basic_sim' }, label: 'サクシード 数学Ⅰ 1章 1次不等式' },
  ],
  'P1-3-2B': [
    { template: 'suc_h1_lin_ineq', params: { mode: 'basic_sim' }, label: 'サクシード 数学Ⅰ 1章 連立1次不等式' },
  ],
  'P1-3-3': [
    { template: 'suc_h1_lin_ineq', params: { mode: 'abs_cases' }, label: 'サクシード 数学Ⅰ 1章 絶対値の方程式・不等式' },
  ],

  // ===== 数学Ⅰ 2章 集合と論証 =====
  'P1-4-1A': [
    { template: 'suc_h1_sets', params: { mode: 'ops' }, label: 'サクシード 数学Ⅰ 2章 集合の演算' },
  ],
  'P1-4-1B': [
    { template: 'suc_h1_sets', params: { mode: 'ops' }, label: 'サクシード 数学Ⅰ 2章 集合の演算' },
  ],
  'P1-4-2A': [
    { template: 'suc_h1_prop_proof', params: { mode: 'neg_conv' }, label: 'サクシード 数学Ⅰ 2章 命題と論証' },
  ],
  'P1-4-2B': [
    { template: 'suc_h1_prop_proof', params: { mode: 'neg_conv' }, label: 'サクシード 数学Ⅰ 2章 命題と条件' },
  ],
  'P1-4-2C': [
    { template: 'suc_h1_prop_proof', params: { mode: 'neg_conv' }, label: 'サクシード 数学Ⅰ 2章 逆・裏・対偶' },
  ],

  // ===== 数学Ⅰ 3章 2次関数 =====
  'P1-C3-2': [
    { template: 'suc_h1_qf_move_det', params: { mode: 'move_sym' }, label: 'サクシード 数学Ⅰ 3章 放物線の移動' },
  ],
  'P1-C3-3': [
    { template: 'suc_h1_qf_maxmin_adv', params: { mode: 'cond_word' }, label: 'サクシード 数学Ⅰ 3章 2次関数の最大・最小' },
  ],
  'P1-C3-4': [
    { template: 'suc_h1_qf_move_det', params: { mode: 'determine' }, label: 'サクシード 数学Ⅰ 3章 2次関数の決定' },
  ],
  'P1-C3-7': [
    { template: 'suc_h1_qineq_adv', params: { mode: 'special_always' }, label: 'サクシード 数学Ⅰ 3章 2次不等式' },
  ],
  'P1-C3-8': [
    { template: 'suc_h1_qineq_adv', params: { mode: 'common_interval' }, label: 'サクシード 数学Ⅰ 3章 連立2次不等式・解の配置' },
  ],

  // ===== 数学Ⅰ 4章 図形と計量 =====
  'P1-C4-3': [
    { template: 'suc_h1_trig_eq', params: { mode: 'eq_ineq' }, label: 'サクシード 数学Ⅰ 4章 三角比の方程式' },
  ],
  'P1-C4-4': [
    { template: 'suc_h1_trig_geo', params: { mode: 'cos_shape' }, label: 'サクシード 数学Ⅰ 4章 正弦・余弦定理' },
  ],
  'P1-C4-5': [
    { template: 'suc_h1_trig_geo', params: { mode: 'cos_shape' }, label: 'サクシード 数学Ⅰ 4章 余弦定理と三角形' },
  ],
  'P1-C4-6': [
    { template: 'suc_h1_trig_geo', params: { mode: 'quad_inrad' }, label: 'サクシード 数学Ⅰ 4章 面積・内接円' },
  ],

  // ===== 数学Ⅰ 5章 データの分析 =====
  'P1-C5-1': [
    { template: 'suc_h1_data_basic', params: { mode: 'quartiles' }, label: 'サクシード 数学Ⅰ 5章 代表値・四分位数' },
  ],
  'P1-C5-2': [
    { template: 'suc_h1_data_basic', params: { mode: 'quartiles' }, label: 'サクシード 数学Ⅰ 5章 四分位数・箱ひげ図' },
  ],
  'P1-C5-3': [
    { template: 'suc_h1_data_adv', params: { mode: 'hyp_test' }, label: 'サクシード 数学Ⅰ 5章 相関・仮説検定' },
  ],

  // ===== 数学A 1章 場合の数と確率 =====
  'PA-1-1': [
    { template: 'suc_ha_set_count', params: { mode: 'two_sets' }, label: 'サクシード 数学A 1章 集合の要素の個数' },
    { template: 'suc_ha_counting', params: { mode: 'rule_dice' }, label: 'サクシード 数学A 1章 数え上げの原則' },
  ],
  'PA-1-2': [
    { template: 'suc_ha_perm_adv', params: { mode: 'digits_line' }, label: 'サクシード 数学A 1章 順列' },
  ],
  'PA-1-3': [
    { template: 'suc_ha_comb_adv', params: { mode: 'geom_group' }, label: 'サクシード 数学A 1章 組合せ' },
  ],
  'PA-1-4': [
    { template: 'suc_ha_prob_adv', params: { mode: 'classic_max' }, label: 'サクシード 数学A 1章 確率の基本' },
  ],
  'PA-1-5': [
    { template: 'suc_ha_prob_adv', params: { mode: 'indep_move' }, label: 'サクシード 数学A 1章 反復試行の確率' },
  ],
  'PA-1-6': [
    { template: 'suc_ha_bayes_exp', params: { mode: 'bayes_trans' }, label: 'サクシード 数学A 1章 条件付き確率' },
    { template: 'suc_ha_bayes_exp', params: { mode: 'exp_adv' }, label: 'サクシード 数学A 1章 期待値' },
  ],

  // ===== 数学A 2章 図形の性質 =====
  'PA-2-1': [
    { template: 'suc_ha_ratio_tri', params: { mode: 'div_ext' }, label: 'サクシード 数学A 2章 線分の比・角の二等分線' },
    { template: 'suc_ha_ratio_tri', params: { mode: 'centers' }, label: 'サクシード 数学A 2章 三角形の五心' },
  ],
  'PA-2-2': [
    { template: 'suc_ha_ratio_tri', params: { mode: 'ineq_ceva' }, label: 'サクシード 数学A 2章 メネラウス・チェバ' },
  ],
  'PA-2-3': [
    { template: 'suc_ha_circle_adv', params: { mode: 'sec_tan' }, label: 'サクシード 数学A 2章 円の性質・接弦定理' },
  ],
  'PA-2-4': [
    { template: 'suc_ha_circle_adv', params: { mode: 'power_two' }, label: 'サクシード 数学A 2章 方べきの定理・2円' },
  ],
  'PA-2-5': [
    { template: 'suc_ha_space_poly', params: { mode: 'euler_rel' }, label: 'サクシード 数学A 2章 空間図形・正多面体' },
  ],

  // ===== 数学A 3章 整数の性質 =====
  'PA-3-1': [
    { template: 'suc_ha_div_mult', params: { mode: 'mult_rule' }, label: 'サクシード 数学A 3章 約数と倍数' },
  ],
  'PA-3-2': [
    { template: 'suc_ha_div_mult', params: { mode: 'gcm_lcm' }, label: 'サクシード 数学A 3章 最大公約数・最小公倍数' },
  ],
  'PA-3-3': [
    { template: 'suc_ha_rem_dioph', params: { mode: 'mod_adv' }, label: 'サクシード 数学A 3章 除法の性質・余り' },
  ],
  'PA-3-4': [
    { template: 'suc_ha_base_gauss', params: { mode: 'base_adv' }, label: 'サクシード 数学A 3章 n進法' },
  ],
};

/**
 * PRIME原題の不足分（needCount問）を「サクシード優先 ＋ 残りをAI類題」に配分する。
 * - サクシード同範囲テンプレートが無い単元: succeedCount = 0, aiCount = needCount
 * - ある単元:
 *   - needCount <= 2 のときはサクシードで全問補充（AI待ち時間ゼロ）
 *   - needCount >= 3 のときは最大5問かつ全体の約6割をサクシードから補充し、残りをAI類題にする
 *     （これにより「PRIME原題 ＋ サクシード ＋ AI類題」の3層構成になる）
 */
export function computeSupplementSplit(
  unitId: string,
  needCount: number
): { succeedCount: number; aiCount: number } {
  const sources = PRIME_TO_SUCCEED_MAP[unitId];
  if (!sources || sources.length === 0 || needCount <= 0) {
    return { succeedCount: 0, aiCount: Math.max(0, needCount) };
  }
  if (needCount <= 2) {
    return { succeedCount: needCount, aiCount: 0 };
  }
  const succeedCount = Math.min(5, Math.max(1, Math.ceil(needCount * 0.6)), needCount - 1);
  return {
    succeedCount,
    aiCount: needCount - succeedCount,
  };
}

/**
 * 指定されたPRIME単元に対応するサクシード類題を重複なく count 問生成する。
 */
export function generateSucceedSupplementsForPrime(
  unitId: string,
  count: number,
  rng: () => number,
  usedPrompts: Set<string>,
  excludePrompts: Set<string>,
  variantNumber: number
): GeneratedProblem[] {
  const sources = PRIME_TO_SUCCEED_MAP[unitId];
  if (!sources || sources.length === 0 || count <= 0) return [];

  const results: GeneratedProblem[] = [];

  for (let i = 0; i < count; i += 1) {
    const src = sources[(i + variantNumber) % sources.length];
    let best: GeneratedProblem | null = null;
    let bestScore = Infinity;

    for (let retry = 0; retry < 32; retry += 1) {
      const raw = generateSucceedProblem(rng, src.template, src.params);
      if (!raw) break;
      const taggedPrompt = `**【${src.label}】** ${raw.prompt}`;
      const dupInSheet = usedPrompts.has(taggedPrompt) ? 1 : 0;
      const inExclude = excludePrompts.has(taggedPrompt) ? 1 : 0;
      const score = dupInSheet * 1000 + inExclude * 100;
      if (score < bestScore) {
        bestScore = score;
        best = { prompt: taggedPrompt, answer: raw.answer };
        if (score === 0) break;
      }
    }

    if (best) {
      usedPrompts.add(best.prompt);
      results.push(best);
    }
  }

  return results;
}

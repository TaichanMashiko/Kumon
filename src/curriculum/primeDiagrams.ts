/**
 * 改訂版 PRIME 数学Ⅰ+A 用のクリーンなSVG図形ジェネレータ群
 * MarkdownMath.tsx の splitMarkdownAndSvg() が <svg>...</svg> を安全に分離描画する。
 * 問題本編・類題の双方でパラメータ差し替え可能。
 */

const BASE = 'xmlns="http://www.w3.org/2000/svg"';
const S_LINE = 'stroke="#1e293b" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round"';
const S_DASH = 'stroke="#64748b" stroke-width="1.3" stroke-dasharray="4,3" fill="none"';
const S_ACCENT = 'stroke="#0f766e" stroke-width="2" fill="none"';
const T_LBL = 'font-family="sans-serif" font-size="13" fill="#0f172a" font-weight="600"';
const T_VAL = 'font-family="sans-serif" font-size="12" fill="#0f766e" font-weight="600"';
const T_SM = 'font-family="sans-serif" font-size="11" fill="#334155"';

function wrapSvg(w: number, h: number, body: string): string {
  return `<svg ${BASE} viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">${body}</svg>`;
}

/** 直角三角形 ABC (∠C = 90°, 底辺 AC, 高さ BC, 斜辺 AB) */
export function svgRightTriangle(opts: {
  baseLabel?: string;
  heightLabel?: string;
  hypLabel?: string;
  angleALabel?: string;
  angleBLabel?: string;
  flipX?: boolean;
  vertexLabels?: [string, string, string]; // [A, B, C]
}): string {
  const [vA, vB, vC] = opts.vertexLabels ?? ['A', 'B', 'C'];
  const ax = opts.flipX ? 205 : 35;
  const cx = opts.flipX ? 45 : 195;
  const cy = 115;
  const bx = cx;
  const by = 28;
  const sqX = opts.flipX ? cx : cx - 12;
  const sqY = cy - 12;
  const midBaseX = (ax + cx) / 2;
  const midHypX = (ax + bx) / 2 + (opts.flipX ? 12 : -14);
  const midHypY = (cy + by) / 2 - 4;
  const hLblX = opts.flipX ? cx - 22 : cx + 10;

  let body = `<polygon points="${ax},${cy} ${cx},${cy} ${bx},${by}" fill="#f8fafc" ${S_LINE}/>`;
  body += `<rect x="${sqX}" y="${sqY}" width="12" height="12" ${S_LINE}/>`;
  body += `<text x="${opts.flipX ? ax + 6 : ax - 16}" y="${cy + 5}" ${T_LBL}>${vA}</text>`;
  body += `<text x="${bx - 5}" y="${by - 7}" ${T_LBL}>${vB}</text>`;
  body += `<text x="${opts.flipX ? cx - 16 : cx + 6}" y="${cy + 5}" ${T_LBL}>${vC}</text>`;

  if (opts.baseLabel) {
    body += `<text x="${midBaseX}" y="${cy + 19}" text-anchor="middle" ${T_VAL}>${opts.baseLabel}</text>`;
  }
  if (opts.heightLabel) {
    body += `<text x="${hLblX}" y="${(by + cy) / 2 + 4}" text-anchor="${opts.flipX ? 'end' : 'start'}" ${T_VAL}>${opts.heightLabel}</text>`;
  }
  if (opts.hypLabel) {
    body += `<text x="${midHypX}" y="${midHypY}" text-anchor="middle" ${T_VAL}>${opts.hypLabel}</text>`;
  }
  if (opts.angleALabel) {
    const lx = opts.flipX ? ax - 36 : ax + 24;
    body += `<text x="${lx}" y="${cy - 8}" ${T_SM}>${opts.angleALabel}</text>`;
  }
  if (opts.angleBLabel) {
    const lx = opts.flipX ? bx + 6 : bx - 34;
    body += `<text x="${lx}" y="${by + 28}" ${T_SM}>${opts.angleBLabel}</text>`;
  }
  return wrapSvg(245, 142, body);
}

/** 長方形 ABCD + 対角線 BD (No.293 類) */
export function svgRectDiag(diagLen: string, angleDeg: number): string {
  const body = `
    <rect x="65" y="22" width="110" height="82" fill="#f8fafc" ${S_LINE}/>
    <line x1="65" y1="104" x2="175" y2="22" ${S_ACCENT}/>
    <rect x="163" y="92" width="12" height="12" ${S_LINE}/>
    <text x="50" y="24" ${T_LBL}>A</text>
    <text x="50" y="110" ${T_LBL}>B</text>
    <text x="180" y="110" ${T_LBL}>C</text>
    <text x="180" y="24" ${T_LBL}>D</text>
    <text x="114" y="56" text-anchor="middle" ${T_VAL}>${diagLen}</text>
    <text x="90" y="98" ${T_SM}>${angleDeg}°</text>
  `;
  return wrapSvg(235, 125, body);
}

/** 半円上の点 P(px, py) と半径 r (No.313 類) */
export function svgSemicirclePoint(r: number, px: number): string {
  const cx = 120;
  const cy = 112;
  const R = 76;
  const py = Math.sqrt(r * r - px * px);
  const sx = cx + (px / r) * R;
  const sy = cy - (py / r) * R;
  const body = `
    <line x1="20" y1="${cy}" x2="225" y2="${cy}" ${S_LINE}/>
    <line x1="${cx}" y1="18" x2="${cx}" y2="${cy + 14}" ${S_LINE}/>
    <path d="M ${cx - R} ${cy} A ${R} ${R} 0 0 1 ${cx + R} ${cy}" fill="#f8fafc" ${S_LINE}/>
    <line x1="${cx}" y1="${cy}" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" ${S_ACCENT}/>
    <line x1="${sx.toFixed(1)}" y1="${sy.toFixed(1)}" x2="${sx.toFixed(1)}" y2="${cy}" ${S_DASH}/>
    <circle cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="3.5" fill="#0f766e"/>
    <text x="${cx + R + 5}" y="${cy + 15}" ${T_SM}>${r}</text>
    <text x="${cx - R - 18}" y="${cy + 15}" ${T_SM}>-${r}</text>
    <text x="${cx + 5}" y="30" ${T_SM}>${r}</text>
    <text x="${cx + 4}" y="${cy + 15}" ${T_SM}>O</text>
    <text x="${(sx - 10).toFixed(1)}" y="${cy + 15}" ${T_VAL}>${px}</text>
    <text x="${(sx - 16).toFixed(1)}" y="${(sy - 6).toFixed(1)}" ${T_LBL}>P</text>
    <text x="${cx + 12}" y="${cy - 12}" ${T_VAL}>θ</text>
    <text x="220" y="${cy - 5}" ${T_SM}>x</text>
    <text x="${cx + 8}" y="20" ${T_SM}>y</text>
  `;
  return wrapSvg(245, 136, body);
}

/** 放物線に内接する長方形 ABCD (No.262 類) */
export function svgParabolaRect(topY: number, xRoot: number): string {
  const body = `
    <line x1="24" y1="115" x2="216" y2="115" ${S_LINE}/>
    <line x1="120" y1="14" x2="120" y2="128" ${S_LINE}/>
    <path d="M 48 124 Q 120 -36 192 124" ${S_LINE}/>
    <rect x="82" y="54" width="76" height="61" fill="rgba(15,118,110,0.12)" ${S_ACCENT}/>
    <text x="159" y="129" ${T_LBL}>A</text>
    <text x="163" y="53" ${T_LBL}>B</text>
    <text x="67" y="53" ${T_LBL}>C</text>
    <text x="67" y="129" ${T_LBL}>D</text>
    <text x="108" y="129" ${T_SM}>O</text>
    <text x="125" y="28" ${T_VAL}>${topY}</text>
    <text x="186" y="129" ${T_SM}>${xRoot}</text>
    <text x="36" y="129" ${T_SM}>-${xRoot}</text>
    <text x="210" y="110" ${T_SM}>x</text>
    <text x="126" y="18" ${T_SM}>y</text>
  `;
  return wrapSvg(240, 140, body);
}

/** 2つの箱ひげ図の比較 (No.388 類) */
export function svgBoxPlotCompare(opts: {
  label1: string;
  b1: [number, number, number, number, number];
  label2: string;
  b2: [number, number, number, number, number];
  axisMin: number;
  axisMax: number;
  unit: string;
}): string {
  const left = 52;
  const right = 285;
  const mapX = (v: number) => left + ((v - opts.axisMin) / (opts.axisMax - opts.axisMin)) * (right - left);

  const drawBox = (y: number, b: [number, number, number, number, number], label: string) => {
    const [mn, q1, med, q3, mx] = b.map(mapX);
    return `
      <text x="8" y="${y + 5}" ${T_LBL}>${label}</text>
      <line x1="${mn.toFixed(1)}" y1="${y}" x2="${q1.toFixed(1)}" y2="${y}" ${S_LINE}/>
      <line x1="${q3.toFixed(1)}" y1="${y}" x2="${mx.toFixed(1)}" y2="${y}" ${S_LINE}/>
      <line x1="${mn.toFixed(1)}" y1="${y - 7}" x2="${mn.toFixed(1)}" y2="${y + 7}" ${S_LINE}/>
      <line x1="${mx.toFixed(1)}" y1="${y - 7}" x2="${mx.toFixed(1)}" y2="${y + 7}" ${S_LINE}/>
      <rect x="${q1.toFixed(1)}" y="${y - 10}" width="${(q3 - q1).toFixed(1)}" height="20" fill="#ccfbf1" ${S_ACCENT}/>
      <line x1="${med.toFixed(1)}" y1="${y - 10}" x2="${med.toFixed(1)}" y2="${y + 10}" stroke="#0f172a" stroke-width="2.2"/>
    `;
  };

  let ticks = '';
  const step = opts.axisMax - opts.axisMin <= 20 ? 1 : 2;
  for (let v = opts.axisMin; v <= opts.axisMax; v += step) {
    const x = mapX(v);
    ticks += `<line x1="${x.toFixed(1)}" y1="100" x2="${x.toFixed(1)}" y2="106" stroke="#475569" stroke-width="1"/>`;
    if ((v - opts.axisMin) % (step * 2) === 0 || v === opts.axisMax) {
      ticks += `<text x="${x.toFixed(1)}" y="119" text-anchor="middle" font-family="sans-serif" font-size="10" fill="#334155">${v}</text>`;
    }
  }

  const body = `
    ${drawBox(30, opts.b1, opts.label1)}
    ${drawBox(70, opts.b2, opts.label2)}
    <line x1="${left - 6}" y1="103" x2="${right + 12}" y2="103" ${S_LINE}/>
    ${ticks}
    <text x="${right + 16}" y="119" font-family="sans-serif" font-size="10" fill="#334155">(${opts.unit})</text>
  `;
  return wrapSvg(325, 130, body);
}

/** 格子状の最短経路図 (数A No.48 類) */
export function svgGridPath(opts: {
  cols: number;
  rows: number;
  pointC?: [number, number];
  pointD?: [number, number];
}): string {
  const cell = 24;
  const padX = 28;
  const padY = 20;
  const w = padX * 2 + opts.cols * cell;
  const h = padY * 2 + opts.rows * cell;
  const gx = (c: number) => padX + c * cell;
  const gy = (r: number) => padY + (opts.rows - r) * cell;

  let body = '';
  for (let c = 0; c <= opts.cols; c += 1) {
    body += `<line x1="${gx(c)}" y1="${gy(0)}" x2="${gx(c)}" y2="${gy(opts.rows)}" stroke="#334155" stroke-width="1.3"/>`;
  }
  for (let r = 0; r <= opts.rows; r += 1) {
    body += `<line x1="${gx(0)}" y1="${gy(r)}" x2="${gx(opts.cols)}" y2="${gy(r)}" stroke="#334155" stroke-width="1.3"/>`;
  }
  body += `<circle cx="${gx(0)}" cy="${gy(0)}" r="3.5" fill="#0f766e"/>`;
  body += `<text x="${gx(0) - 14}" y="${gy(0) + 12}" ${T_LBL}>A</text>`;
  body += `<circle cx="${gx(opts.cols)}" cy="${gy(opts.rows)}" r="3.5" fill="#0f766e"/>`;
  body += `<text x="${gx(opts.cols) + 6}" y="${gy(opts.rows) + 4}" ${T_LBL}>B</text>`;
  if (opts.pointC) {
    const [cx, cy] = opts.pointC;
    body += `<circle cx="${gx(cx)}" cy="${gy(cy)}" r="3.8" fill="#dc2626"/>`;
    body += `<text x="${gx(cx) - 13}" y="${gy(cy) - 5}" ${T_LBL}>C</text>`;
  }
  if (opts.pointD) {
    const [dx, dy] = opts.pointD;
    body += `<circle cx="${gx(dx)}" cy="${gy(dy)}" r="3.8" fill="#dc2626"/>`;
    body += `<text x="${gx(dx) - 13}" y="${gy(dy) - 5}" ${T_LBL}>D</text>`;
  }
  if (opts.pointC && opts.pointD) {
    body += `<line x1="${gx(opts.pointC[0])}" y1="${gy(opts.pointC[1])}" x2="${gx(opts.pointD[0])}" y2="${gy(opts.pointD[1])}" stroke="#dc2626" stroke-width="3"/>`;
  }
  return wrapSvg(w, h, body);
}

/** 台形 ABCD + 対角線交点 O を通る平行線 PQ (数A No.147 類) */
export function svgTrapezoidPQ(topLen: number, botLen: number): string {
  const body = `
    <polygon points="75,24 145,24 195,112 35,112" fill="#f8fafc" ${S_LINE}/>
    <line x1="75" y1="24" x2="195" y2="112" ${S_LINE}/>
    <line x1="145" y1="24" x2="35" y2="112" ${S_LINE}/>
    <line x1="61" y1="54" x2="162" y2="54" ${S_ACCENT}/>
    <text x="64" y="21" ${T_LBL}>A</text>
    <text x="150" y="21" ${T_LBL}>D</text>
    <text x="20" y="118" ${T_LBL}>B</text>
    <text x="200" y="118" ${T_LBL}>C</text>
    <text x="45" y="58" ${T_LBL}>P</text>
    <text x="167" y="58" ${T_LBL}>Q</text>
    <text x="115" y="70" ${T_SM}>O</text>
    <text x="110" y="18" text-anchor="middle" ${T_VAL}>${topLen}</text>
    <text x="115" y="128" text-anchor="middle" ${T_VAL}>${botLen}</text>
  `;
  return wrapSvg(230, 136, body);
}

/** 重心 G を通る平行線 PQ と中線 AD (数A No.149 類) */
export function svgCentroidPQ(adLen: number, dcLen: number): string {
  const body = `
    <polygon points="115,20 42,118 192,118" fill="#f8fafc" ${S_LINE}/>
    <line x1="115" y1="20" x2="117" y2="118" ${S_LINE}/>
    <line x1="66" y1="85" x2="167" y2="85" ${S_ACCENT}/>
    <circle cx="116" cy="85" r="3" fill="#0f766e"/>
    <text x="111" y="14" ${T_LBL}>A</text>
    <text x="28" y="124" ${T_LBL}>B</text>
    <text x="197" y="124" ${T_LBL}>C</text>
    <text x="113" y="133" ${T_LBL}>D</text>
    <text x="51" y="88" ${T_LBL}>P</text>
    <text x="172" y="88" ${T_LBL}>Q</text>
    <text x="122" y="81" ${T_LBL}>G</text>
    <text x="103" y="56" text-anchor="end" ${T_VAL}>AD=${adLen}</text>
    <text x="155" y="132" text-anchor="middle" ${T_VAL}>${dcLen}</text>
  `;
  return wrapSvg(230, 140, body);
}

/** 外心 O の角度問題 (数A No.150 類) */
export function svgCircumcenterAngle(bocDeg: number, oacDeg: number): string {
  const body = `
    <polygon points="82,22 42,114 196,114" fill="#f8fafc" ${S_LINE}/>
    <line x1="82" y1="22" x2="118" y2="86" ${S_ACCENT}/>
    <line x1="42" y1="114" x2="118" y2="86" ${S_ACCENT}/>
    <line x1="196" y1="114" x2="118" y2="86" ${S_ACCENT}/>
    <circle cx="118" cy="86" r="3" fill="#0f766e"/>
    <text x="76" y="16" ${T_LBL}>A</text>
    <text x="28" y="120" ${T_LBL}>B</text>
    <text x="200" y="120" ${T_LBL}>C</text>
    <text x="122" y="83" ${T_LBL}>O</text>
    <text x="100" y="106" ${T_VAL}>${bocDeg}°</text>
    <text x="135" y="65" ${T_VAL}>${oacDeg}°</text>
    <text x="80" y="45" ${T_VAL}>α</text>
    <text x="58" y="103" ${T_VAL}>β</text>
  `;
  return wrapSvg(225, 132, body);
}

/** 内心 I の角度問題 (数A No.161 類) */
export function svgIncenterAngle(bicDeg: number): string {
  const body = `
    <polygon points="110,18 36,114 184,114" fill="#f8fafc" ${S_LINE}/>
    <line x1="36" y1="114" x2="110" y2="76" ${S_ACCENT}/>
    <line x1="184" y1="114" x2="110" y2="76" ${S_ACCENT}/>
    <circle cx="110" cy="76" r="3" fill="#0f766e"/>
    <text x="105" y="13" ${T_LBL}>A</text>
    <text x="22" y="120" ${T_LBL}>B</text>
    <text x="188" y="120" ${T_LBL}>C</text>
    <text x="106" y="68" ${T_LBL}>I</text>
    <text x="110" y="101" text-anchor="middle" ${T_VAL}>${bicDeg}°</text>
  `;
  return wrapSvg(220, 130, body);
}

/** メネラウスの定理 (数A No.166 類) */
export function svgMenelaus(opts: {
  ar: string;
  rb: string;
  bc: string;
  cp: string;
  cq: string;
  qa: string;
  variant?: 'ext' | 'inner';
}): string {
  if (opts.variant === 'inner') {
    const body = `
      <polygon points="95,20 42,118 198,118" fill="#f8fafc" ${S_LINE}/>
      <line x1="42" y1="118" x2="136" y2="59" ${S_ACCENT}/>
      <line x1="198" y1="118" x2="67" y2="72" ${S_ACCENT}/>
      <text x="91" y="14" ${T_LBL}>A</text>
      <text x="28" y="124" ${T_LBL}>B</text>
      <text x="203" y="124" ${T_LBL}>C</text>
      <text x="142" y="56" ${T_LBL}>D</text>
      <text x="51" y="72" ${T_LBL}>E</text>
      <text x="86" y="96" ${T_LBL}>F</text>
      <text x="64" y="45" ${T_VAL}>${opts.ar}</text>
      <text x="41" y="96" ${T_VAL}>${opts.rb}</text>
      <text x="122" y="38" ${T_VAL}>${opts.qa}</text>
      <text x="172" y="86" ${T_VAL}>${opts.cq}</text>
      <text x="83" y="75" ${T_VAL}>${opts.bc}</text>
      <text x="136" y="102" ${T_VAL}>${opts.cp}</text>
    `;
    return wrapSvg(230, 135, body);
  }
  const body = `
    <polygon points="62,20 42,114 128,114" fill="#f8fafc" ${S_LINE}/>
    <line x1="128" y1="114" x2="212" y2="114" ${S_LINE}/>
    <line x1="50" y1="74" x2="212" y2="114" ${S_ACCENT}/>
    <text x="57" y="14" ${T_LBL}>A</text>
    <text x="28" y="122" ${T_LBL}>B</text>
    <text x="124" y="129" ${T_LBL}>C</text>
    <text x="215" y="120" ${T_LBL}>P</text>
    <text x="34" y="76" ${T_LBL}>R</text>
    <text x="116" y="83" ${T_LBL}>Q</text>
    <text x="42" y="50" ${T_VAL}>${opts.ar}</text>
    <text x="36" y="98" ${T_VAL}>${opts.rb}</text>
    <text x="84" y="129" text-anchor="middle" ${T_VAL}>${opts.bc}</text>
    <text x="170" y="129" text-anchor="middle" ${T_VAL}>${opts.cp}</text>
    <text x="98" y="56" ${T_VAL}>${opts.qa}</text>
    <text x="112" y="106" ${T_VAL}>${opts.cq}</text>
  `;
  return wrapSvg(240, 138, body);
}

/** チェバの定理 (数A No.167 類) */
export function svgCeva(opts: {
  ar: string;
  rb: string;
  bp: string;
  pc: string;
  cq: string;
  qa: string;
}): string {
  const body = `
    <polygon points="112,20 36,118 194,118" fill="#f8fafc" ${S_LINE}/>
    <line x1="112" y1="20" x2="128" y2="118" ${S_ACCENT}/>
    <line x1="36" y1="118" x2="158" y2="74" ${S_ACCENT}/>
    <line x1="194" y1="118" x2="82" y2="58" ${S_ACCENT}/>
    <text x="108" y="14" ${T_LBL}>A</text>
    <text x="22" y="124" ${T_LBL}>B</text>
    <text x="198" y="124" ${T_LBL}>C</text>
    <text x="124" y="133" ${T_LBL}>P</text>
    <text x="164" y="74" ${T_LBL}>Q</text>
    <text x="66" y="58" ${T_LBL}>R</text>
    <text x="86" y="38" ${T_VAL}>${opts.ar}</text>
    <text x="48" y="90" ${T_VAL}>${opts.rb}</text>
    <text x="82" y="132" text-anchor="middle" ${T_VAL}>${opts.bp}</text>
    <text x="162" y="132" text-anchor="middle" ${T_VAL}>${opts.pc}</text>
    <text x="142" y="45" ${T_VAL}>${opts.qa}</text>
    <text x="182" y="98" ${T_VAL}>${opts.cq}</text>
  `;
  return wrapSvg(230, 140, body);
}

/** 円周角・内接四角形・接弦定理などの汎用円SVG (数A No.178, 180, 183 類) */
export function svgCircleAngle(
  kind: 'inscribed_center' | 'semicircle' | 'cyclic_quad' | 'cyclic_ext' | 'tangent_chord',
  labels: Record<string, string>
): string {
  const cx = 105;
  const cy = 72;
  const r = 54;
  if (kind === 'inscribed_center') {
    const body = `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc" ${S_LINE}/>
      <circle cx="${cx}" cy="${cy}" r="2.8" fill="#0f172a"/>
      <line x1="105" y1="18" x2="62" y2="104" ${S_LINE}/>
      <line x1="105" y1="18" x2="148" y2="104" ${S_LINE}/>
      <line x1="${cx}" y1="${cy}" x2="62" y2="104" ${S_ACCENT}/>
      <line x1="${cx}" y1="${cy}" x2="148" y2="104" ${S_ACCENT}/>
      <text x="109" y="68" ${T_SM}>O</text>
      <text x="90" y="46" ${T_VAL}>${labels.top ?? '38°'}</text>
      <text x="105" y="94" text-anchor="middle" ${T_VAL}>${labels.center ?? 'θ'}</text>
    `;
    return wrapSvg(210, 142, body);
  }
  if (kind === 'semicircle') {
    const body = `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc" ${S_LINE}/>
      <circle cx="${cx}" cy="${cy}" r="2.8" fill="#0f172a"/>
      <line x1="${cx - r}" y1="${cy}" x2="${cx + r}" y2="${cy}" ${S_LINE}/>
      <line x1="${cx - r}" y1="${cy}" x2="92" y2="20" ${S_ACCENT}/>
      <line x1="${cx + r}" y1="${cy}" x2="92" y2="20" ${S_LINE}/>
      <line x1="${cx - r}" y1="${cy}" x2="136" y2="116" ${S_LINE}/>
      <line x1="${cx + r}" y1="${cy}" x2="136" y2="116" ${S_LINE}/>
      <line x1="92" y1="20" x2="136" y2="116" ${S_LINE}/>
      <text x="86" y="14" ${T_LBL}>A</text>
      <text x="36" y="76" ${T_LBL}>B</text>
      <text x="164" y="76" ${T_LBL}>C</text>
      <text x="141" y="125" ${T_LBL}>D</text>
      <text x="100" y="86" ${T_SM}>O</text>
      <text x="64" y="66" ${T_VAL}>${labels.left ?? 'θ'}</text>
      <text x="115" y="96" ${T_VAL}>${labels.right ?? '35°'}</text>
    `;
    return wrapSvg(210, 142, body);
  }
  if (kind === 'cyclic_quad') {
    const body = `
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="#f8fafc" ${S_LINE}/>
      <polygon points="82,23 155,54 140,114 62,102" fill="rgba(15,118,110,0.06)" ${S_LINE}/>
      <line x1="140" y1="114" x2="178" y2="120" ${S_ACCENT}/>
      <text x="76" y="45" ${T_VAL}>${labels.topLeft ?? 'θ'}</text>
      <text x="152" y="110" ${T_VAL}>${labels.ext ?? '85°'}</text>
    `;
    return wrapSvg(215, 142, body);
  }
  if (kind === 'cyclic_ext') {
    const body = `
      <circle cx="95" cy="72" r="50" fill="#f8fafc" ${S_LINE}/>
      <polygon points="84,23 142,56 132,106 52,98" fill="rgba(15,118,110,0.06)" ${S_LINE}/>
      <line x1="84" y1="23" x2="205" y2="98" ${S_LINE}/>
      <line x1="52" y1="98" x2="205" y2="98" ${S_LINE}/>
      <text x="78" y="17" ${T_LBL}>A</text>
      <text x="38" y="105" ${T_LBL}>B</text>
      <text x="128" y="122" ${T_LBL}>C</text>
      <text x="145" y="52" ${T_LBL}>D</text>
      <text x="208" y="104" ${T_LBL}>E</text>
      <text x="82" y="46" ${T_VAL}>${labels.a ?? '86°'}</text>
      <text x="140" y="79" ${T_VAL}>${labels.theta ?? 'θ'}</text>
      <text x="168" y="92" ${T_VAL}>${labels.e ?? '32°'}</text>
    `;
    return wrapSvg(230, 138, body);
  }
  // tangent_chord
  const body = `
    <circle cx="${cx}" cy="64" r="48" fill="#f8fafc" ${S_LINE}/>
    <line x1="35" y1="112" x2="185" y2="112" ${S_ACCENT}/>
    <polygon points="105,112 146,39 60,48" fill="rgba(15,118,110,0.06)" ${S_LINE}/>
    <circle cx="${cx}" cy="64" r="2.5" fill="#0f172a"/>
    <text x="100" y="127" ${T_LBL}>A</text>
    <text x="176" y="127" ${T_LBL}>T</text>
    <text x="151" y="37" ${T_LBL}>B</text>
    <text x="45" y="48" ${T_LBL}>C</text>
    <text x="92" y="68" ${T_SM}>O</text>
    <text x="124" y="106" ${T_VAL}>${labels.tan ?? '71°'}</text>
    <text x="122" y="54" ${T_VAL}>${labels.b ?? '49°'}</text>
    <text x="92" y="96" ${T_VAL}>${labels.a ?? 'θ'}</text>
  `;
  return wrapSvg(215, 138, body);
}

/** 方べきの定理 SVG (内交・外交・接線) */
export function svgPowerOfPoint(
  kind: 'inner' | 'outer' | 'tangent',
  labels: { a: string; b: string; c: string; d: string }
): string {
  if (kind === 'inner') {
    const body = `
      <circle cx="105" cy="70" r="54" fill="#f8fafc" ${S_LINE}/>
      <line x1="60" y1="92" x2="154" y2="92" ${S_ACCENT}/>
      <line x1="90" y1="122" x2="118" y2="18" ${S_ACCENT}/>
      <text x="74" y="86" ${T_VAL}>${labels.a}</text>
      <text x="126" y="86" ${T_VAL}>${labels.b}</text>
      <text x="109" y="58" ${T_VAL}>${labels.c}</text>
      <text x="82" y="112" ${T_VAL}>${labels.d}</text>
    `;
    return wrapSvg(210, 136, body);
  }
  if (kind === 'outer') {
    const body = `
      <circle cx="148" cy="70" r="50" fill="#f8fafc" ${S_LINE}/>
      <line x1="26" y1="88" x2="178" y2="30" ${S_ACCENT}/>
      <line x1="26" y1="88" x2="196" y2="82" ${S_ACCENT}/>
      <text x="64" y="64" ${T_VAL}>${labels.a}</text>
      <text x="134" y="42" ${T_VAL}>${labels.b}</text>
      <text x="64" y="102" ${T_VAL}>${labels.c}</text>
      <text x="144" y="98" ${T_VAL}>${labels.d}</text>
    `;
    return wrapSvg(220, 134, body);
  }
  // tangent
  const body = `
    <circle cx="130" cy="64" r="46" fill="#f8fafc" ${S_LINE}/>
    <line x1="30" y1="96" x2="172" y2="80" ${S_ACCENT}/>
    <line x1="30" y1="96" x2="165" y2="120" ${S_ACCENT}/>
    <circle cx="122" cy="110" r="3" fill="#0f766e"/>
    <text x="118" y="128" ${T_LBL}>T</text>
    <text x="58" y="86" ${T_VAL}>${labels.a}</text>
    <text x="125" y="79" ${T_VAL}>${labels.b}</text>
    <text x="72" y="118" ${T_VAL}>${labels.c}</text>
  `;
  return wrapSvg(215, 138, body);
}

/** 2円の共通接線 (外接線 / 内接線, 数A No.200 類) */
export function svgTwoCirclesTangent(r1: number, r2: number, d: number, inner = false): string {
  const body = inner
    ? `
      <circle cx="62" cy="68" r="24" fill="#f8fafc" ${S_LINE}/>
      <circle cx="164" cy="68" r="42" fill="#f8fafc" ${S_LINE}/>
      <line x1="62" y1="68" x2="164" y2="68" ${S_DASH}/>
      <line x1="56" y1="36" x2="146" y2="122" ${S_ACCENT}/>
      <circle cx="62" cy="68" r="2.5" fill="#0f172a"/>
      <circle cx="164" cy="68" r="2.5" fill="#0f172a"/>
      <text x="48" y="73" ${T_LBL}>O</text>
      <text x="170" y="73" ${T_LBL}>O'</text>
      <text x="78" y="42" ${T_LBL}>A</text>
      <text x="122" y="118" ${T_LBL}>B</text>
      <text x="108" y="62" text-anchor="middle" ${T_VAL}>${d}</text>
      <text x="64" y="55" ${T_SM}>${r1}</text>
      <text x="148" y="96" ${T_SM}>${r2}</text>
    `
    : `
      <circle cx="70" cy="64" r="44" fill="#f8fafc" ${S_LINE}/>
      <circle cx="168" cy="76" r="32" fill="#f8fafc" ${S_LINE}/>
      <line x1="70" y1="64" x2="168" y2="76" ${S_DASH}/>
      <line x1="25" y1="108" x2="215" y2="108" ${S_ACCENT}/>
      <line x1="70" y1="64" x2="70" y2="108" ${S_DASH}/>
      <line x1="168" y1="76" x2="168" y2="108" ${S_DASH}/>
      <text x="56" y="64" ${T_LBL}>O</text>
      <text x="174" y="78" ${T_LBL}>O'</text>
      <text x="66" y="124" ${T_LBL}>A</text>
      <text x="164" y="124" ${T_LBL}>B</text>
      <text x="120" y="62" text-anchor="middle" ${T_VAL}>${d}</text>
      <text x="58" y="90" ${T_SM}>${r1}</text>
      <text x="155" y="98" ${T_SM}>${r2}</text>
    `;
  return wrapSvg(235, 134, body);
}

/** 直方体 ABCD-EFGH (数Ⅰ No.358 / 数A No.214, 215 類) */
export function svgCuboid(opts: { ef: string; ae: string; fg: string; highlightAFC?: boolean }): string {
  const body = `
    <polygon points="48,54 148,54 184,26 84,26" fill="#f8fafc" ${S_LINE}/>
    <polygon points="48,54 148,54 148,116 48,116" fill="rgba(248,250,252,0.7)" ${S_LINE}/>
    <polygon points="148,54 184,26 184,88 148,116" fill="rgba(226,232,240,0.45)" ${S_LINE}/>
    <line x1="84" y1="26" x2="84" y2="88" ${S_DASH}/>
    <line x1="84" y1="88" x2="48" y2="116" ${S_DASH}/>
    <line x1="84" y1="88" x2="184" y2="88" ${S_DASH}/>
    ${
      opts.highlightAFC
        ? `<polygon points="48,54 148,116 184,26" fill="rgba(15,118,110,0.14)" ${S_ACCENT}/>`
        : ''
    }
    <text x="34" y="55" ${T_LBL}>A</text>
    <text x="151" y="58" ${T_LBL}>B</text>
    <text x="188" y="26" ${T_LBL}>C</text>
    <text x="72" y="22" ${T_LBL}>D</text>
    <text x="34" y="122" ${T_LBL}>E</text>
    <text x="148" y="131" ${T_LBL}>F</text>
    <text x="188" y="94" ${T_LBL}>G</text>
    <text x="86" y="84" ${T_SM}>H</text>
    <text x="98" y="130" text-anchor="middle" ${T_VAL}>${opts.ef}</text>
    <text x="34" y="88" text-anchor="end" ${T_VAL}>${opts.ae}</text>
    <text x="174" y="112" ${T_VAL}>${opts.fg}</text>
  `;
  return wrapSvg(225, 140, body);
}

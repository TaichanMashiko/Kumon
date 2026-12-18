import type { ReactNode } from 'react';

interface GeometryFigureSvgProps {
  stepId: string;
  stage: string;
  category: string;
  title: string;
  explanation?: string;
}

interface MatchedFigure {
  caption: string;
  note: string;
  svg: ReactNode;
}

const LINE = '#1e293b';
const ACCENT = '#0f766e';
const INDIGO = '#4f46e5';
const AMBER = '#d97706';
const MUTED = '#64748b';

function matchGeometryFigure(
  stepId: string,
  category: string,
  title: string,
  explanation = ''
): MatchedFigure | null {
  const hay = `${stepId} ${category} ${title}`.toLowerCase();
  const full = `${hay} ${explanation.slice(0, 260)}`.toLowerCase();

  // 1. 三角関数の合成 (a sinθ + b cosθ)
  if (/(合成)/.test(hay) && /(三角|trig|sin|cos)/.test(full)) {
    return {
      caption: '三角関数の合成の図形イメージ（点 P(a, b) と合成角 α）',
      note: 'sinθ の係数 a を x 座標、cosθ の係数 b を y 座標にとると、OP = r = √(a²+b²)、x軸との角が α になります。',
      svg: (
        <svg viewBox="0 0 280 185" className="h-auto w-full max-w-[290px]" role="img" aria-label="三角関数の合成の図">
          <rect width="280" height="185" rx="10" fill="#ffffff" />
          {/* 座標軸 */}
          <line x1="25" y1="145" x2="258" y2="145" stroke={LINE} strokeWidth="1.6" />
          <polygon points="258,145 250,141 250,149" fill={LINE} />
          <line x1="75" y1="170" x2="75" y2="18" stroke={LINE} strokeWidth="1.6" />
          <polygon points="75,18 71,26 79,26" fill={LINE} />
          <text x="262" y="149" fontSize="12" fontWeight="700" fill={LINE}>x</text>
          <text x="82" y="24" fontSize="12" fontWeight="700" fill={LINE}>y</text>
          <text x="60" y="160" fontSize="12" fontWeight="700" fill={MUTED}>O</text>
          {/* 点 P(a, b) と直角三角形 */}
          <polygon points="75,145 190,145 190,52" fill="rgba(15,118,110,0.09)" />
          <line x1="75" y1="145" x2="190" y2="52" stroke={ACCENT} strokeWidth="2.4" />
          <line x1="190" y1="52" x2="190" y2="145" stroke={MUTED} strokeWidth="1.4" strokeDasharray="4,3" />
          <line x1="75" y1="52" x2="190" y2="52" stroke={MUTED} strokeWidth="1.4" strokeDasharray="4,3" />
          <rect x="179" y="134" width="11" height="11" fill="none" stroke={LINE} strokeWidth="1.3" />
          {/* 角度弧 α */}
          <path d="M 105 145 A 30 30 0 0 0 98 126" fill="none" stroke={AMBER} strokeWidth="2.2" />
          <text x="110" y="137" fontSize="13" fontWeight="700" fill={AMBER}>α</text>
          {/* 点 P とラベル */}
          <circle cx="190" cy="52" r="4.5" fill={ACCENT} />
          <text x="197" y="49" fontSize="12" fontWeight="800" fill={ACCENT}>P(a, b)</text>
          <text x="116" y="88" fontSize="12" fontWeight="800" fill={ACCENT}>r = √(a²+b²)</text>
          <text x="186" y="162" textAnchor="middle" fontSize="12" fontWeight="700" fill={LINE}>a</text>
          <text x="64" y="56" textAnchor="end" fontSize="12" fontWeight="700" fill={LINE}>b</text>
        </svg>
      ),
    };
  }

  // 2. 正弦定理・外接円
  if (/(正弦定理|外接円|外心)/.test(hay)) {
    return {
      caption: '三角形と外接円（正弦定理：a / sin A = 2R）',
      note: '3頂点 A, B, C をすべて通る円が外接円、その中心 O が外心、半径が R（直径 2R）です。',
      svg: (
        <svg viewBox="0 0 260 190" className="h-auto w-full max-w-[270px]" role="img" aria-label="正弦定理と外接円の図">
          <rect width="260" height="190" rx="10" fill="#ffffff" />
          <circle cx="130" cy="96" r="72" fill="rgba(79,70,229,0.04)" stroke={INDIGO} strokeWidth="2" />
          {/* 三角形 ABC (頂点はすべて円周上) */}
          <polygon points="130,24 68,132 198,120" fill="rgba(15,118,110,0.08)" stroke={LINE} strokeWidth="2" />
          {/* 中心 O と半径 R */}
          <line x1="130" y1="96" x2="198" y2="120" stroke={ACCENT} strokeWidth="2" strokeDasharray="4,3" />
          <circle cx="130" cy="96" r="3.5" fill={INDIGO} />
          <text x="118" y="93" fontSize="12" fontWeight="700" fill={INDIGO}>O</text>
          <text x="166" y="103" fontSize="12" fontWeight="800" fill={ACCENT}>R</text>
          {/* 頂点＆辺 */}
          <text x="125" y="16" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="52" y="142" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="205" y="128" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="134" y="143" textAnchor="middle" fontSize="13" fontWeight="800" fill={AMBER}>a</text>
          <text x="86" y="75" fontSize="12" fontWeight="700" fill={MUTED}>c</text>
          <text x="172" y="68" fontSize="12" fontWeight="700" fill={MUTED}>b</text>
        </svg>
      ),
    };
  }

  // 3. 余弦定理・三角形の面積
  if (/(余弦定理|三角形の面積|ヘロン)/.test(hay)) {
    return {
      caption: '2辺とその間の角（余弦定理・面積 S = ½bc sin A）',
      note: '角 A をはさむ2辺 b, c と向かい合う辺 a の関係。高さは h = b sin A です。',
      svg: (
        <svg viewBox="0 0 270 175" className="h-auto w-full max-w-[280px]" role="img" aria-label="余弦定理と三角形の面積の図">
          <rect width="270" height="175" rx="10" fill="#ffffff" />
          <polygon points="45,140 225,140 112,35" fill="rgba(15,118,110,0.08)" stroke={LINE} strokeWidth="2" />
          <line x1="112" y1="35" x2="112" y2="140" stroke={ACCENT} strokeWidth="1.6" strokeDasharray="4,3" />
          <rect x="112" y="129" width="11" height="11" fill="none" stroke={ACCENT} strokeWidth="1.3" />
          <path d="M 73 140 A 28 28 0 0 0 65 121" fill="none" stroke={AMBER} strokeWidth="2.2" />
          <text x="77" y="131" fontSize="12" fontWeight="800" fill={AMBER}>A</text>
          <text x="30" y="146" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="232" y="146" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="108" y="26" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="135" y="158" textAnchor="middle" fontSize="13" fontWeight="800" fill={LINE}>c</text>
          <text x="66" y="82" fontSize="13" fontWeight="800" fill={LINE}>b</text>
          <text x="180" y="82" fontSize="13" fontWeight="800" fill={INDIGO}>a</text>
          <text x="118" y="95" fontSize="11" fontWeight="700" fill={ACCENT}>h = b sin A</text>
        </svg>
      ),
    };
  }

  // 4. チェバの定理
  if (/(チェバ)/.test(hay)) {
    return {
      caption: 'チェバの定理（内部の1点 O で交わる3直線）',
      note: '頂点から1周するように (AR/RB)·(BP/PC)·(CQ/QA) = 1 とたどるのがコツです。',
      svg: (
        <svg viewBox="0 0 260 185" className="h-auto w-full max-w-[270px]" role="img" aria-label="チェバの定理の図">
          <rect width="260" height="185" rx="10" fill="#ffffff" />
          <polygon points="130,22 40,158 220,158" fill="rgba(15,118,110,0.06)" stroke={LINE} strokeWidth="2" />
          {/* 交点 O=(126,112) を通る3本の線分 */}
          <line x1="130" y1="22" x2="124" y2="158" stroke={ACCENT} strokeWidth="1.7" />
          <line x1="40" y1="158" x2="177" y2="93" stroke={ACCENT} strokeWidth="1.7" />
          <line x1="220" y1="158" x2="87" y2="87" stroke={ACCENT} strokeWidth="1.7" />
          <circle cx="126" cy="112" r="4" fill={AMBER} />
          <text x="134" y="114" fontSize="12" fontWeight="800" fill={AMBER}>O</text>
          <text x="126" y="15" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="25" y="164" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="226" y="164" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="120" y="174" fontSize="12" fontWeight="800" fill={INDIGO}>P</text>
          <text x="184" y="92" fontSize="12" fontWeight="800" fill={INDIGO}>Q</text>
          <text x="72" y="86" fontSize="12" fontWeight="800" fill={INDIGO}>R</text>
        </svg>
      ),
    };
  }

  // 5. メネラウスの定理
  if (/(メネラウス)/.test(hay)) {
    return {
      caption: 'メネラウスの定理（三角形と1本の横断線）',
      note: '「頂点→分点→頂点→分点→頂点→分点」とキツネの顔のようにたどって積＝1を立てます。',
      svg: (
        <svg viewBox="0 0 275 180" className="h-auto w-full max-w-[285px]" role="img" aria-label="メネラウスの定理の図">
          <rect width="275" height="180" rx="10" fill="#ffffff" />
          <polygon points="105,24 38,148 182,148" fill="rgba(15,118,110,0.06)" stroke={LINE} strokeWidth="2" />
          <line x1="182" y1="148" x2="255" y2="148" stroke={LINE} strokeWidth="1.6" strokeDasharray="4,3" />
          {/* 横断線 R - Q - P */}
          <line x1="56" y1="84" x2="246" y2="152" stroke={AMBER} strokeWidth="2.2" />
          <circle cx="71" cy="89" r="3.5" fill={INDIGO} />
          <circle cx="152" cy="118" r="3.5" fill={INDIGO} />
          <circle cx="235" cy="148" r="3.5" fill={INDIGO} />
          <text x="100" y="17" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="24" y="154" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="176" y="166" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="55" y="80" fontSize="12" fontWeight="800" fill={INDIGO}>R</text>
          <text x="158" y="112" fontSize="12" fontWeight="800" fill={INDIGO}>Q</text>
          <text x="234" y="166" fontSize="12" fontWeight="800" fill={INDIGO}>P</text>
        </svg>
      ),
    };
  }

  // 6. 接弦定理
  if (/(接弦)/.test(hay)) {
    return {
      caption: '接弦定理（接線と弦のつくる角＝その弧に対する円周角）',
      note: '接点 A で接線と弦 AB がつくる角（オレンジ）は、弧 AB に対する円周角 ∠ACB と等しくなります。',
      svg: (
        <svg viewBox="0 0 260 185" className="h-auto w-full max-w-[270px]" role="img" aria-label="接弦定理の図">
          <rect width="260" height="185" rx="10" fill="#ffffff" />
          <circle cx="130" cy="84" r="62" fill="rgba(79,70,229,0.04)" stroke={LINE} strokeWidth="2" />
          {/* 接線 AT */}
          <line x1="35" y1="146" x2="230" y2="146" stroke={ACCENT} strokeWidth="2.2" />
          {/* 内接三角形 ABC */}
          <polygon points="130,146 184,54 78,50" fill="rgba(15,118,110,0.08)" stroke={LINE} strokeWidth="1.9" />
          {/* 等しい角のハイライト */}
          <path d="M 154 146 A 24 24 0 0 0 142 125" fill="none" stroke={AMBER} strokeWidth="2.6" />
          <path d="M 94 64 A 20 20 0 0 0 98 51" fill="none" stroke={AMBER} strokeWidth="2.6" />
          <text x="155" y="138" fontSize="12" fontWeight="800" fill={AMBER}>θ</text>
          <text x="99" y="69" fontSize="12" fontWeight="800" fill={AMBER}>θ</text>
          <text x="126" y="164" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="190" y="54" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="63" y="48" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="218" y="162" fontSize="12" fontWeight="700" fill={ACCENT}>T (接線)</text>
        </svg>
      ),
    };
  }

  // 7. 方べきの定理
  if (/(方べき)/.test(hay)) {
    return {
      caption: '方べきの定理（PA · PB = PC · PD）',
      note: '2本の弦（または割線）が点 P で交わるとき、点 P から円周上の2点までの距離の積が等しくなります。',
      svg: (
        <svg viewBox="0 0 260 180" className="h-auto w-full max-w-[270px]" role="img" aria-label="方べきの定理の図">
          <rect width="260" height="180" rx="10" fill="#ffffff" />
          <circle cx="130" cy="90" r="68" fill="rgba(79,70,229,0.04)" stroke={LINE} strokeWidth="2" />
          <line x1="72" y1="54" x2="188" y2="126" stroke={ACCENT} strokeWidth="2.2" />
          <line x1="88" y1="143" x2="176" y2="39" stroke={INDIGO} strokeWidth="2.2" />
          <circle cx="127" cy="88" r="4" fill={AMBER} />
          <text x="134" y="84" fontSize="12" fontWeight="800" fill={AMBER}>P</text>
          <text x="58" y="54" fontSize="13" fontWeight="800" fill={ACCENT}>A</text>
          <text x="193" y="132" fontSize="13" fontWeight="800" fill={ACCENT}>B</text>
          <text x="74" y="152" fontSize="13" fontWeight="800" fill={INDIGO}>C</text>
          <text x="181" y="38" fontSize="13" fontWeight="800" fill={INDIGO}>D</text>
        </svg>
      ),
    };
  }

  // 8. 円に内接する四角形
  if (/(内接する四角形|内接四角形)/.test(hay)) {
    return {
      caption: '円に内接する四角形（向かい合う角の和＝180°）',
      note: '向かい合う内角の和は α + β = 180°。また、外角はその隣の内角の対角と等しくなります。',
      svg: (
        <svg viewBox="0 0 260 180" className="h-auto w-full max-w-[270px]" role="img" aria-label="円に内接する四角形の図">
          <rect width="260" height="180" rx="10" fill="#ffffff" />
          <circle cx="130" cy="90" r="66" fill="rgba(79,70,229,0.04)" stroke={LINE} strokeWidth="2" />
          <polygon points="94,35 186,56 172,140 72,122" fill="rgba(15,118,110,0.08)" stroke={LINE} strokeWidth="2" />
          <text x="82" y="30" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="192" y="56" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="178" y="152" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="56" y="128" fontSize="13" fontWeight="800" fill={LINE}>D</text>
          <text x="98" y="57" fontSize="13" fontWeight="800" fill={AMBER}>α</text>
          <text x="152" y="130" fontSize="13" fontWeight="800" fill={INDIGO}>β</text>
          <text x="130" y="172" textAnchor="middle" fontSize="11" fontWeight="700" fill={ACCENT}>α + β = 180°</text>
        </svg>
      ),
    };
  }

  // 9. 円周角の定理
  if (/(円周角|中心角)/.test(hay)) {
    return {
      caption: '円周角の定理（円周角＝中心角の半分）',
      note: '同じ弧 AB に対する円周角 θ は、中心角 2θ のちょうど半分になります。',
      svg: (
        <svg viewBox="0 0 260 185" className="h-auto w-full max-w-[270px]" role="img" aria-label="円周角の定理の図">
          <rect width="260" height="185" rx="10" fill="#ffffff" />
          <circle cx="130" cy="94" r="68" fill="rgba(79,70,229,0.04)" stroke={LINE} strokeWidth="2" />
          {/* 弧 AB を強調 */}
          <path d="M 76 135 A 68 68 0 0 0 184 135" fill="none" stroke={AMBER} strokeWidth="3.2" />
          {/* 中心角 */}
          <line x1="130" y1="94" x2="76" y2="135" stroke={INDIGO} strokeWidth="1.9" />
          <line x1="130" y1="94" x2="184" y2="135" stroke={INDIGO} strokeWidth="1.9" />
          {/* 円周角 */}
          <line x1="130" y1="26" x2="76" y2="135" stroke={ACCENT} strokeWidth="1.9" />
          <line x1="130" y1="26" x2="184" y2="135" stroke={ACCENT} strokeWidth="1.9" />
          <circle cx="130" cy="94" r="3.5" fill={INDIGO} />
          <text x="125" y="19" fontSize="13" fontWeight="800" fill={ACCENT}>P</text>
          <text x="124" y="54" fontSize="12" fontWeight="800" fill={ACCENT}>θ</text>
          <text x="121" y="118" fontSize="12" fontWeight="800" fill={INDIGO}>2θ</text>
          <text x="62" y="146" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="190" y="146" fontSize="13" fontWeight="800" fill={LINE}>B</text>
        </svg>
      ),
    };
  }

  // 10. 角の二等分線・三角形の五心（内心・重心）
  if (/(角の二等分線|内心|重心|五心)/.test(hay)) {
    return {
      caption: '三角形の角の二等分線と辺の比（AB : AC = BD : DC）',
      note: '∠A の二等分線と対辺 BC の交点 D は、辺 BC を隣り合う2辺の比 AB : AC に内分します。',
      svg: (
        <svg viewBox="0 0 260 175" className="h-auto w-full max-w-[270px]" role="img" aria-label="角の二等分線と辺の比の図">
          <rect width="260" height="175" rx="10" fill="#ffffff" />
          <polygon points="108,24 40,145 224,145" fill="rgba(15,118,110,0.07)" stroke={LINE} strokeWidth="2" />
          <line x1="108" y1="24" x2="122" y2="145" stroke={ACCENT} strokeWidth="2.1" />
          <path d="M 97 46 A 24 24 0 0 0 111 48" fill="none" stroke={AMBER} strokeWidth="2" />
          <path d="M 111 48 A 24 24 0 0 0 124 43" fill="none" stroke={AMBER} strokeWidth="2" />
          <text x="103" y="17" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="25" y="150" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="230" y="150" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="118" y="162" fontSize="12" fontWeight="800" fill={ACCENT}>D</text>
          <text x="58" y="84" fontSize="12" fontWeight="800" fill={INDIGO}>m</text>
          <text x="176" y="80" fontSize="12" fontWeight="800" fill={INDIGO}>n</text>
          <text x="79" y="161" fontSize="12" fontWeight="800" fill={AMBER}>m</text>
          <text x="172" y="161" fontSize="12" fontWeight="800" fill={AMBER}>n</text>
        </svg>
      ),
    };
  }

  // 11. 三平方の定理・直角三角形・三角比の基本
  if (/(三平方|直角三角形|三角比の定義|鋭角の三角比)/.test(hay)) {
    return {
      caption: '直角三角形と三平方の定理（a² + b² = c²）・三角比',
      note: '直角の向かい側が斜辺 c。sin θ = 高さ/斜辺、cos θ = 底辺/斜辺、tan θ = 高さ/底辺 です。',
      svg: (
        <svg viewBox="0 0 265 165" className="h-auto w-full max-w-[275px]" role="img" aria-label="直角三角形と三平方の定理の図">
          <rect width="265" height="165" rx="10" fill="#ffffff" />
          <polygon points="42,135 208,135 208,36" fill="rgba(15,118,110,0.08)" stroke={LINE} strokeWidth="2" />
          <rect x="195" y="122" width="13" height="13" fill="none" stroke={LINE} strokeWidth="1.5" />
          <path d="M 76 135 A 34 34 0 0 0 71 118" fill="none" stroke={AMBER} strokeWidth="2.2" />
          <text x="80" y="129" fontSize="13" fontWeight="800" fill={AMBER}>θ</text>
          <text x="27" y="140" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="214" y="140" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="212" y="34" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="125" y="153" textAnchor="middle" fontSize="12" fontWeight="800" fill={ACCENT}>底辺 b</text>
          <text x="218" y="88" fontSize="12" fontWeight="800" fill={ACCENT}>高さ a</text>
          <text x="108" y="75" fontSize="12" fontWeight="800" fill={INDIGO}>斜辺 c</text>
        </svg>
      ),
    };
  }

  // 12. 単位円・三角関数（加法定理・2倍角・相互関係・三角方程式・不等式）
  if (/(三角関数|三角比|弧度法|単位円|加法定理|2倍角|倍角|半角|sin|cos|tan)/.test(hay)) {
    return {
      caption: '単位円（半径 1）上の点 P(cos θ, sin θ)',
      note: 'x 座標が cos θ、y 座標が sin θ、動径 OP の傾きが tan θ。象限ごとの符号も一目で確認できます。',
      svg: (
        <svg viewBox="0 0 265 185" className="h-auto w-full max-w-[275px]" role="img" aria-label="単位円と三角関数の図">
          <rect width="265" height="185" rx="10" fill="#ffffff" />
          <line x1="25" y1="95" x2="245" y2="95" stroke={LINE} strokeWidth="1.5" />
          <line x1="130" y1="15" x2="130" y2="175" stroke={LINE} strokeWidth="1.5" />
          <circle cx="130" cy="95" r="64" fill="rgba(15,118,110,0.04)" stroke={LINE} strokeWidth="1.9" />
          {/* 動径 θ ≈ 40° */}
          <line x1="130" y1="95" x2="179" y2="54" stroke={ACCENT} strokeWidth="2.3" />
          <line x1="179" y1="54" x2="179" y2="95" stroke={INDIGO} strokeWidth="1.6" strokeDasharray="3,3" />
          <line x1="130" y1="95" x2="179" y2="95" stroke={AMBER} strokeWidth="2.4" />
          <circle cx="179" cy="54" r="4" fill={ACCENT} />
          <path d="M 152 95 A 22 22 0 0 0 147 81" fill="none" stroke={AMBER} strokeWidth="2" />
          <text x="154" y="88" fontSize="11" fontWeight="800" fill={AMBER}>θ</text>
          <text x="184" y="48" fontSize="11" fontWeight="800" fill={ACCENT}>P(cosθ, sinθ)</text>
          <text x="152" y="109" fontSize="10" fontWeight="700" fill={AMBER}>cosθ</text>
          <text x="183" y="79" fontSize="10" fontWeight="700" fill={INDIGO}>sinθ</text>
          <text x="197" y="108" fontSize="11" fontWeight="700" fill={MUTED}>1</text>
          <text x="54" y="108" fontSize="11" fontWeight="700" fill={MUTED}>-1</text>
          <text x="135" y="27" fontSize="11" fontWeight="700" fill={MUTED}>1</text>
        </svg>
      ),
    };
  }

  // 13. ベクトル（内積・内分・位置ベクトル）
  if (/(ベクトル|内積|位置ベクトル)/.test(hay)) {
    return {
      caption: 'ベクトルのなす角 θ と内積（a · b = |a||b| cos θ）',
      note: '2つのベクトルの始点をそろえたときの角 θ が「なす角」です。垂直なら内積＝0 になります。',
      svg: (
        <svg viewBox="0 0 265 165" className="h-auto w-full max-w-[275px]" role="img" aria-label="ベクトルと内積の図">
          <rect width="265" height="165" rx="10" fill="#ffffff" />
          <line x1="48" y1="126" x2="215" y2="126" stroke={ACCENT} strokeWidth="2.5" />
          <polygon points="215,126 204,120 204,132" fill={ACCENT} />
          <line x1="48" y1="126" x2="155" y2="42" stroke={INDIGO} strokeWidth="2.5" />
          <polygon points="155,42 143,45 151,54" fill={INDIGO} />
          <line x1="155" y1="42" x2="155" y2="126" stroke={MUTED} strokeWidth="1.4" strokeDasharray="4,3" />
          <path d="M 86 126 A 38 38 0 0 0 78 102" fill="none" stroke={AMBER} strokeWidth="2.2" />
          <text x="90" y="116" fontSize="13" fontWeight="800" fill={AMBER}>θ</text>
          <text x="34" y="132" fontSize="12" fontWeight="800" fill={LINE}>O</text>
          <text x="132" y="144" fontSize="13" fontWeight="800" fill={ACCENT}>a</text>
          <text x="92" y="72" fontSize="13" fontWeight="800" fill={INDIGO}>b</text>
        </svg>
      ),
    };
  }

  // 14. 図形と方程式（円と直線・点と直線の距離・軌跡）
  if (/(図形と方程式|円の方程式|円と直線|点と直線|軌跡|領域)/.test(hay)) {
    return {
      caption: '円 (x−a)² + (y−b)² = r² と直線までの距離 d',
      note: '中心と直線の距離 d と半径 r を比べて、d < r（2点で交わる）、d = r（接する）、d > r（離れる）を判定します。',
      svg: (
        <svg viewBox="0 0 265 175" className="h-auto w-full max-w-[275px]" role="img" aria-label="円と直線の位置関係の図">
          <rect width="265" height="175" rx="10" fill="#ffffff" />
          <circle cx="115" cy="90" r="54" fill="rgba(15,118,110,0.06)" stroke={LINE} strokeWidth="2" />
          <line x1="155" y1="20" x2="215" y2="160" stroke={INDIGO} strokeWidth="2.2" />
          <line x1="115" y1="90" x2="177" y2="63" stroke={AMBER} strokeWidth="2" strokeDasharray="4,3" />
          <line x1="115" y1="90" x2="72" y2="57" stroke={ACCENT} strokeWidth="2" />
          <circle cx="115" cy="90" r="3.5" fill={LINE} />
          <text x="103" y="106" fontSize="11" fontWeight="700" fill={LINE}>中心(a,b)</text>
          <text x="86" y="72" fontSize="12" fontWeight="800" fill={ACCENT}>r</text>
          <text x="148" y="70" fontSize="12" fontWeight="800" fill={AMBER}>d</text>
          <text x="208" y="148" fontSize="11" fontWeight="700" fill={INDIGO}>直線 l</text>
        </svg>
      ),
    };
  }

  // 15. 2次関数・放物線（頂点・軸・最大最小・判別式）
  if (/(2次関数|二次関数|放物線|平方完成|2次不等式)/.test(hay)) {
    return {
      caption: '2次関数 y = a(x − p)² + q のグラフ（頂点と軸）',
      note: '平方完成すると軸 x = p と頂点 (p, q) が一目でわかり、最大値・最小値や x 軸との共有点が見えます。',
      svg: (
        <svg viewBox="0 0 265 175" className="h-auto w-full max-w-[275px]" role="img" aria-label="2次関数の放物線グラフ">
          <rect width="265" height="175" rx="10" fill="#ffffff" />
          <line x1="25" y1="138" x2="245" y2="138" stroke={LINE} strokeWidth="1.5" />
          <line x1="60" y1="160" x2="60" y2="18" stroke={LINE} strokeWidth="1.5" />
          <line x1="150" y1="22" x2="150" y2="155" stroke={AMBER} strokeWidth="1.5" strokeDasharray="4,3" />
          <path d="M 78 28 Q 150 205 222 28" fill="none" stroke={ACCENT} strokeWidth="2.4" />
          <circle cx="150" cy="116" r="4.5" fill={INDIGO} />
          <text x="157" y="121" fontSize="11" fontWeight="800" fill={INDIGO}>頂点(p, q)</text>
          <text x="155" y="34" fontSize="11" fontWeight="700" fill={AMBER}>軸 x = p</text>
          <text x="247" y="142" fontSize="11" fontWeight="700" fill={LINE}>x</text>
          <text x="65" y="24" fontSize="11" fontWeight="700" fill={LINE}>y</text>
        </svg>
      ),
    };
  }

  // 16. 相似・平行線と比・中点連結定理・合同・平行線と角
  if (/(相似|中点連結|平行線|錯角|同位角|対頂角|合同)/.test(hay)) {
    return {
      caption: '平行線と相似な三角形（DE // BC のとき AD:AB = AE:AC = DE:BC）',
      note: '平行線によってできる同位角・錯角が等しいため、2組の角がそれぞれ等しく相似になります。',
      svg: (
        <svg viewBox="0 0 265 170" className="h-auto w-full max-w-[275px]" role="img" aria-label="平行線と相似な三角形の図">
          <rect width="265" height="170" rx="10" fill="#ffffff" />
          <polygon points="130,22 44,148 216,148" fill="rgba(15,118,110,0.06)" stroke={LINE} strokeWidth="2" />
          <line x1="87" y1="85" x2="173" y2="85" stroke={ACCENT} strokeWidth="2.4" />
          <text x="125" y="16" fontSize="13" fontWeight="800" fill={LINE}>A</text>
          <text x="29" y="154" fontSize="13" fontWeight="800" fill={LINE}>B</text>
          <text x="221" y="154" fontSize="13" fontWeight="800" fill={LINE}>C</text>
          <text x="72" y="88" fontSize="12" fontWeight="800" fill={ACCENT}>D</text>
          <text x="179" y="88" fontSize="12" fontWeight="800" fill={ACCENT}>E</text>
          <text x="130" y="79" textAnchor="middle" fontSize="11" fontWeight="700" fill={ACCENT}>DE // BC</text>
        </svg>
      ),
    };
  }

  // 17. 空間図形・体積・表面積（角すい・円すい・正四面体・直方体）
  if (/(空間図形|立体|体積|表面積|円すい|円錐|角すい|角錐|正四面体|球|柱)/.test(hay)) {
    return {
      caption: '空間図形・すい体の体積（底面積 × 高さ × 1/3）',
      note: '頂点から底面へ垂直に下ろした線分が「高さ h」です。見取り図に補助線を引くと整理できます。',
      svg: (
        <svg viewBox="0 0 260 175" className="h-auto w-full max-w-[270px]" role="img" aria-label="空間図形と高さの図">
          <rect width="260" height="175" rx="10" fill="#ffffff" />
          <ellipse cx="130" cy="134" rx="68" ry="20" fill="rgba(15,118,110,0.09)" stroke={LINE} strokeWidth="1.9" />
          <line x1="130" y1="24" x2="62" y2="134" stroke={LINE} strokeWidth="2" />
          <line x1="130" y1="24" x2="198" y2="134" stroke={LINE} strokeWidth="2" />
          <line x1="130" y1="24" x2="130" y2="134" stroke={ACCENT} strokeWidth="2" strokeDasharray="4,3" />
          <line x1="130" y1="134" x2="198" y2="134" stroke={AMBER} strokeWidth="2" />
          <rect x="130" y="123" width="11" height="11" fill="none" stroke={ACCENT} strokeWidth="1.3" />
          <text x="137" y="84" fontSize="12" fontWeight="800" fill={ACCENT}>高さ h</text>
          <text x="164" y="148" textAnchor="middle" fontSize="12" fontWeight="800" fill={AMBER}>半径 r</text>
        </svg>
      ),
    };
  }

  // 18. 小学・中学の平面図形（面積・角度・おうぎ形・円・多角形）
  if (/(面積|おうぎ形|扇形|円周|多角形|台形|平行四辺形|ひし形|角度|図形)/.test(hay)) {
    return {
      caption: '平面図形の基本イメージ（底辺・高さ・半径と中心角）',
      note: '高さは必ず底辺に対して垂直（90°）な長さをとります。図にわかっている長さと角度を書き込みましょう。',
      svg: (
        <svg viewBox="0 0 270 155" className="h-auto w-full max-w-[280px]" role="img" aria-label="平面図形の基本イメージ">
          <rect width="270" height="155" rx="10" fill="#ffffff" />
          {/* 左：三角形（底辺×高さ÷2） */}
          <polygon points="22,126 126,126 88,36" fill="rgba(15,118,110,0.09)" stroke={LINE} strokeWidth="1.9" />
          <line x1="88" y1="36" x2="88" y2="126" stroke={ACCENT} strokeWidth="1.6" strokeDasharray="4,3" />
          <rect x="88" y="116" width="10" height="10" fill="none" stroke={ACCENT} strokeWidth="1.2" />
          <text x="74" y="143" textAnchor="middle" fontSize="11" fontWeight="700" fill={LINE}>底辺</text>
          <text x="93" y="84" fontSize="11" fontWeight="700" fill={ACCENT}>高さ</text>
          {/* 右：おうぎ形（半径 r・中心角） */}
          <path d="M 164 126 L 236 126 A 72 72 0 0 0 200 64 Z" fill="rgba(79,70,229,0.09)" stroke={INDIGO} strokeWidth="1.9" />
          <text x="200" y="143" textAnchor="middle" fontSize="11" fontWeight="700" fill={INDIGO}>半径 r</text>
          <text x="180" y="116" fontSize="10" fontWeight="700" fill={AMBER}>中心角</text>
        </svg>
      ),
    };
  }

  return null;
}

/**
 * 図形・三角比・関数・ベクトル等のステップで「解き方の解説・例題」内に図解を自動表示するコンポーネント
 * （KaTeX の .math-markdown とは独立配置のため √ 等の数式SVGに一切影響しない）
 */
export function GeometryFigureSvg({
  stepId,
  stage,
  category,
  title,
  explanation,
}: GeometryFigureSvgProps) {
  const fig = matchGeometryFigure(stepId, `${stage} ${category}`, title, explanation);
  if (!fig) return null;

  return (
    <div className="rounded-xl border border-teal-200/80 bg-white p-3.5 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
      <div className="mb-2 flex items-center gap-1.5 text-[11px] font-extrabold text-teal-800">
        <span className="rounded bg-teal-100 px-1.5 py-0.5 text-[10px] font-black text-teal-900">
          図解
        </span>
        <span>{fig.caption}</span>
      </div>
      <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center">
        <div className="shrink-0 overflow-hidden rounded-lg border border-slate-100 bg-white p-1">
          {fig.svg}
        </div>
        <p className="text-xs leading-relaxed font-medium text-slate-600">{fig.note}</p>
      </div>
    </div>
  );
}

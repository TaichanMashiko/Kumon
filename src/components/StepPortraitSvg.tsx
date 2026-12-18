import { computeStepPortrait } from '../lib/rankSystem';

interface StepPortraitSvgProps {
  solvedSteps: number;
  studentName?: string;
  className?: string;
}

/**
 * Overwatch風「STEPポートレート」SVGコンポーネント
 * ランク（進捗%）とは独立し、「解いたステップ数」に応じて
 * ブロンズ枠 → シルバー → ゴールド → プラチナ → ダイヤモンド → クリムゾン → プリズム神域枠へと進化し、
 * プレート下部に ★1〜★5 が刻まれる
 */
export function StepPortraitSvg({
  solvedSteps,
  studentName = 'M',
  className = 'h-24 w-24',
}: StepPortraitSvgProps) {
  const { border, stars, ornamentTier } = computeStepPortrait(solvedSteps);
  const uid = `sp-${border.id}-${solvedSteps}-${stars}`;
  const initial = (studentName.trim()[0] || 'M').toUpperCase();
  const isHighTier =
    border.id === 'platinum' ||
    border.id === 'diamond' ||
    border.id === 'crimson' ||
    border.id === 'prism';
  const isPrism = border.id === 'prism';

  // Position 1..5 stars neatly along an arc beneath the bottom plate
  const starPositions: Array<{ x: number; y: number }> = [];
  if (stars > 0) {
    const spread = 13.5;
    const startX = 56 - ((stars - 1) * spread) / 2;
    for (let i = 0; i < stars; i++) {
      const dx = startX + i * spread - 56;
      const arcDrop = Math.abs(dx) * 0.08;
      starPositions.push({ x: startX + i * spread, y: 100.5 - arcDrop });
    }
  }

  return (
    <svg
      viewBox="0 0 112 112"
      className={`${className} ${isPrism ? 'ms-prism' : ''}`}
      style={{
        filter: `drop-shadow(0 0 ${isHighTier ? 10 : 4}px ${border.glow})`,
      }}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-frame`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={border.frameHighlight} />
          <stop offset="48%" stopColor={border.framePrimary} />
          <stop offset="100%" stopColor={border.frameSecondary} />
        </linearGradient>
        <radialGradient id={`${uid}-inner`} cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#334155" />
          <stop offset="100%" stopColor="#0F172A" />
        </radialGradient>
      </defs>

      {/* High-Tier Spinning Energy Ring Behind Portrait */}
      {isHighTier && (
        <circle
          cx="56"
          cy="52"
          r="44"
          fill="none"
          stroke={border.frameHighlight}
          strokeWidth={isPrism ? 2 : 1.4}
          strokeDasharray={isPrism ? '8 4 2 4' : '10 6'}
          opacity="0.82"
          className={isPrism ? 'ms-spin-fast' : 'ms-spin-slow'}
        />
      )}

      {/* OW-Style Side Wings (grow with border tier + ornamentTier) */}
      {(border.id !== 'bronze' || ornamentTier >= 1) && (
        <g>
          <path
            d={
              isHighTier
                ? 'M18 44 L4 26 L12 46 L5 56 L17 64 L25 56 Z'
                : 'M20 46 L9 35 L15 50 L11 58 L24 58 Z'
            }
            fill={`url(#${uid}-frame)`}
            stroke={border.frameSecondary}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          <path
            d={
              isHighTier
                ? 'M94 44 L108 26 L100 46 L107 56 L95 64 L87 56 Z'
                : 'M92 46 L103 35 L97 50 L101 58 L88 58 Z'
            }
            fill={`url(#${uid}-frame)`}
            stroke={border.frameSecondary}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Top Crest / Laurel Flourish (Silver+ or ornamentTier >= 2) */}
      {(border.id !== 'bronze' || ornamentTier >= 2) && (
        <polygon
          points={
            isHighTier
              ? '36,20 44,7 56,14 68,7 76,20 56,24'
              : '42,20 56,9 70,20 56,23'
          }
          fill={`url(#${uid}-frame)`}
          stroke={border.frameHighlight}
          strokeWidth="1.3"
          strokeLinejoin="round"
        />
      )}

      {/* Heavy Beveled Metallic Outer Frame */}
      <circle
        cx="56"
        cy="52"
        r="37"
        fill={`url(#${uid}-frame)`}
        stroke={border.frameHighlight}
        strokeWidth="2.2"
      />
      <circle
        cx="56"
        cy="52"
        r="31.5"
        fill="none"
        stroke={border.frameSecondary}
        strokeWidth="2"
      />

      {/* Inner Portrait Medallion */}
      <circle cx="56" cy="52" r="29" fill={`url(#${uid}-inner)`} />
      <circle
        cx="56"
        cy="52"
        r="25"
        fill="none"
        stroke={border.framePrimary}
        strokeWidth="1"
        strokeDasharray="4 4"
        opacity="0.55"
      />

      {/* Stylized Portrait Center: Math Sigma Glow + Student Initial */}
      <text
        x="56"
        y="46"
        textAnchor="middle"
        fontSize="9"
        fontWeight="800"
        letterSpacing="1.2"
        fill={border.frameHighlight}
        opacity="0.82"
      >
        STEP
      </text>
      <text
        x="56"
        y="65"
        textAnchor="middle"
        fontSize="22"
        fontWeight="900"
        fill="#FFFFFF"
      >
        {initial}
      </text>

      {/* Corner Metallic Rivets / Gems */}
      <circle cx="25" cy="34" r="3" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1" />
      <circle cx="87" cy="34" r="3" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1" />
      <circle cx="25" cy="70" r="3" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1" />
      <circle cx="87" cy="70" r="3" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1" />

      {/* Classic Overwatch Bottom-Center Level Plate (shows Solved Step Count) */}
      <polygon
        points="32,76 80,76 85,84 80,92 32,92 27,84"
        fill={border.plateBg}
        stroke={`url(#${uid}-frame)`}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <text
        x="56"
        y="88"
        textAnchor="middle"
        fontSize="13.5"
        fontWeight="900"
        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
        fill={border.plateText}
      >
        {solvedSteps}
      </text>

      {/* Overwatch Stars (★ 1..5) Under the Level Plate */}
      {starPositions.map((pos, i) => (
        <polygon
          key={i}
          points="0,-5.4 1.6,-1.8 5.4,-1.4 2.5,1.2 3.4,5 0,3 -3.4,5 -2.5,1.2 -5.4,-1.4 -1.6,-1.8"
          transform={`translate(${pos.x}, ${pos.y})`}
          fill={border.starColor}
          stroke="#0F172A"
          strokeWidth="0.9"
          strokeLinejoin="round"
        />
      ))}

      {/* Twinkle Sparkles on High Borders */}
      {isHighTier && (
        <path
          d="M15 18 L17 13 L19 18 L24 20 L19 22 L17 27 L15 22 L10 20 Z"
          fill={border.frameHighlight}
          className="ms-twinkle"
        />
      )}
    </svg>
  );
}

import { useId } from 'react';
import { computeStepPortrait } from '../lib/rankSystem';
import { RankEmblemSvg } from './RankEmblemSvg';

interface StepPortraitSvgProps {
  /** 1..20 達成率%に応じたApex/LoL風ランクエンブレム（ポートレート中央に収まる） */
  rank?: number;
  /** 解いたステップ数（OW風の枠色・装飾・下部プレート・★1〜★5を決定） */
  solvedSteps: number;
  className?: string;
}

/**
 * Overwatch方式の統合「STEPポートレート × ランクエンブレム」
 * 中央にランクアイコン（全20種）を配置し、周囲を解いたステップ数に応じた
 * ブロンズ〜プリズム神域のOW風ポートレート枠と下部の星（★1〜★5）で囲む
 */
export function StepPortraitSvg({
  rank = 1,
  solvedSteps,
  className = 'h-28 w-28 sm:h-32 sm:w-32',
}: StepPortraitSvgProps) {
  const { border, stars, ornamentTier } = computeStepPortrait(solvedSteps);
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const uid = `owp-${border.id}-${rank}-${solvedSteps}-${stars}-${reactId}`;
  const isHighTier =
    border.id === 'platinum' ||
    border.id === 'diamond' ||
    border.id === 'crimson' ||
    border.id === 'prism';
  const isPrism = border.id === 'prism';

  // Position 1..5 Overwatch stars cleanly in a curved arc beneath the bottom STEP plate
  const starPositions: Array<{ x: number; y: number }> = [];
  if (stars > 0) {
    const spread = 15.5;
    const startX = 64 - ((stars - 1) * spread) / 2;
    for (let i = 0; i < stars; i++) {
      const x = startX + i * spread;
      const dist = Math.abs(x - 64);
      const y = 117.5 - dist * 0.08;
      starPositions.push({ x, y });
    }
  }

  return (
    <div
      className={`relative inline-flex shrink-0 items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* LAYER 1 (BACK): OW Outer Wings, Top Crest, Spinning High-Tier Ring & Backdrop */}
      <svg
        viewBox="0 0 128 128"
        className={`pointer-events-none absolute inset-0 h-full w-full ${isPrism ? 'ms-prism' : ''}`}
        style={{
          filter: `drop-shadow(0 0 ${isHighTier ? 12 : 5}px ${border.glow})`,
        }}
      >
        <defs>
          <linearGradient id={`${uid}-frame`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={border.frameHighlight} />
            <stop offset="48%" stopColor={border.framePrimary} />
            <stop offset="100%" stopColor={border.frameSecondary} />
          </linearGradient>
          <radialGradient id={`${uid}-inner`} cx="50%" cy="42%" r="58%">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="100%" stopColor="#070B14" />
          </radialGradient>
        </defs>

        {/* High-Tier Spinning Energy Halo Behind Portrait Frame */}
        {isHighTier && (
          <circle
            cx="64"
            cy="58"
            r="51"
            fill="none"
            stroke={border.frameHighlight}
            strokeWidth={isPrism ? 2.2 : 1.5}
            strokeDasharray={isPrism ? '9 4 2 4' : '11 6'}
            opacity="0.86"
            className={isPrism ? 'ms-spin-fast' : 'ms-spin-slow'}
          />
        )}

        {/* OW-Style Layered Side Wings (grow with border tier & ornamentTier) */}
        {(border.id !== 'bronze' || ornamentTier >= 1) && (
          <g>
            <path
              d={
                isHighTier
                  ? 'M23 48 L4 24 L13 48 L4 60 L18 72 L28 63 Z'
                  : 'M24 50 L9 36 L16 54 L11 65 L27 65 Z'
              }
              fill={`url(#${uid}-frame)`}
              stroke={border.frameSecondary}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d={
                isHighTier
                  ? 'M105 48 L124 24 L115 48 L124 60 L110 72 L100 63 Z'
                  : 'M104 50 L119 36 L112 54 L117 65 L101 65 Z'
              }
              fill={`url(#${uid}-frame)`}
              stroke={border.frameSecondary}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </g>
        )}

        {/* Extra Lower Feather Blades on Gold+ */}
        {(border.id === 'gold' || isHighTier) && (
          <g opacity="0.92">
            <path
              d="M27 72 L10 81 L18 92 L35 84 Z"
              fill={`url(#${uid}-frame)`}
              stroke={border.frameSecondary}
              strokeWidth="1.2"
            />
            <path
              d="M101 72 L118 81 L110 92 L93 84 Z"
              fill={`url(#${uid}-frame)`}
              stroke={border.frameSecondary}
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* Top Crown / Laurel Ornament (Silver+ or ornamentTier >= 2) */}
        {(border.id !== 'bronze' || ornamentTier >= 2) && (
          <polygon
            points={
              isHighTier
                ? '40,22 49,5 64,14 79,5 88,22 64,26'
                : '46,22 64,8 82,22 64,25'
            }
            fill={`url(#${uid}-frame)`}
            stroke={border.frameHighlight}
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        )}

        {/* Inner Portrait Backing Circle */}
        <circle cx="64" cy="58" r="41" fill={`url(#${uid}-inner)`} />
      </svg>

      {/* LAYER 2 (CENTER): 20-Tier Apex/LoL Rank Emblem nestled inside the OW Portrait */}
      <div
        className="relative z-10 flex items-center justify-center rounded-full"
        style={{
          width: '61%',
          height: '61%',
          transform: 'translateY(-4.7%)',
        }}
      >
        <RankEmblemSvg rank={rank} className="h-full w-full" />
      </div>

      {/* LAYER 3 (FRONT OVERLAY): Metallic Beveled OW Rim + Bottom STEP Plate + Stars ★1..5 */}
      <svg
        viewBox="0 0 128 128"
        className={`pointer-events-none absolute inset-0 z-20 h-full w-full ${isPrism ? 'ms-prism' : ''}`}
      >
        <defs>
          <linearGradient id={`${uid}-rim`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={border.frameHighlight} />
            <stop offset="48%" stopColor={border.framePrimary} />
            <stop offset="100%" stopColor={border.frameSecondary} />
          </linearGradient>
        </defs>

        {/* Heavy Beveled Metallic Portrait Frame Ring */}
        <circle
          cx="64"
          cy="58"
          r="42.5"
          fill="none"
          stroke={`url(#${uid}-rim)`}
          strokeWidth="6.2"
        />
        <circle
          cx="64"
          cy="58"
          r="45.6"
          fill="none"
          stroke={border.frameHighlight}
          strokeWidth="1.2"
          opacity="0.88"
        />
        <circle
          cx="64"
          cy="58"
          r="39.3"
          fill="none"
          stroke={border.frameSecondary}
          strokeWidth="1.6"
        />

        {/* Diagonal Corner Rivets / Gems */}
        <circle cx="34" cy="28" r="3.2" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1.1" />
        <circle cx="94" cy="28" r="3.2" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1.1" />
        <circle cx="34" cy="88" r="3.2" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1.1" />
        <circle cx="94" cy="88" r="3.2" fill={border.frameHighlight} stroke={border.frameSecondary} strokeWidth="1.1" />

        {/* Classic Overwatch Bottom-Center Level Plate (Solved STEP Count) */}
        <polygon
          points="36,89 92,89 98,98 92,107 36,107 30,98"
          fill={border.plateBg}
          stroke={`url(#${uid}-rim)`}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <text
          x="64"
          y="102.5"
          textAnchor="middle"
          fontSize="14.5"
          fontWeight="900"
          fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
          fill={border.plateText}
        >
          {solvedSteps}
        </text>

        {/* Overwatch Stars (★ 1..5) Curved Directly Beneath the Plate */}
        {starPositions.map((pos, i) => (
          <polygon
            key={i}
            points="0,-6.4 1.9,-2.1 6.4,-1.6 3,1.4 4,5.9 0,3.6 -4,5.9 -3,1.4 -6.4,-1.6 -1.9,-2.1"
            transform={`translate(${pos.x}, ${pos.y})`}
            fill={border.starColor}
            stroke="#0F172A"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        ))}

        {/* High-Tier Corner Twinkle */}
        {isHighTier && (
          <path
            d="M16 18 L18.2 12 L20.4 18 L26.4 20.2 L20.4 22.4 L18.2 28.4 L16 22.4 L10 20.2 Z"
            fill={border.frameHighlight}
            className="ms-twinkle"
          />
        )}
      </svg>
    </div>
  );
}

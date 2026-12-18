import { useId } from 'react';
import { RANK_TIERS } from '../lib/rankSystem';

interface RankEmblemSvgProps {
  rank: number; // 1..20
  className?: string;
}

/**
 * 20種類のApex / LoL / Radiantインスパイア・ランクエンブレムSVG
 * 後半になるほど翼・冠・回転魔法陣・稲妻・炎・惑星軌道・プリズム閃光が段階的に豪華化
 */
export function RankEmblemSvg({ rank, className = 'h-24 w-24' }: RankEmblemSvgProps) {
  const safeRank = Math.max(1, Math.min(20, Math.round(rank)));
  const spec = RANK_TIERS[safeRank - 1];
  const reactId = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const uid = `rk${safeRank}-${reactId}`;

  // Visual feature flags escalating cleanly from Rank 1 to Rank 20
  const hasSparkles = safeRank >= 4;
  const hasWings = safeRank >= 3;
  const hasDoubleWings = safeRank >= 12;
  const hasSixWings = safeRank >= 19;
  const hasCrown = safeRank >= 4;
  const hasOuterSpinRing = safeRank >= 9;
  const hasCounterRing = safeRank >= 14;
  const hasLightning = safeRank === 11 || safeRank === 12 || safeRank === 14 || safeRank === 15 || safeRank === 16 || safeRank >= 19;
  const hasFlames = safeRank === 8 || safeRank === 13 || safeRank === 15 || safeRank === 20;
  const hasPlanets = safeRank === 18;
  const hasSunburst = safeRank === 17 || safeRank === 20;
  const hasPrism = safeRank >= 19;

  return (
    <svg
      viewBox="0 0 112 112"
      className={`${className} ${hasPrism ? 'ms-prism' : ''}`}
      style={{
        filter: `drop-shadow(0 0 ${safeRank >= 15 ? 14 : safeRank >= 10 ? 9 : 4}px ${spec.glow})`,
      }}
      aria-hidden="true"
    >
      <defs>
        <radialGradient id={`${uid}-bg`} cx="50%" cy="46%" r="54%">
          <stop offset="0%" stopColor={spec.accent} stopOpacity={safeRank >= 10 ? '0.95' : '0.85'} />
          <stop offset="48%" stopColor={spec.primary} stopOpacity={safeRank >= 10 ? '0.82' : '0.5'} />
          <stop offset="100%" stopColor={spec.bgDark} stopOpacity={safeRank >= 10 ? '0.96' : '0.18'} />
        </radialGradient>

        <linearGradient id={`${uid}-metal`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={spec.accent} />
          <stop offset="45%" stopColor={spec.primary} />
          <stop offset="100%" stopColor={spec.secondary} />
        </linearGradient>

        <linearGradient id={`${uid}-wing`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={spec.accent} />
          <stop offset="55%" stopColor={spec.primary} />
          <stop offset="100%" stopColor={spec.secondary} />
        </linearGradient>

        <linearGradient id={`${uid}-gem`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="35%" stopColor={spec.accent} />
          <stop offset="75%" stopColor={spec.primary} />
          <stop offset="100%" stopColor={spec.secondary} />
        </linearGradient>
      </defs>

      {/* Ambient Aura Backing Sphere */}
      <circle
        cx="56"
        cy="56"
        r={safeRank >= 15 ? 50 : 46}
        fill={`url(#${uid}-bg)`}
        stroke={spec.primary}
        strokeWidth={safeRank >= 15 ? 2.4 : safeRank >= 10 ? 2 : 1.4}
        opacity={safeRank >= 10 ? 0.96 : 0.72}
      />

      {/* Sunburst / Radiant God Rays (Rank 17 Radiant & Rank 20 Math God) */}
      {hasSunburst && (
        <g className="ms-spin-slow">
          {Array.from({ length: 12 }, (_, i) => {
            const angle = i * 30;
            return (
              <polygon
                key={angle}
                points="56,3 59.5,20 52.5,20"
                fill={safeRank === 20 ? '#FEF08A' : '#FFFFFF'}
                opacity={i % 2 === 0 ? 0.92 : 0.55}
                transform={`rotate(${angle} 56 56)`}
              />
            );
          })}
        </g>
      )}

      {/* Outer Spinning Geometric / Arcane Halo (Rank 9+) */}
      {hasOuterSpinRing && (
        <g className={safeRank >= 15 ? 'ms-spin-fast' : 'ms-spin-slow'}>
          <circle
            cx="56"
            cy="56"
            r="46"
            fill="none"
            stroke={spec.accent}
            strokeWidth={safeRank >= 15 ? 1.8 : 1.3}
            strokeDasharray={safeRank >= 15 ? '8 5 2 5' : '6 6'}
            opacity="0.88"
          />
          {safeRank >= 12 && (
            <>
              <polygon
                points="56,9 97,80 15,80"
                fill="none"
                stroke={spec.primary}
                strokeWidth="1.2"
                opacity="0.6"
              />
              <polygon
                points="56,103 97,32 15,32"
                fill="none"
                stroke={spec.accent}
                strokeWidth="1.2"
                opacity="0.6"
              />
            </>
          )}
          {safeRank >= 15 && (
            <>
              <circle cx="56" cy="10" r="3" fill={spec.accent} />
              <circle cx="56" cy="102" r="3" fill={spec.accent} />
              <circle cx="10" cy="56" r="3" fill={spec.accent} />
              <circle cx="102" cy="56" r="3" fill={spec.accent} />
            </>
          )}
        </g>
      )}

      {/* Counter-Spinning Inner Sacred Ring (Rank 14+) */}
      {hasCounterRing && (
        <g className="ms-spin-rev">
          <circle
            cx="56"
            cy="56"
            r="38"
            fill="none"
            stroke={safeRank === 20 ? '#FFFFFF' : spec.primary}
            strokeWidth="1.6"
            strokeDasharray="14 6"
            opacity="0.85"
          />
          {safeRank >= 19 && (
            <rect
              x="29"
              y="29"
              width="54"
              height="54"
              rx="4"
              fill="none"
              stroke={spec.accent}
              strokeWidth="1.2"
              opacity="0.7"
              transform="rotate(45 56 56)"
            />
          )}
        </g>
      )}

      {/* Planetary Orbits (Rank 18 Celestial) */}
      {hasPlanets && (
        <>
          <g className="ms-spin-slow">
            <ellipse
              cx="56"
              cy="56"
              rx="48"
              ry="18"
              fill="none"
              stroke="#F0ABFC"
              strokeWidth="1.8"
              transform="rotate(-26 56 56)"
            />
            <circle cx="16" cy="37" r="4.2" fill="#FDE047" stroke="#FFFFFF" strokeWidth="1" />
            <circle cx="96" cy="75" r="3.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1" />
          </g>
          <g className="ms-spin-rev">
            <ellipse
              cx="56"
              cy="56"
              rx="46"
              ry="16"
              fill="none"
              stroke="#67E8F9"
              strokeWidth="1.5"
              transform="rotate(28 56 56)"
            />
            <circle cx="94" cy="36" r="3.2" fill="#E879F9" />
          </g>
        </>
      )}

      {/* Flame Energy Backing (Ruby / Grandmaster / Predator / God) */}
      {hasFlames && (
        <path
          d="M24 82 Q10 56 26 34 Q22 18 42 26 Q56 6 70 26 Q90 18 86 34 Q102 56 88 82 Q72 98 56 92 Q40 98 24 82 Z"
          fill={safeRank === 20 ? '#F59E0B' : '#EF4444'}
          opacity={safeRank >= 15 ? 0.42 : 0.3}
          className="ms-flame"
        />
      )}

      {/* Crackling Lightning Arcs (High-Elo Electric Ranks) */}
      {hasLightning && (
        <g className="ms-electric">
          <polyline
            points="12,26 24,40 16,46 28,62 19,70"
            fill="none"
            stroke={safeRank === 15 ? '#FCA5A5' : '#FEF08A'}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <polyline
            points="100,26 88,40 96,46 84,62 93,70"
            fill="none"
            stroke={safeRank === 15 ? '#FCA5A5' : '#FEF08A'}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {safeRank >= 19 && (
            <polyline
              points="34,12 42,24 37,28 46,38"
              fill="none"
              stroke="#67E8F9"
              strokeWidth="2"
              strokeLinecap="round"
            />
          )}
        </g>
      )}

      {/* Main Floating Crest Assembly */}
      <g className={safeRank >= 10 ? 'ms-float' : undefined}>
        {/* Six Seraphim / Dimensional Wings (Rank 19 & Rank 20) */}
        {hasSixWings && (
          <>
            <path
              d="M34 44 L4 18 L14 42 L6 52 L32 54 Z"
              fill={`url(#${uid}-wing)`}
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
            <path
              d="M78 44 L108 18 L98 42 L106 52 L80 54 Z"
              fill={`url(#${uid}-wing)`}
              stroke="#FFFFFF"
              strokeWidth="1.4"
            />
            <path
              d="M35 66 L10 74 L19 86 L38 78 Z"
              fill={`url(#${uid}-wing)`}
              stroke={spec.accent}
              strokeWidth="1.2"
              opacity="0.92"
            />
            <path
              d="M77 66 L102 74 L93 86 L74 78 Z"
              fill={`url(#${uid}-wing)`}
              stroke={spec.accent}
              strokeWidth="1.2"
              opacity="0.92"
            />
          </>
        )}

        {/* Double Sweeping Apex/LoL Wings (Rank 12+) */}
        {hasDoubleWings && (
          <>
            <path
              d="M35 46 L9 28 L16 48 L8 58 L20 66 L36 62 Z"
              fill={`url(#${uid}-wing)`}
              stroke={spec.accent}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <path
              d="M77 46 L103 28 L96 48 L104 58 L92 66 L76 62 Z"
              fill={`url(#${uid}-wing)`}
              stroke={spec.accent}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Standard Side Wings / Blades (Rank 3..11) */}
        {hasWings && !hasDoubleWings && (
          <>
            <path
              d={
                safeRank >= 8
                  ? 'M36 48 L12 34 L20 52 L14 64 L36 64 Z'
                  : 'M36 50 L16 40 L22 55 L18 64 L37 64 Z'
              }
              fill={`url(#${uid}-wing)`}
              stroke={spec.secondary}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
            <path
              d={
                safeRank >= 8
                  ? 'M76 48 L100 34 L92 52 L98 64 L76 64 Z'
                  : 'M76 50 L96 40 L90 55 L94 64 L75 64 Z'
              }
              fill={`url(#${uid}-wing)`}
              stroke={spec.secondary}
              strokeWidth="1.6"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Floating Celestial Halo (Rank 20 Math God) */}
        {safeRank === 20 && (
          <ellipse
            cx="56"
            cy="12"
            rx="21"
            ry="5"
            fill="none"
            stroke="#FEF9C3"
            strokeWidth="3"
          />
        )}

        {/* Top Crown / Horn Crest (Rank 4+) */}
        {hasCrown && (
          <polygon
            points={
              safeRank >= 15
                ? '30,36 35,17 45,28 56,12 67,28 77,17 82,36'
                : safeRank >= 10
                ? '34,37 39,20 48,30 56,16 64,30 73,20 78,37'
                : '38,38 43,24 56,31 69,24 74,38'
            }
            fill={`url(#${uid}-metal)`}
            stroke={safeRank >= 10 ? '#FFFFFF' : spec.secondary}
            strokeWidth="1.7"
            strokeLinejoin="round"
          />
        )}

        {/* Central Shield / Apex Crest Silhouette (Unique per bracket!) */}
        {safeRank === 15 ? (
          /* Apex Predator Iconic Fanged Visor Crest */
          <g>
            <polygon
              points="56,24 82,38 76,74 56,92 36,74 30,38"
              fill="#180407"
              stroke="#EF4444"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polygon
              points="56,31 74,42 69,68 56,82 43,68 38,42"
              fill="url(#rk15-metal)"
              stroke="#FCA5A5"
              strokeWidth="1.4"
            />
            {/* Predator Visor Eyes & Fangs */}
            <polygon points="41,49 52,54 44,57" fill="#FEF08A" />
            <polygon points="71,49 60,54 68,57" fill="#FEF08A" />
            <polygon points="46,66 50,76 54,66" fill="#FFFFFF" />
            <polygon points="58,66 62,76 66,66" fill="#FFFFFF" />
            <polygon points="56,38 61,48 56,55 51,48" fill="#180407" stroke="#FEF08A" strokeWidth="1.2" />
          </g>
        ) : safeRank === 20 ? (
          /* Rank 20: Omnipotent Math God Sacred Shield + ∞ Core */
          <g>
            <polygon
              points="56,24 82,40 78,74 56,94 34,74 30,40"
              fill="#1E1038"
              stroke="#FEF08A"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polygon
              points="56,32 74,44 71,70 56,85 41,70 38,44"
              fill={`url(#${uid}-gem)`}
              stroke="#FFFFFF"
              strokeWidth="1.6"
            />
            <circle cx="56" cy="58" r="15" fill="#1C0D02" stroke="#FEF08A" strokeWidth="2" />
            <text
              x="56"
              y="64"
              textAnchor="middle"
              fontSize="20"
              fontWeight="900"
              fill="#FEF08A"
            >
              ∞
            </text>
          </g>
        ) : (
          /* Ranks 1..19 Escalating Shield + Faceted Core Gem */
          <g>
            <polygon
              points={
                safeRank >= 12
                  ? '56,25 81,39 76,73 56,92 36,73 31,39'
                  : safeRank >= 5
                  ? '56,28 79,40 74,72 56,89 38,72 33,40'
                  : '36,34 76,34 74,69 56,86 38,69'
              }
              fill={safeRank >= 10 ? spec.bgDark : `url(#${uid}-metal)`}
              stroke={safeRank >= 10 ? spec.accent : spec.secondary}
              strokeWidth={safeRank >= 10 ? 2.5 : 2.2}
              strokeLinejoin="round"
            />

            {/* Inner Armored Plate */}
            <polygon
              points={
                safeRank >= 12
                  ? '56,33 73,43 69,69 56,83 43,69 39,43'
                  : '42,40 70,40 68,66 56,79 44,66'
              }
              fill={`url(#${uid}-metal)`}
              stroke={spec.accent}
              strokeWidth="1.2"
              opacity={safeRank >= 10 ? 0.94 : 0.85}
            />

            {/* Center Core Gem / Star Motif */}
            {safeRank === 1 || safeRank === 2 ? (
              /* Iron / Bronze vertical armor ridge + emblem */
              <>
                <line x1="56" y1="36" x2="56" y2="82" stroke={spec.secondary} strokeWidth="2.4" />
                <polygon
                  points="56,48 64,56 56,64 48,56"
                  fill={spec.accent}
                  stroke={spec.secondary}
                  strokeWidth="1.6"
                />
              </>
            ) : safeRank === 3 || safeRank === 4 ? (
              /* Silver / Gold chevrons + emblem star */
              <>
                <polyline
                  points="44,54 56,66 68,54"
                  fill="none"
                  stroke={spec.secondary}
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <polygon
                  points="56,42 62,52 56,60 50,52"
                  fill="#FFFFFF"
                  stroke={spec.secondary}
                  strokeWidth="1.4"
                />
              </>
            ) : safeRank >= 17 ? (
              /* Radiant / Celestial / Xeno 8-point Star Prism Core */
              <g>
                <polygon
                  points="56,37 61,51 75,56 61,61 56,75 51,61 37,56 51,51"
                  fill="#FFFFFF"
                  stroke={spec.primary}
                  strokeWidth="1.4"
                />
                <circle cx="56" cy="56" r="5.5" fill={spec.primary} stroke="#FFFFFF" strokeWidth="1.4" />
              </g>
            ) : (
              /* Faceted Diamond/Gem Core (Ranks 5..16) */
              <g>
                <polygon
                  points="56,40 68,56 56,74 44,56"
                  fill={`url(#${uid}-gem)`}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                />
                <polygon
                  points="56,45 63,56 56,67 49,56"
                  fill="#FFFFFF"
                  opacity="0.45"
                />
                {safeRank >= 10 && (
                  <path
                    d="M56 44 L58.5 53.5 L68 56 L58.5 58.5 L56 68 L53.5 58.5 L44 56 L53.5 53.5 Z"
                    fill="#FFFFFF"
                    opacity="0.88"
                  />
                )}
              </g>
            )}
          </g>
        )}

        {/* Crown Center Jewel (Rank 10+) */}
        {safeRank >= 10 && (
          <circle
            cx="56"
            cy={safeRank >= 15 ? 25 : 27}
            r="3.4"
            fill={safeRank === 20 ? '#EC4899' : '#FFFFFF'}
            stroke={spec.primary}
            strokeWidth="1.2"
          />
        )}
      </g>

      {/* Twinkling Star Sparks (Rank 4+) */}
      {hasSparkles && (
        <>
          <path
            d="M16 20 L18 14 L20 20 L26 22 L20 24 L18 30 L16 24 L10 22 Z"
            fill={safeRank >= 15 ? '#FFFFFF' : spec.accent}
            className="ms-twinkle"
          />
          {safeRank >= 8 && (
            <path
              d="M94 18 L95.5 13 L97 18 L102 19.5 L97 21 L95.5 26 L94 21 L89 19.5 Z"
              fill={spec.accent}
              className="ms-twinkle"
            />
          )}
          {safeRank >= 15 && (
            <path
              d="M92 86 L93.5 81 L95 86 L100 87.5 L95 89 L93.5 94 L92 89 L87 87.5 Z"
              fill="#FEF08A"
              className="ms-twinkle"
            />
          )}
        </>
      )}
    </svg>
  );
}

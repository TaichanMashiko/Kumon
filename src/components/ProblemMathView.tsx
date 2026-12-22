import { MarkdownMath } from './MarkdownMath';

export interface HissanStepMeta {
  stage: string;
  category: string;
  title: string;
  explanation: string;
}

/**
 * 小学校の筆算ステップ（2けた・3けた・4けたの加減乗除、小数の筆算）かを判定する
 */
export function isHissanStepSpec(spec: HissanStepMeta): boolean {
  if (!spec.stage.startsWith('小学校')) return false;
  return (
    spec.title.includes('筆算') ||
    spec.category.includes('筆算') ||
    spec.explanation.includes('筆算') ||
    spec.explanation.includes('たてにそろえ')
  );
}

interface BinaryHissanParsed {
  kind: 'binary';
  opSymbol: '+' | '−' | '×';
  topCells: string[];
  bottomCells: string[];
  colWidths: string[];
  ariaLabel: string;
}

interface DivisionHissanParsed {
  kind: 'division';
  divisor: string;
  dividend: string;
  note: string;
  ariaLabel: string;
}

type HissanParsed = BinaryHissanParsed | DivisionHissanParsed;

function parseHissanExpression(raw: string): HissanParsed | null {
  const trimmed = raw.trim();

  // 1. Binary arithmetic: $a + b$, $a - b$, $a \times b$
  const binMatch = trimmed.match(
    /^\$(\d+(?:\.\d+)?)\s*([+\-]|\\times)\s*(\d+(?:\.\d+)?)\$$/
  );
  if (binMatch) {
    const top = binMatch[1];
    const opRaw = binMatch[2];
    const bottom = binMatch[3];
    const opSymbol: '+' | '−' | '×' =
      opRaw === '+' ? '+' : opRaw === '-' ? '−' : '×';

    let topCells: string[] = [];
    let bottomCells: string[] = [];

    // 小数のたし算・ひき算は小数点の位置をたてにそろえる
    if ((opRaw === '+' || opRaw === '-') && (top.includes('.') || bottom.includes('.'))) {
      const [tInt, tFrac = ''] = top.split('.');
      const [bInt, bFrac = ''] = bottom.split('.');
      const maxInt = Math.max(tInt.length, bInt.length);
      const maxFrac = Math.max(tFrac.length, bFrac.length);

      for (let i = 0; i < maxInt - tInt.length; i += 1) topCells.push('');
      for (const ch of tInt) topCells.push(ch);
      if (maxFrac > 0) topCells.push(tFrac.length > 0 ? '.' : '');
      for (const ch of tFrac) topCells.push(ch);
      for (let i = 0; i < maxFrac - tFrac.length; i += 1) topCells.push('');

      for (let i = 0; i < maxInt - bInt.length; i += 1) bottomCells.push('');
      for (const ch of bInt) bottomCells.push(ch);
      if (maxFrac > 0) bottomCells.push(bFrac.length > 0 ? '.' : '');
      for (const ch of bFrac) bottomCells.push(ch);
      for (let i = 0; i < maxFrac - bFrac.length; i += 1) bottomCells.push('');
    } else {
      // 整数またはかけ算の筆算は右揃えで各位をたてにそろえる
      const maxLen = Math.max(top.length, bottom.length);
      topCells = [
        ...Array<string>(maxLen - top.length).fill(''),
        ...top.split(''),
      ];
      bottomCells = [
        ...Array<string>(maxLen - bottom.length).fill(''),
        ...bottom.split(''),
      ];
    }

    const colWidths = topCells.map((tCh, idx) =>
      tCh === '.' || bottomCells[idx] === '.' ? '0.45em' : '0.88em'
    );

    return {
      kind: 'binary',
      opSymbol,
      topCells,
      bottomCells,
      colWidths,
      ariaLabel: `${top} ${opSymbol} ${bottom}`,
    };
  }

  // 2. Division arithmetic: $a \div b$ or $a \div b$ （あまりも求める）
  const divMatch = trimmed.match(
    /^\$(\d+(?:\.\d+)?)\s*\\div\s*(\d+(?:\.\d+)?)\$(?:\s*(（[^）]+）))?$/
  );
  if (divMatch) {
    const dividend = divMatch[1];
    const divisor = divMatch[2];
    const note = divMatch[3]?.trim() ?? '';
    return {
      kind: 'division',
      divisor,
      dividend,
      note,
      ariaLabel: `${dividend} ÷ ${divisor}${note ? ` ${note}` : ''}`,
    };
  }

  return null;
}

interface ProblemMathViewProps {
  content: string;
  verticalHissan?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * 問題文を表示するコンポーネント。
 * 筆算ステップかつ verticalHissan=true の場合は、位をたてにそろえた縦書き筆算形式で描画し、
 * 文章題・虫食い（□）問題などは自動的に通常の MarkdownMath へフォールバックする。
 */
export function ProblemMathView({
  content,
  verticalHissan = false,
  size = 'md',
}: ProblemMathViewProps) {
  const parsed = verticalHissan ? parseHissanExpression(content) : null;

  if (!parsed) {
    return <MarkdownMath content={content} />;
  }

  const sizeClass =
    size === 'lg'
      ? 'text-2xl sm:text-3xl'
      : size === 'sm'
        ? 'text-[15px]'
        : 'text-[17px]';

  if (parsed.kind === 'binary') {
    const gridTemplateColumns = `1.15em ${parsed.colWidths.join(' ')}`;
    return (
      <div
        className={`inline-block select-text font-mono tabular-nums font-semibold leading-snug text-slate-950 ${sizeClass}`}
        aria-label={parsed.ariaLabel}
      >
        <div
          className="grid items-center justify-items-center gap-y-0.5 pb-1"
          style={{ gridTemplateColumns }}
        >
          {/* 1段目（ひかれる数・たされる数・かけられる数） */}
          <span aria-hidden="true" />
          {parsed.topCells.map((ch, idx) => (
            <span key={`t-${idx}`} className="text-center">
              {ch}
            </span>
          ))}

          {/* 2段目（演算記号 ＋ ひく数・たす数・かける数） */}
          <span className="pr-1 text-center font-bold text-slate-800">
            {parsed.opSymbol}
          </span>
          {parsed.bottomCells.map((ch, idx) => (
            <span key={`b-${idx}`} className="text-center">
              {ch}
            </span>
          ))}
        </div>
        <div className="border-t-2 border-slate-800 pt-0.5" />
      </div>
    );
  }

  return (
    <div
      className="inline-flex flex-col items-start"
      aria-label={parsed.ariaLabel}
    >
      <div
        className={`inline-flex items-stretch font-mono tabular-nums font-semibold leading-none tracking-[0.08em] text-slate-950 ${sizeClass}`}
      >
        <span className="flex items-center pr-1.5 pt-0.5">{parsed.divisor}</span>
        <span className="inline-flex items-center rounded-tl-[8px] border-l-2 border-t-2 border-slate-800 px-2 py-1">
          {parsed.dividend}
        </span>
      </div>
      {parsed.note && (
        <span className="mt-1 text-[11px] font-medium text-slate-600">
          {parsed.note}
        </span>
      )}
    </div>
  );
}

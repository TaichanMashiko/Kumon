import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';

interface MarkdownMathProps {
  content: string;
}

type ContentSegment =
  | { type: 'markdown'; value: string }
  | { type: 'svg'; value: string };

function sanitizeHtmlMarkdown(raw: string): string {
  return raw
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
}

function sanitizeSvg(rawSvg: string): string {
  let cleaned = rawSvg
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<foreignObject[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<(?:iframe|object|embed|link|meta)[^>]*>[\s\S]*?<\/(?:iframe|object|embed|link|meta)>/gi, '')
    .replace(/<(?:iframe|object|embed|link|meta)[^>]*\/?>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/\s(?:xlink:)?href\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*')/gi, '')
    .replace(/\ssrc\s*=\s*(?:"\s*(?:javascript|vbscript|data):[^"]*"|'\s*(?:javascript|vbscript|data):[^']*')/gi, '');

  // xmlns が省略されている場合は補完して確実にSVG名前空間で描画させる
  if (!/\bxmlns\s*=/.test(cleaned)) {
    cleaned = cleaned.replace(/<svg\b/i, '<svg xmlns="http://www.w3.org/2000/svg"');
  }

  return cleaned.trim();
}

/**
 * Markdown中の <svg>...</svg> ブロック（コードフェンスで囲まれたものや途中に空行を含むものも含む）を
 * 安全に分離する。これにより、CommonMarkが空行でHTMLブロックを強制終了して図が崩れる問題と、
 * rehype-katexがSVG内の文字に干渉する問題を完全に防ぐ。
 */
function splitMarkdownAndSvg(raw: string): ContentSegment[] {
  // ```svg / ```xml / ```html で囲まれた単独の <svg>...</svg> を展開する
  const unwrapped = raw.replace(
    /```(?:svg|xml|html)?\s*\r?\n\s*(<svg\b[\s\S]*?<\/svg>)\s*\r?\n```/gi,
    '\n$1\n'
  );

  const segments: ContentSegment[] = [];
  const svgRegex = /<svg\b[\s\S]*?<\/svg>/gi;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = svgRegex.exec(unwrapped)) !== null) {
    if (match.index > lastIndex) {
      const mdPart = unwrapped.slice(lastIndex, match.index);
      if (mdPart.trim()) {
        segments.push({ type: 'markdown', value: mdPart });
      }
    }
    segments.push({ type: 'svg', value: sanitizeSvg(match[0]) });
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < unwrapped.length) {
    const tail = unwrapped.slice(lastIndex);
    if (tail.trim() || segments.length === 0) {
      segments.push({ type: 'markdown', value: tail });
    }
  }

  return segments;
}

export function MarkdownMath({ content }: MarkdownMathProps) {
  const segments = splitMarkdownAndSvg(content || '');

  return (
    <div className="math-markdown">
      {segments.map((seg, idx) =>
        seg.type === 'svg' ? (
          <div
            key={`svg-${idx}`}
            className="math-diagram"
            // eslint-disable-next-line react/no-danger
            dangerouslySetInnerHTML={{ __html: seg.value }}
          />
        ) : (
          <ReactMarkdown
            key={`md-${idx}`}
            remarkPlugins={[remarkGfm, remarkMath]}
            rehypePlugins={[rehypeRaw, rehypeKatex]}
          >
            {sanitizeHtmlMarkdown(seg.value)}
          </ReactMarkdown>
        )
      )}
    </div>
  );
}

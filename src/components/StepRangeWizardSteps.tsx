import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALL_MICRO_STEPS,
  MICRO_STEPS_BY_STAGE,
  STAGE_GROUPS,
  type StageGroup,
} from '../lib/contentLoader';
import { getPrimeStepIndex } from '../lib/primeSearch';

export type WizardAccent = 'teal' | 'indigo';

const HIGH_SCHOOL_STAGES: StageGroup[] = [
  '高校 数学Ⅰ',
  '高校 数学A',
  '高校 数学Ⅱ',
  '高校 数学B',
  '高校 数学C',
  '高校 数学Ⅲ',
  '大学入試（茨城大・筑波大）',
];

const JUNIOR_HIGH_STAGES: StageGroup[] = ['中学校1年', '中学校2年', '中学校3年'];

const ELEMENTARY_STAGES: StageGroup[] = [
  '小学校1年',
  '小学校2年',
  '小学校3年',
  '小学校4年',
  '小学校5年',
  '小学校6年',
];

function getStageMeta(stage: StageGroup) {
  const list = MICRO_STEPS_BY_STAGE[stage] ?? [];
  if (list.length === 0) return { count: 0, startNum: 0, endNum: 0 };
  const startNum = ALL_MICRO_STEPS.findIndex((s) => s.id === list[0].id) + 1;
  const endNum = ALL_MICRO_STEPS.findIndex((s) => s.id === list[list.length - 1].id) + 1;
  return { count: list.length, startNum, endNum };
}

export function getShortStageLabel(stage: StageGroup): string {
  if (stage === '大学入試（茨城大・筑波大）') return '大学入試';
  return stage.replace(/^高校\s*/, '');
}

// =============================================================================
// Q2: どの教科を行いますか？（カードボタンで1タップ選択）
// =============================================================================
interface WizardSubjectPickerProps {
  accent?: WizardAccent;
  addedStages?: Set<StageGroup>;
  highlightStage?: StageGroup;
  onSelectSubject: (stage: StageGroup) => void;
}

export function WizardSubjectPicker({
  accent = 'teal',
  addedStages,
  highlightStage,
  onSelectSubject,
}: WizardSubjectPickerProps) {
  const isHighlightElementary = Boolean(
    highlightStage && ELEMENTARY_STAGES.includes(highlightStage)
  );
  const [showElementary, setShowElementary] = useState(isHighlightElementary);

  const isIndigo = accent === 'indigo';
  const cardHover = isIndigo
    ? 'hover:border-indigo-500 hover:bg-indigo-50/70'
    : 'hover:border-teal-600 hover:bg-teal-50/70';
  const badgeActive = isIndigo
    ? 'bg-indigo-600 text-white'
    : 'bg-teal-700 text-white';

  const renderCard = (stage: StageGroup, large = false) => {
    if (!STAGE_GROUPS.includes(stage)) return null;
    const meta = getStageMeta(stage);
    const isAdded = Boolean(addedStages?.has(stage));
    const isCurrent = highlightStage === stage;
    const shortName = getShortStageLabel(stage);

    return (
      <button
        key={stage}
        type="button"
        onClick={() => onSelectSubject(stage)}
        className={`group relative flex flex-col items-start justify-between rounded-2xl border-2 text-left transition ${
          large ? 'p-4' : 'px-3.5 py-3'
        } ${
          isAdded
            ? isIndigo
              ? 'border-indigo-300 bg-indigo-50/50 hover:border-indigo-500'
              : 'border-teal-300 bg-teal-50/50 hover:border-teal-600'
            : `border-slate-200 bg-white ${cardHover}`
        }`}
      >
        <div className="flex w-full items-center justify-between gap-2">
          <span
            className={`font-black tracking-tight text-slate-900 ${
              large ? 'text-base' : 'text-sm'
            }`}
          >
            {shortName}
          </span>
          <div className="flex items-center gap-1">
            {isAdded && (
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${badgeActive}`}>
                選択済
              </span>
            )}
            {isCurrent && !isAdded && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-black text-amber-900">
                現在
              </span>
            )}
            <ArrowRight className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-slate-700" />
          </div>
        </div>
        <div className="mt-1.5 font-mono text-[11px] font-semibold text-slate-500">
          STEP {meta.startNum}〜{meta.endNum}（{meta.count} STEP）
        </div>
      </button>
    );
  };

  return (
    <div className="space-y-4">
      {/* 高校数学（最優先・大きい押しやすいカード） */}
      <div>
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-black text-slate-700">高校数学・大学入試</span>
          <span className="text-[11px] text-slate-400">タップして範囲選択へ</span>
        </div>
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {HIGH_SCHOOL_STAGES.map((st) => renderCard(st, true))}
        </div>
      </div>

      {/* 中学校 */}
      <div>
        <div className="mb-2 text-xs font-black text-slate-700">中学校の数学</div>
        <div className="grid grid-cols-3 gap-2">
          {JUNIOR_HIGH_STAGES.map((st) => renderCard(st, false))}
        </div>
      </div>

      {/* 小学校（折りたたみ） */}
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setShowElementary((v) => !v)}
          className="flex w-full items-center justify-between px-4 py-2.5 text-xs font-bold text-slate-700 hover:text-slate-900"
        >
          <span>小学校の算数（小1〜小6）から選ぶ</span>
          {showElementary ? (
            <ChevronDown className="h-4 w-4 text-slate-500" />
          ) : (
            <ChevronRight className="h-4 w-4 text-slate-500" />
          )}
        </button>
        {showElementary && (
          <div className="grid grid-cols-2 gap-2 border-t border-slate-200/80 p-3 sm:grid-cols-3">
            {ELEMENTARY_STAGES.map((st) => renderCard(st, false))}
          </div>
        )}
      </div>
    </div>
  );
}

// =============================================================================
// Q3: STEPいくつからいくつまで行いますか？（視覚的な2タップ範囲選択）
// =============================================================================
interface WizardRangePickerProps {
  stage: StageGroup;
  accent?: WizardAccent;
  completedSet?: Set<string>;
  testScopeIdSet?: Set<string>;
  onConfirmRange: (startStepId: string, endStepId: string, label: string) => void;
}

export function WizardRangePicker({
  stage,
  accent = 'teal',
  completedSet,
  testScopeIdSet,
  onConfirmRange,
}: WizardRangePickerProps) {
  const stageSteps = useMemo(() => {
    const list = MICRO_STEPS_BY_STAGE[stage] ?? [];
    return list.map((step) => ({
      step,
      globalIdx: ALL_MICRO_STEPS.findIndex((all) => all.id === step.id),
    }));
  }, [stage]);

  // PRIME番号で絞り込めるように stepId -> 検索文字列マップを作成
  const primeTextByStepId = useMemo(() => {
    const map = new Map<string, string>();
    for (const entry of getPrimeStepIndex()) {
      map.set(
        entry.stepId,
        `${entry.rangeLabel} ${entry.codes.join(' ')} ${entry.problemNumbers.join(' ')}`
      );
    }
    return map;
  }, []);

  const [startIdx, setStartIdx] = useState<number | null>(null);
  const [endIdx, setEndIdx] = useState<number | null>(null);
  const [filterText, setFilterText] = useState('');

  const filteredSteps = useMemo(() => {
    const q = filterText
      .replace(/[０-９]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .trim()
      .toLowerCase();
    if (!q) return stageSteps;
    return stageSteps.filter(({ step, globalIdx }) => {
      const primeInfo = (primeTextByStepId.get(step.id) || '').toLowerCase();
      const hay = `step${globalIdx + 1} s${globalIdx + 1} ${globalIdx + 1} ${step.category} ${step.title} ${primeInfo}`.toLowerCase();
      return hay.includes(q);
    });
  }, [stageSteps, filterText, primeTextByStepId]);

  // 単元（category）ごとに見出し付きでグループ化
  const groupedByCategory = useMemo(() => {
    const groups: Array<{
      category: string;
      items: typeof filteredSteps;
    }> = [];
    for (const item of filteredSteps) {
      const last = groups[groups.length - 1];
      if (last && last.category === item.step.category) {
        last.items.push(item);
      } else {
        groups.push({ category: item.step.category, items: [item] });
      }
    }
    return groups;
  }, [filteredSteps]);

  const handleStepClick = (globalIdx: number) => {
    if (startIdx === null || (startIdx !== null && endIdx !== null)) {
      // 1回目（または再選択）：開始STEPにセット
      setStartIdx(globalIdx);
      setEndIdx(null);
      return;
    }
    // 2回目：終了STEPにセット（上をクリックしても自動で昇順に入れ替え）
    if (globalIdx < startIdx) {
      setEndIdx(startIdx);
      setStartIdx(globalIdx);
    } else {
      setEndIdx(globalIdx);
    }
  };

  const handleSelectAllInStage = () => {
    if (stageSteps.length === 0) return;
    setStartIdx(stageSteps[0].globalIdx);
    setEndIdx(stageSteps[stageSteps.length - 1].globalIdx);
  };

  const handleSelectCategory = (items: typeof stageSteps) => {
    if (items.length === 0) return;
    setStartIdx(items[0].globalIdx);
    setEndIdx(items[items.length - 1].globalIdx);
  };

  const effectiveStartIdx = startIdx;
  const effectiveEndIdx = endIdx ?? startIdx;
  const selectedCount =
    effectiveStartIdx !== null && effectiveEndIdx !== null
      ? effectiveEndIdx - effectiveStartIdx + 1
      : 0;

  const startStep = effectiveStartIdx !== null ? ALL_MICRO_STEPS[effectiveStartIdx] : null;
  const endStep = effectiveEndIdx !== null ? ALL_MICRO_STEPS[effectiveEndIdx] : null;

  const isIndigo = accent === 'indigo';
  const primaryBg = isIndigo ? 'bg-indigo-600' : 'bg-teal-700';
  const primaryHover = isIndigo ? 'hover:bg-indigo-700' : 'hover:bg-teal-800';
  const rangeTint = isIndigo
    ? 'border-indigo-300 bg-indigo-50/80'
    : 'border-teal-300 bg-teal-50/80';
  const endpointTint = isIndigo
    ? 'border-indigo-600 bg-indigo-100/90 ring-1 ring-indigo-500/40'
    : 'border-teal-700 bg-teal-100/90 ring-1 ring-teal-600/40';

  const handleConfirm = () => {
    if (!startStep || !endStep) return;
    onConfirmRange(startStep.id, endStep.id, getShortStageLabel(stage));
  };

  return (
    <div className="flex flex-col gap-3">
      {/* 2ステップ案内バー（①開始 → ②終了） */}
      <div className="grid grid-cols-2 gap-2">
        <div
          className={`rounded-xl border-2 px-3 py-2.5 transition ${
            startIdx === null
              ? isIndigo
                ? 'border-indigo-600 bg-indigo-50/70'
                : 'border-teal-700 bg-teal-50/70'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-black text-slate-500">① 開始（ここから）</span>
            {startStep && (
              <button
                type="button"
                onClick={() => {
                  setStartIdx(null);
                  setEndIdx(null);
                }}
                className="text-[10px] font-bold text-slate-400 hover:text-rose-600"
              >
                選び直す
              </button>
            )}
          </div>
          {startStep && effectiveStartIdx !== null ? (
            <div className="mt-1 truncate text-xs font-black text-slate-900">
              <span className="mr-1 font-mono text-teal-800">STEP {effectiveStartIdx + 1}</span>
              {startStep.title}
            </div>
          ) : (
            <div
              className={`mt-1 text-xs font-black ${
                isIndigo ? 'text-indigo-700' : 'text-teal-800'
              }`}
            >
              下のリストから開始をタップ ↓
            </div>
          )}
        </div>

        <div
          className={`rounded-xl border-2 px-3 py-2.5 transition ${
            startIdx !== null && endIdx === null
              ? isIndigo
                ? 'border-indigo-600 bg-indigo-50/70'
                : 'border-teal-700 bg-teal-50/70'
              : 'border-slate-200 bg-white'
          }`}
        >
          <div className="text-[10px] font-black text-slate-500">② 終了（ここまで）</div>
          {endIdx !== null && endStep && effectiveEndIdx !== null ? (
            <div className="mt-1 truncate text-xs font-black text-slate-900">
              <span className="mr-1 font-mono text-teal-800">STEP {effectiveEndIdx + 1}</span>
              {endStep.title}
            </div>
          ) : startIdx !== null ? (
            <div
              className={`mt-1 text-xs font-black ${
                isIndigo ? 'text-indigo-700' : 'text-teal-800'
              }`}
            >
              終了ステップをタップ（1つだけならそのまま確定OK）
            </div>
          ) : (
            <div className="mt-1 text-xs font-semibold text-slate-400">
              開始を選ぶと指定できます
            </div>
          )}
        </div>
      </div>

      {/* 絞り込み検索＆教科すべて選択ショートカット */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="単元名・STEP番号・PRIME番号で絞り込み（例：二次関数、45）"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-8 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:border-teal-600 focus:bg-white focus:outline-none"
          />
          {filterText && (
            <button
              type="button"
              onClick={() => setFilterText('')}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-700"
              aria-label="絞り込みクリア"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleSelectAllInStage}
          className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 transition hover:border-teal-500 hover:bg-teal-50"
        >
          <Sparkles className="h-3.5 w-3.5 text-amber-500" />
          <span>{getShortStageLabel(stage)}をすべて選択（{stageSteps.length}）</span>
        </button>
      </div>

      {/* 単元別ステップ一覧（2タップ選択） */}
      <div className="max-h-[320px] space-y-3 overflow-y-auto rounded-2xl border border-slate-200 bg-slate-50/50 p-3">
        {groupedByCategory.length === 0 ? (
          <p className="py-8 text-center text-xs font-semibold text-slate-400">
            一致するステップが見つかりませんでした
          </p>
        ) : (
          groupedByCategory.map((group) => (
            <div key={group.category} className="space-y-1.5">
              <div className="sticky top-0 z-10 flex items-center justify-between rounded-lg bg-slate-200/90 px-2.5 py-1 backdrop-blur-xs">
                <span className="text-[11px] font-black text-slate-800">
                  {group.category}（{group.items.length} STEP）
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectCategory(group.items)}
                  className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-slate-700 shadow-2xs hover:bg-teal-700 hover:text-white"
                >
                  この単元まるごと選択
                </button>
              </div>

              <div className="space-y-1">
                {group.items.map(({ step, globalIdx }) => {
                  const isStart = effectiveStartIdx === globalIdx;
                  const isEnd =
                    endIdx !== null && effectiveEndIdx === globalIdx && !isStart;
                  const isInRange =
                    effectiveStartIdx !== null &&
                    effectiveEndIdx !== null &&
                    globalIdx >= effectiveStartIdx &&
                    globalIdx <= effectiveEndIdx;
                  const isCleared = Boolean(completedSet?.has(step.id));
                  const isTest = Boolean(testScopeIdSet?.has(step.id));

                  return (
                    <button
                      key={step.id}
                      type="button"
                      onClick={() => handleStepClick(globalIdx)}
                      className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                        isStart || isEnd
                          ? endpointTint
                          : isInRange
                          ? rangeTint
                          : isCleared
                          ? 'border-emerald-200/80 bg-emerald-50/50 hover:border-emerald-400'
                          : 'border-slate-200/80 bg-white hover:border-teal-400 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-6 min-w-[54px] shrink-0 items-center justify-center rounded-lg px-1.5 font-mono text-[11px] font-black ${
                          isStart || isEnd
                            ? `${primaryBg} text-white`
                            : isInRange
                            ? isIndigo
                              ? 'bg-indigo-200 text-indigo-950'
                              : 'bg-teal-200 text-teal-950'
                            : isCleared
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        S{globalIdx + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {step.title}
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        {isStart && (
                          <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black text-white ${primaryBg}`}>
                            {endIdx === null ? '開始' : 'ここから'}
                          </span>
                        )}
                        {isEnd && (
                          <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-black text-white ${primaryBg}`}>
                            ここまで
                          </span>
                        )}
                        {!isStart && !isEnd && isInRange && (
                          <Check
                            className={`h-3.5 w-3.5 ${
                              isIndigo ? 'text-indigo-700' : 'text-teal-700'
                            }`}
                          />
                        )}
                        {isTest && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-indigo-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                            <FlaskConical className="h-2.5 w-2.5" />
                            TEST
                          </span>
                        )}
                        {isCleared && (
                          <span className="inline-flex items-center gap-0.5 rounded bg-emerald-600 px-1.5 py-0.5 text-[9px] font-black text-white">
                            <CheckCircle2 className="h-2.5 w-2.5" />
                            済
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* 確定アクションバー */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
        <div className="text-xs font-bold text-slate-700">
          {selectedCount > 0 && effectiveStartIdx !== null && effectiveEndIdx !== null ? (
            <span>
              選択中：
              <strong className="font-mono text-slate-950">
                STEP {effectiveStartIdx + 1}
                {effectiveEndIdx !== effectiveStartIdx ? ` 〜 STEP ${effectiveEndIdx + 1}` : ''}
              </strong>
              <span className="ml-1.5 rounded-md bg-white px-2 py-0.5 font-mono text-[11px] font-black text-teal-800 ring-1 ring-slate-200">
                計 {selectedCount} STEP
              </span>
            </span>
          ) : (
            <span className="text-slate-500">開始と終了のステップをタップしてください</span>
          )}
        </div>

        <button
          type="button"
          disabled={selectedCount === 0}
          onClick={handleConfirm}
          className={`inline-flex items-center gap-1.5 rounded-xl px-5 py-2 text-xs font-black text-white shadow-xs transition disabled:opacity-40 ${primaryBg} ${primaryHover}`}
        >
          <span>この範囲で次へ</span>
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

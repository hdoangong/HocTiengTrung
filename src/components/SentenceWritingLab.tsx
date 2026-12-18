import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Compass,
  Delete,
  Eraser,
  Eye,
  EyeOff,
  HelpCircle,
  Keyboard,
  PenTool,
  Play,
  RotateCcw,
  Sparkles,
  Square,
  Volume2,
  XCircle,
} from 'lucide-react';
import { DialogueLine } from '../types/learning';
import { speakChinese } from '../utils/audio';
import {
  describeStrokeDirection,
  fetchHanziStrokeData,
  HanziStrokeData,
} from '../utils/hanziStrokes';
import { lookupPinyinCandidates, PinyinCandidate } from '../utils/pinyinIme';
import { HanziStrokeOverlay } from './HanziStrokeOverlay';
import { PinyinTypingGuide } from './PinyinTypingGuide';

interface SentenceWritingLabProps {
  lines: DialogueLine[];
  activeLineIndex: number;
  onSelectLineIndex: (index: number) => void;
  practicedChars: string[];
  speechSpeed: 'slow' | 'normal';
  onTogglePracticedChar: (char: string) => void;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  width: number;
}

const STROKE_PAUSE_MS = 320;
const STROKE_DRAW_MS = 820;
const STROKE_SETTLE_MS = 160;
const STROKE_TOTAL_MS = STROKE_PAUSE_MS + STROKE_DRAW_MS + STROKE_SETTLE_MS;

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function extractHanziChars(text: string): string[] {
  return text.match(/[\u4e00-\u9fff]/g) || [];
}

function normalizeSentenceForCheck(text: string): string {
  return (text.match(/[\u4e00-\u9fff]/g) || []).join('');
}

export const SentenceWritingLab: React.FC<SentenceWritingLabProps> = ({
  lines,
  activeLineIndex,
  onSelectLineIndex,
  practicedChars,
  speechSpeed,
  onTogglePracticedChar,
}) => {
  const safeLineIdx = Math.max(0, Math.min(activeLineIndex, lines.length - 1));
  const currentLine = lines[safeLineIdx];

  const sentenceChars = useMemo(
    () => (currentLine ? extractHanziChars(currentLine.hanzi) : []),
    [currentLine]
  );

  const [subMode, setSubMode] = useState<'brush' | 'dictation'>('brush');
  const [charIdx, setCharIdx] = useState(0);
  const [strokeData, setStrokeData] = useState<HanziStrokeData | null>(null);
  const [isLoadingStrokes, setIsLoadingStrokes] = useState(false);

  const [showGhost, setShowGhost] = useState(true);
  const [showStartDots, setShowStartDots] = useState(true);
  const [brushWidth, setBrushWidth] = useState<number>(10);
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  // Stroke animation state
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatedStep, setAnimatedStep] = useState<number>(-1);
  const [strokeProgress, setStrokeProgress] = useState<number>(0);

  // Dictation (full sentence typing) state
  const [typedText, setTypedText] = useState('');
  const [pinyinBuffer, setPinyinBuffer] = useState('');
  const [useBuiltInIme, setUseBuiltInIme] = useState(true);
  const [showTypingGuide, setShowTypingGuide] = useState(false);
  const [showDictationPinyin, setShowDictationPinyin] = useState(true);
  const [showDictationAnswer, setShowDictationAnswer] = useState(false);
  const [hasCheckedDictation, setHasCheckedDictation] = useState(false);

  const pinyinCandidates = useMemo(
    () => (useBuiltInIme ? lookupPinyinCandidates(pinyinBuffer, 10) : []),
    [pinyinBuffer, useBuiltInIme]
  );

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentStrokeRef = useRef<Point[] | null>(null);
  const rafRef = useRef<number | null>(null);

  const activeChar = sentenceChars[Math.min(charIdx, Math.max(0, sentenceChars.length - 1))] ?? '';

  const stopAnimation = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsAnimating(false);
    setAnimatedStep(-1);
    setStrokeProgress(0);
  };

  // Reset character selection & canvas when sentence changes
  useEffect(() => {
    stopAnimation();
    setCharIdx(0);
    setStrokes([]);
    setTypedText('');
    setPinyinBuffer('');
    setShowDictationAnswer(false);
    setHasCheckedDictation(false);
  }, [safeLineIdx, currentLine?.hanzi]);

  // Fetch stroke data for active character
  useEffect(() => {
    if (!activeChar) {
      setStrokeData(null);
      return;
    }
    let cancelled = false;
    setIsLoadingStrokes(true);
    fetchHanziStrokeData(activeChar).then((data) => {
      if (!cancelled) {
        setStrokeData(data);
        setIsLoadingStrokes(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [activeChar]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const redrawCanvas = (strokeList: Stroke[], activePoints?: Point[] | null) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.width / dpr;
    const height = canvas.height / dpr;
    ctx.clearRect(0, 0, width, height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#0F172A';

    const drawSingle = (pts: Point[], w: number) => {
      if (pts.length === 0) return;
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 1) {
        ctx.lineTo(pts[0].x + 0.1, pts[0].y + 0.1);
      } else {
        for (let i = 1; i < pts.length; i++) {
          ctx.lineTo(pts[i].x, pts[i].y);
        }
      }
      ctx.stroke();
    };

    strokeList.forEach((s) => drawSingle(s.points, s.width));
    if (activePoints && activePoints.length > 0) {
      drawSingle(activePoints, brushWidth);
    }
  };

  useEffect(() => {
    if (subMode !== 'brush') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      redrawCanvas(strokes);
    };

    const raf = window.requestAnimationFrame(resize);
    window.addEventListener('resize', resize);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subMode, charIdx, safeLineIdx]);

  useEffect(() => {
    if (subMode === 'brush') {
      redrawCanvas(strokes);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, brushWidth, subMode]);

  if (!currentLine) return null;

  const handleSelectChar = (idx: number) => {
    stopAnimation();
    setCharIdx(idx);
    setStrokes([]);
  };

  const handleAnimateStrokes = () => {
    if (isAnimating) {
      stopAnimation();
      return;
    }
    if (!strokeData || strokeData.strokes.length === 0) return;

    stopAnimation();
    const totalCount = strokeData.strokes.length;
    setIsAnimating(true);
    setAnimatedStep(0);
    setStrokeProgress(-1);

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const stepOffset = Math.floor(elapsed / STROKE_TOTAL_MS);

      if (stepOffset >= totalCount) {
        if (elapsed - totalCount * STROKE_TOTAL_MS < 750) {
          setAnimatedStep(totalCount - 1);
          setStrokeProgress(1);
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          stopAnimation();
        }
        return;
      }

      const withinStroke = elapsed - stepOffset * STROKE_TOTAL_MS;
      setAnimatedStep(stepOffset);

      if (withinStroke < STROKE_PAUSE_MS) {
        setStrokeProgress(-1);
      } else if (withinStroke < STROKE_PAUSE_MS + STROKE_DRAW_MS) {
        const rawT = (withinStroke - STROKE_PAUSE_MS) / STROKE_DRAW_MS;
        setStrokeProgress(easeInOutQuad(rawT));
      } else {
        setStrokeProgress(1);
      }

      rafRef.current = window.requestAnimationFrame(tick);
    };

    rafRef.current = window.requestAnimationFrame(tick);
  };

  const getPointerPos = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isAnimating) stopAnimation();
    e.currentTarget.setPointerCapture(e.pointerId);
    const pos = getPointerPos(e);
    currentStrokeRef.current = [pos];
    redrawCanvas(strokes, currentStrokeRef.current);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current) return;
    const pos = getPointerPos(e);
    currentStrokeRef.current.push(pos);
    redrawCanvas(strokes, currentStrokeRef.current);
  };

  const handlePointerUp = () => {
    if (!currentStrokeRef.current) return;
    const finished = currentStrokeRef.current;
    currentStrokeRef.current = null;
    setStrokes((prev) => [...prev, { points: finished, width: brushWidth }]);
  };

  const strokeCount = strokeData?.strokes.length ?? 0;
  const canAnimate = strokeCount > 0;
  const isPracticed = activeChar ? practicedChars.includes(activeChar) : false;
  const currentStrokeDesc =
    isAnimating && strokeData && animatedStep >= 0 && animatedStep < strokeData.medians.length
      ? describeStrokeDirection(strokeData.medians[animatedStep])
      : null;

  // Dictation check
  const targetClean = normalizeSentenceForCheck(currentLine.hanzi);
  const typedClean = normalizeSentenceForCheck(typedText);
  const isExactMatch = typedClean.length > 0 && typedClean === targetClean;

  return (
    <div className="space-y-6">
      {/* Sentence Selector & Prompt Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center justify-center px-2.5 py-1 text-xs font-bold rounded-lg bg-red-50 text-[#C82829] font-mono">
              Câu {safeLineIdx + 1} / {lines.length}
            </span>
            <span className="text-xs font-semibold text-slate-600">
              {currentLine.speaker}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onSelectLineIndex(Math.max(0, safeLineIdx - 1))}
              disabled={safeLineIdx === 0}
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Câu trước</span>
            </button>
            <button
              type="button"
              onClick={() => onSelectLineIndex(Math.min(lines.length - 1, safeLineIdx + 1))}
              disabled={safeLineIdx === lines.length - 1}
              className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Câu tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Full Sentence Overview */}
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 min-w-0">
            {subMode === 'brush' || showDictationAnswer ? (
              <p className="font-hanzi text-2xl sm:text-3xl font-bold text-slate-900 leading-snug">
                {currentLine.hanzi}
              </p>
            ) : (
              <p className="text-sm font-semibold text-slate-500 italic">
                (Đã ẩn chữ Hán để bạn tự nhớ và viết lại câu bên dưới)
              </p>
            )}

            {(subMode === 'brush' || showDictationPinyin || showDictationAnswer) && (
              <p className="font-mono text-sm text-[#C82829] font-medium">
                {currentLine.pinyin}
              </p>
            )}
            <p className="text-sm text-slate-700">{currentLine.vietnamese}</p>
          </div>

          <button
            type="button"
            onClick={() =>
              speakChinese(currentLine.hanzi, speechSpeed, undefined, {
                fallbackPinyin: currentLine.pinyin,
              })
            }
            className="inline-flex items-center justify-center gap-1.5 h-10 px-4 text-xs font-bold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-center shadow-xs"
          >
            <Volume2 className="w-4 h-4" />
            <span>Nghe cả câu</span>
          </button>
        </div>

        {/* Sub-mode Toggle: Trace Each Char vs Write/Type Full Sentence */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
          <button
            type="button"
            onClick={() => {
              setSubMode('brush');
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              subMode === 'brush'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3.5 h-3.5 text-[#C82829]" />
            <span>Tập viết từng chữ trong câu</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopAnimation();
              setSubMode('dictation');
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              subMode === 'dictation'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Keyboard className="w-3.5 h-3.5 text-[#C82829]" />
            <span>Viết / Gõ lại cả câu</span>
          </button>
        </div>
      </div>

      {/* MODE 1: STROKE-BY-STROKE CHARACTER PRACTICE FOR EVERY CHARACTER IN THE SENTENCE */}
      {subMode === 'brush' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-xs">
          {/* Sentence Character Sequence Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Chọn từng chữ trong câu để tập viết ({sentenceChars.length} chữ):
              </span>
              <span className="font-mono text-slate-500">
                Chữ {charIdx + 1}/{sentenceChars.length}
              </span>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1.5 pt-0.5">
              {sentenceChars.map((ch, idx) => {
                const active = idx === charIdx;
                const done = practicedChars.includes(ch);
                return (
                  <button
                    key={`${ch}-${idx}`}
                    type="button"
                    onClick={() => handleSelectChar(idx)}
                    className={`relative flex flex-col items-center justify-center min-w-[48px] h-14 px-2.5 rounded-xl border transition-all cursor-pointer shrink-0 ${
                      active
                        ? 'border-[#C82829] bg-red-50/80 ring-2 ring-[#C82829] text-[#C82829]'
                        : 'border-slate-200 bg-white hover:border-slate-300 text-slate-800'
                    }`}
                  >
                    {done && (
                      <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                    <span className="font-hanzi text-2xl font-bold leading-none">{ch}</span>
                    <span className="text-[10px] font-mono text-slate-400 mt-0.5">
                      {idx + 1}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Canvas Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleAnimateStrokes}
                disabled={isLoadingStrokes || !canAnimate}
                className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-bold rounded-xl transition-colors cursor-pointer disabled:opacity-50 ${
                  isAnimating
                    ? 'bg-slate-900 text-white hover:bg-slate-800'
                    : 'bg-[#C82829] text-white hover:bg-[#AD1F20]'
                }`}
              >
                {isAnimating ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>
                      Dừng ({animatedStep + 1}/{strokeCount})
                    </span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>
                      {isLoadingStrokes
                        ? 'Đang tải...'
                        : `Hướng dẫn viết (${strokeCount} nét)`}
                    </span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setShowStartDots((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold rounded-xl border transition-colors cursor-pointer ${
                  showStartDots
                    ? 'bg-red-50 border-red-200 text-[#C82829]'
                    : 'bg-slate-100 border-transparent text-slate-700 hover:bg-slate-200'
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Điểm đặt bút</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGhost((prev) => !prev)}
                className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                {showGhost ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showGhost ? 'Ẩn chữ mờ' : 'Hiện chữ mờ'}</span>
              </button>

              <button
                type="button"
                onClick={() => speakChinese(activeChar, speechSpeed)}
                className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5 text-[#C82829]" />
                <span>Đọc &ldquo;{activeChar}&rdquo;</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => activeChar && onTogglePracticedChar(activeChar)}
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-bold rounded-xl transition-colors cursor-pointer ${
                isPracticed
                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                  : 'bg-slate-900 text-white hover:bg-slate-800'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
              <span>{isPracticed ? `Đã luyện "${activeChar}"` : `Đánh dấu "${activeChar}"`}</span>
            </button>
          </div>

          {/* Active Stroke Description */}
          {currentStrokeDesc && (
            <div className="px-3.5 py-2 bg-red-50 border border-red-200 rounded-xl text-xs font-medium text-[#C82829] flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#C82829] text-white font-mono text-[11px] font-bold shrink-0">
                {animatedStep + 1}
              </span>
              <span>{currentStrokeDesc}</span>
            </div>
          )}

          {/* Mi Zi Ge Writing Square */}
          <div className="relative w-full aspect-square max-w-[360px] mx-auto bg-[#FFFDFB] border-2 border-[#C82829]/45 rounded-2xl overflow-hidden select-none shadow-inner">
            <svg
              viewBox="0 0 100 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
              aria-hidden="true"
            >
              <line x1="50" y1="0" x2="50" y2="100" stroke="#C82829" strokeOpacity="0.22" strokeWidth="0.6" strokeDasharray="2 2" />
              <line x1="0" y1="50" x2="100" y2="50" stroke="#C82829" strokeOpacity="0.22" strokeWidth="0.6" strokeDasharray="2 2" />
              <line x1="0" y1="0" x2="100" y2="100" stroke="#C82829" strokeOpacity="0.16" strokeWidth="0.5" strokeDasharray="2 2" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="#C82829" strokeOpacity="0.16" strokeWidth="0.5" strokeDasharray="2 2" />
            </svg>

            <HanziStrokeOverlay
              char={activeChar}
              strokeData={strokeData}
              showGhost={showGhost}
              showStartDots={showStartDots}
              isAnimating={isAnimating}
              activeStrokeIdx={animatedStep}
              strokeProgress={strokeProgress}
            />

            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative z-20 w-full h-full touch-none cursor-crosshair"
            />
          </div>

          {/* Bottom Controls: Brush Size, Undo, Clear, Next Char */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {[
                { label: 'Mảnh', size: 6 },
                { label: 'Vừa', size: 10 },
                { label: 'Đậm', size: 15 },
              ].map((b) => (
                <button
                  key={b.size}
                  type="button"
                  onClick={() => setBrushWidth(b.size)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                    brushWidth === b.size
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setStrokes((prev) => prev.slice(0, -1))}
                disabled={strokes.length === 0}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tác</span>
              </button>
              <button
                type="button"
                onClick={() => setStrokes([])}
                disabled={strokes.length === 0}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Xóa</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (charIdx < sentenceChars.length - 1) {
                    handleSelectChar(charIdx + 1);
                  } else if (safeLineIdx < lines.length - 1) {
                    onSelectLineIndex(safeLineIdx + 1);
                  }
                }}
                disabled={charIdx >= sentenceChars.length - 1 && safeLineIdx >= lines.length - 1}
                className="inline-flex items-center gap-1 h-9 px-3.5 text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-40 rounded-xl transition-colors cursor-pointer"
              >
                <span>
                  {charIdx < sentenceChars.length - 1 ? 'Chữ tiếp theo' : 'Sang câu tiếp'}
                </span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODE 2: FULL SENTENCE DICTATION / RECALL WRITING */}
      {subMode === 'dictation' && (
        <div className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Gõ Pinyin để ghép lại câu tiếng Trung
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowTypingGuide((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  showTypingGuide
                    ? 'bg-[#C82829] text-white border-[#C82829]'
                    : 'bg-red-50 text-[#C82829] border-red-200 hover:bg-red-100'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{showTypingGuide ? 'Ẩn hướng dẫn gõ' : 'Hướng dẫn gõ Pinyin'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDictationPinyin((prev) => !prev)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  showDictationPinyin
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {showDictationPinyin ? 'Ẩn Pinyin gợi ý' : 'Hiện Pinyin gợi ý'}
              </button>

              <button
                type="button"
                onClick={() => setShowDictationAnswer((prev) => !prev)}
                className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer"
              >
                {showDictationAnswer ? 'Ẩn đáp án' : 'Xem đáp án mẫu'}
              </button>
            </div>
          </div>

          {/* Collapsible Step-by-Step Pinyin Typing Guide */}
          {showTypingGuide && <PinyinTypingGuide />}

          {/* IME Mode Switcher */}
          <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3">
            <div className="flex items-center gap-2 text-xs text-slate-700">
              <Sparkles className="w-4 h-4 text-[#C82829] shrink-0" />
              <span>
                {useBuiltInIme
                  ? 'Đang bật Bộ gõ Pinyin tích hợp: gõ chữ thường không dấu (vd: nihao) rồi chọn chữ Hán.'
                  : 'Đang dùng bàn phím tiếng Trung cài sẵn trên máy của bạn.'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setUseBuiltInIme((prev) => !prev);
                setPinyinBuffer('');
              }}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-white border border-slate-300 hover:border-slate-400 text-slate-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              {useBuiltInIme ? 'Đổi sang gõ trực tiếp' : 'Bật bộ gõ Pinyin'}
            </button>
          </div>

          {/* Built-in Pinyin Input & Candidate Selector */}
          {useBuiltInIme && (
            <div className="bg-red-50/40 border border-red-200/80 rounded-xl p-3.5 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                <label
                  htmlFor="pinyin-ime-input"
                  className="text-xs font-bold text-[#C82829] whitespace-nowrap"
                >
                  Bước 1 · Gõ Pinyin không dấu:
                </label>
                <div className="relative flex-1">
                  <input
                    id="pinyin-ime-input"
                    type="text"
                    value={pinyinBuffer}
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    onChange={(e) => {
                      const val = e.target.value;
                      // If user hits space when candidates exist, pick top candidate
                      if (val.endsWith(' ') && pinyinCandidates.length > 0) {
                        const top = pinyinCandidates[0];
                        setTypedText((prev) => prev + top.hanzi);
                        setPinyinBuffer('');
                        setHasCheckedDictation(false);
                        return;
                      }
                      setPinyinBuffer(val);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && pinyinCandidates.length > 0) {
                        e.preventDefault();
                        setTypedText((prev) => prev + pinyinCandidates[0].hanzi);
                        setPinyinBuffer('');
                        setHasCheckedDictation(false);
                      } else if (/^[1-9]$/.test(e.key)) {
                        const idx = Number(e.key) - 1;
                        if (pinyinCandidates[idx]) {
                          e.preventDefault();
                          setTypedText((prev) => prev + pinyinCandidates[idx].hanzi);
                          setPinyinBuffer('');
                          setHasCheckedDictation(false);
                        }
                      }
                    }}
                    placeholder="Ví dụ: nihao, qingwen, shenme, mingzi, lvcha..."
                    className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#C82829]"
                  />
                </div>
              </div>

              {/* Candidate Pills */}
              <div className="space-y-1.5">
                <div className="text-[11px] font-semibold text-slate-600">
                  Bước 2 · Chạm vào chữ Hán để chèn vào câu (hoặc bấm Space / phím số):
                </div>

                {pinyinBuffer.trim() ? (
                  pinyinCandidates.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {pinyinCandidates.map((cand: PinyinCandidate, idx: number) => (
                        <button
                          key={`${cand.hanzi}-${idx}`}
                          type="button"
                          onClick={() => {
                            setTypedText((prev) => prev + cand.hanzi);
                            setPinyinBuffer('');
                            setHasCheckedDictation(false);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-red-50 border border-slate-300 hover:border-[#C82829] rounded-xl transition-colors cursor-pointer shadow-2xs"
                        >
                          <span className="text-[10px] font-mono font-bold text-slate-400">
                            {idx + 1}.
                          </span>
                          <span className="font-hanzi text-lg font-bold text-slate-900">
                            {cand.hanzi}
                          </span>
                          <span className="text-[11px] font-mono text-[#C82829]">
                            {cand.pinyinDisplay}
                          </span>
                          {cand.meaning && (
                            <span className="text-[11px] text-slate-500 hidden sm:inline">
                              · {cand.meaning}
                            </span>
                          )}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic">
                      Chưa thấy chữ khớp &ldquo;{pinyinBuffer}&rdquo; — thử gõ từng âm tiết ngắn (vd: ni, hao, qing, wen) hoặc bấm Hướng dẫn gõ Pinyin ở trên.
                    </p>
                  )
                ) : (
                  <p className="text-xs text-slate-500">
                    Gợi ý thử gõ nhanh: <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-800">nihao</code>, <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-800">qingwen</code>, <code className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-slate-800">xiexie</code>.
                  </p>
                )}
              </div>

              {/* Chinese Punctuation & Backspace Helper Row */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-red-200/60">
                <div className="flex items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 mr-1">Dấu câu:</span>
                  {['，', '。', '！', '？'].map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => {
                        setTypedText((prev) => prev + p);
                        setHasCheckedDictation(false);
                      }}
                      className="w-8 h-8 flex items-center justify-center bg-white border border-slate-200 hover:border-slate-300 rounded-lg font-hanzi font-bold text-slate-800 text-sm cursor-pointer"
                    >
                      {p}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={typedText.length === 0}
                  onClick={() => {
                    setTypedText((prev) => Array.from(prev).slice(0, -1).join(''));
                    setHasCheckedDictation(false);
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-40 rounded-lg cursor-pointer"
                >
                  <Delete className="w-3.5 h-3.5" />
                  <span>Xóa 1 chữ</span>
                </button>
              </div>
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="sentence-answer-box" className="block text-xs font-semibold text-slate-700">
              Câu tiếng Trung bạn đang ghép / viết:
            </label>
            <textarea
              id="sentence-answer-box"
              rows={2}
              value={typedText}
              onChange={(e) => {
                setTypedText(e.target.value);
                setHasCheckedDictation(false);
              }}
              placeholder={
                useBuiltInIme
                  ? 'Các chữ Hán bạn chọn từ bộ gõ Pinyin ở trên sẽ xuất hiện tại đây...'
                  : 'Gõ câu chữ Hán bằng bàn phím tiếng Trung trên máy của bạn...'
              }
              className="w-full p-4 font-hanzi text-xl sm:text-2xl bg-slate-50 border border-slate-300 rounded-xl text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#C82829]"
            />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-slate-500">
                Hệ thống tự động bỏ qua dấu câu khi đối chiếu độ chính xác của chữ Hán.
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setTypedText('');
                    setPinyinBuffer('');
                    setHasCheckedDictation(false);
                  }}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  Nhập lại
                </button>
                <button
                  type="button"
                  onClick={() => setHasCheckedDictation(true)}
                  disabled={typedClean.length === 0}
                  className="px-4 py-2 text-xs font-bold text-white bg-[#C82829] hover:bg-[#AD1F20] disabled:opacity-45 rounded-xl transition-colors cursor-pointer"
                >
                  Kiểm tra câu
                </button>
              </div>
            </div>
          </div>

          {hasCheckedDictation && (
            <div
              className={`rounded-xl border p-4 space-y-3 ${
                isExactMatch
                  ? 'bg-emerald-50 border-emerald-200'
                  : 'bg-amber-50 border-amber-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {isExactMatch ? (
                  <>
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span className="text-sm font-bold text-emerald-900">
                      Chính xác tuyệt đối! Bạn đã viết đúng trọn vẹn câu hội thoại này.
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="w-5 h-5 text-amber-600 shrink-0" />
                    <span className="text-sm font-bold text-amber-900">
                      Chưa khớp hoàn toàn. Xem đối chiếu từng chữ bên dưới:
                    </span>
                  </>
                )}
              </div>

              {/* Character-by-character Comparison */}
              <div className="flex flex-wrap gap-1.5 pt-1">
                {Array.from(targetClean).map((expectedChar, i) => {
                  const userChar = typedClean[i];
                  const matched = userChar === expectedChar;
                  return (
                    <div
                      key={`${expectedChar}-${i}`}
                      className={`flex flex-col items-center px-2.5 py-1.5 rounded-lg border text-center min-w-[40px] ${
                        matched
                          ? 'bg-white border-emerald-300 text-emerald-800'
                          : 'bg-white border-red-300 text-[#C82829]'
                      }`}
                    >
                      <span className="font-hanzi text-lg font-bold leading-tight">
                        {expectedChar}
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 mt-0.5">
                        {matched ? '✓' : userChar ? `bạn: ${userChar}` : 'thiếu'}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Compass,
  Eraser,
  Eye,
  EyeOff,
  Play,
  RotateCcw,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { speakChinese } from '../utils/audio';
import {
  describeStrokeDirection,
  fetchHanziStrokeData,
  HanziStrokeData,
} from '../utils/hanziStrokes';
import { HanziStrokeOverlay } from './HanziStrokeOverlay';

export interface WritingTargetWord {
  hanzi: string;
  pinyin: string;
  meaning: string;
  hanViet?: string;
}

interface WritingPracticeModalProps {
  word: WritingTargetWord | null;
  practicedChars: string[];
  speechSpeed: 'slow' | 'normal';
  onTogglePracticed: (char: string) => void;
  onClose: () => void;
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
  const matches = text.match(/[\u4e00-\u9fff]/g);
  if (!matches || matches.length === 0) return [text.slice(0, 1)].filter(Boolean);
  return matches;
}

export const WritingPracticeModal: React.FC<WritingPracticeModalProps> = ({
  word,
  practicedChars,
  speechSpeed,
  onTogglePracticed,
  onClose,
}) => {
  const chars = useMemo(() => (word ? extractHanziChars(word.hanzi) : []), [word]);
  const [charIdx, setCharIdx] = useState(0);
  const [strokeData, setStrokeData] = useState<HanziStrokeData | null>(null);
  const [isLoadingStrokes, setIsLoadingStrokes] = useState(false);

  const [showGhost, setShowGhost] = useState(true);
  const [showStartDots, setShowStartDots] = useState(true);
  const [brushWidth, setBrushWidth] = useState<number>(10);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatedStep, setAnimatedStep] = useState<number>(-1);
  const [strokeProgress, setStrokeProgress] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentStrokeRef = useRef<Point[] | null>(null);
  const rafRef = useRef<number | null>(null);

  const activeChar = chars[Math.min(charIdx, Math.max(0, chars.length - 1))] ?? '';

  const stopAnimation = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsAnimating(false);
    setAnimatedStep(-1);
    setStrokeProgress(0);
  };

  useEffect(() => {
    stopAnimation();
    setCharIdx(0);
    setStrokes([]);
  }, [word]);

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
    if (!word) return;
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
  }, [word, charIdx]);

  useEffect(() => {
    redrawCanvas(strokes);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes, brushWidth]);

  if (!word) return null;

  const handleSelectCharIndex = (idx: number) => {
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

  const isPracticed = activeChar ? practicedChars.includes(activeChar) : false;
  const strokeCount = strokeData?.strokes.length ?? 0;
  const canAnimate = strokeCount > 0;
  const currentStrokeDesc =
    isAnimating && strokeData && animatedStep >= 0 && animatedStep < strokeData.medians.length
      ? describeStrokeDirection(strokeData.medians[animatedStep])
      : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Luyện viết từ ${word.hanzi}`}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
          <div className="space-y-1">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h3 className="font-hanzi text-2xl sm:text-3xl font-bold text-slate-900">
                {word.hanzi}
              </h3>
              <span className="font-mono text-sm font-semibold text-[#C82829]">
                {word.pinyin}
              </span>
              {word.hanViet && (
                <span className="text-xs text-slate-500">Hán-Việt: {word.hanViet}</span>
              )}
            </div>
            <p className="text-sm text-slate-600">{word.meaning}</p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                speakChinese(word.hanzi, speechSpeed, undefined, {
                  fallbackPinyin: word.pinyin,
                })
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Nghe từ</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng luyện viết"
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Character Selector Tabs for Multi-Character Words */}
        {chars.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 mr-1">Chọn từng chữ để tập viết:</span>
            {chars.map((ch, idx) => {
              const active = idx === charIdx;
              const done = practicedChars.includes(ch);
              return (
                <button
                  key={`${ch}-${idx}`}
                  type="button"
                  onClick={() => handleSelectCharIndex(idx)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm font-hanzi font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'border-[#C82829] bg-[#C82829]/5 text-[#C82829]'
                      : 'border-slate-200 bg-white text-slate-800 hover:border-slate-300'
                  }`}
                >
                  <span>{ch}</span>
                  {done && <Check className="w-3 h-3 text-emerald-600" />}
                </button>
              );
            })}
          </div>
        )}

        {/* Top Canvas Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleAnimateStrokes}
              disabled={isLoadingStrokes || !canAnimate}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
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
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              {showGhost ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showGhost ? 'Ẩn chữ mờ' : 'Hiện chữ mờ'}</span>
            </button>

            <button
              type="button"
              onClick={() => speakChinese(activeChar, speechSpeed)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Volume2 className="w-3.5 h-3.5" />
              <span>Đọc &ldquo;{activeChar}&rdquo;</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => activeChar && onTogglePracticed(activeChar)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
              isPracticed
                ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
            <span>{isPracticed ? `Đã luyện "${activeChar}"` : 'Đánh dấu đã luyện'}</span>
          </button>
        </div>

        {/* Active Stroke Step Hint */}
        {currentStrokeDesc && (
          <div className="px-3.5 py-2 bg-red-50 border border-red-200 rounded-xl text-xs font-medium text-[#C82829] flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-[#C82829] text-white font-mono text-[11px] font-bold shrink-0">
              {animatedStep + 1}
            </span>
            <span>{currentStrokeDesc}</span>
          </div>
        )}

        {/* Mi Zi Ge Writing Square */}
        <div className="relative w-full aspect-square max-w-[360px] mx-auto bg-[#FFFDFB] border-2 border-[#C82829]/45 rounded-xl overflow-hidden select-none">
          <svg
            viewBox="0 0 100 100"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <line
              x1="50"
              y1="0"
              x2="50"
              y2="100"
              stroke="#C82829"
              strokeOpacity="0.22"
              strokeWidth="0.6"
              strokeDasharray="2 2"
            />
            <line
              x1="0"
              y1="50"
              x2="100"
              y2="50"
              stroke="#C82829"
              strokeOpacity="0.22"
              strokeWidth="0.6"
              strokeDasharray="2 2"
            />
            <line
              x1="0"
              y1="0"
              x2="100"
              y2="100"
              stroke="#C82829"
              strokeOpacity="0.16"
              strokeWidth="0.5"
              strokeDasharray="2 2"
            />
            <line
              x1="100"
              y1="0"
              x2="0"
              y2="100"
              stroke="#C82829"
              strokeOpacity="0.16"
              strokeWidth="0.5"
              strokeDasharray="2 2"
            />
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

        {/* Guide Legend */}
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#C82829] text-white text-[9px] font-bold">
              1
            </span>
            <span>Điểm đặt bút &amp; hướng kéo nét</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
            <span>Đầu bút di chuyển từ đầu nét tới cuối nét</span>
          </span>
        </div>

        {/* Bottom Brush & Clear Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {[
              { label: 'Mảnh', size: 6 },
              { label: 'Vừa', size: 10 },
              { label: 'Đậm', size: 15 },
            ].map((b) => (
              <button
                key={b.size}
                type="button"
                onClick={() => setBrushWidth(b.size)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  brushWidth === b.size
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {b.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setStrokes((prev) => prev.slice(0, -1))}
              disabled={strokes.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Hoàn tác</span>
            </button>
            <button
              type="button"
              onClick={() => setStrokes([])}
              disabled={strokes.length === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-45 rounded-lg transition-colors cursor-pointer"
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Xóa bảng</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

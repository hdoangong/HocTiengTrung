import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Compass,
  Eraser,
  Eye,
  EyeOff,
  Grid,
  PenTool,
  Play,
  RotateCcw,
  Search,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import { WRITING_CHARS } from '../data/curriculum';
import { COURSE_51_LESSONS, COURSE_VOLUMES } from '../data/course51Lessons';
import { WritingChar } from '../types/learning';
import { speakChinese } from '../utils/audio';
import {
  describeStrokeDirection,
  fetchHanziStrokeData,
  HanziStrokeData,
} from '../utils/hanziStrokes';
import { HanziStrokeOverlay } from './HanziStrokeOverlay';

interface WritingStudioProps {
  practicedChars: string[];
  speechSpeed: 'slow' | 'normal';
  onTogglePracticed: (char: string) => void;
}

interface Point {
  x: number;
  y: number;
}

interface Stroke {
  points: Point[];
  width: number;
}

interface LessonCharItem {
  char: string;
  pinyin: string;
  hanViet: string;
  meaning: string;
  fromWord: string;
  isRich: boolean;
}

const STROKE_PAUSE_MS = 320;
const STROKE_DRAW_MS = 820;
const STROKE_SETTLE_MS = 160;
const STROKE_TOTAL_MS = STROKE_PAUSE_MS + STROKE_DRAW_MS + STROKE_SETTLE_MS;

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

export const WritingStudio: React.FC<WritingStudioProps> = ({
  practicedChars,
  speechSpeed,
  onTogglePracticed,
}) => {
  const [unitFilter, setUnitFilter] = useState<number | 'all'>('all');
  const [volumeFilter, setVolumeFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showVisualGrid, setShowVisualGrid] = useState(false);

  const [selectedChar, setSelectedChar] = useState<WritingChar>(WRITING_CHARS[3]); // '人' default
  const [strokeData, setStrokeData] = useState<HanziStrokeData | null>(null);
  const [isLoadingStrokes, setIsLoadingStrokes] = useState(false);

  const [showGhost, setShowGhost] = useState(true);
  const [showStartDots, setShowStartDots] = useState(true);
  const [brushWidth, setBrushWidth] = useState<number>(10);
  const [strokes, setStrokes] = useState<Stroke[]>([]);

  // Animation state
  const [isAnimating, setIsAnimating] = useState(false);
  const [animatedStep, setAnimatedStep] = useState<number>(-1);
  const [strokeProgress, setStrokeProgress] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const currentStrokeRef = useRef<Point[] | null>(null);
  const rafRef = useRef<number | null>(null);

  // Load stroke data from /api/hanzi-strokes whenever selectedChar.char changes
  useEffect(() => {
    let cancelled = false;
    setIsLoadingStrokes(true);
    fetchHanziStrokeData(selectedChar.char).then((data) => {
      if (!cancelled) {
        setStrokeData(data);
        setIsLoadingStrokes(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [selectedChar.char]);

  // Active lesson info
  const currentLessonInfo = useMemo(() => {
    if (unitFilter === 'all') return null;
    return COURSE_51_LESSONS.find((l) => l.id === unitFilter) || null;
  }, [unitFilter]);

  // Lessons available under volume filter
  const availableLessons = useMemo(() => {
    if (volumeFilter === 'all') return COURSE_51_LESSONS;
    return COURSE_51_LESSONS.filter((l) => l.volume === volumeFilter);
  }, [volumeFilter]);

  // Characters extracted for the current unit filter or foundational set
  const displayedCharList = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    if (unitFilter === 'all') {
      return WRITING_CHARS.filter((item) => {
        if (!q) return true;
        return (
          item.char.includes(q) ||
          item.pinyin.toLowerCase().includes(q) ||
          item.hanViet.toLowerCase().includes(q) ||
          item.meaning.toLowerCase().includes(q)
        );
      }).map((item) => ({
        char: item.char,
        pinyin: item.pinyin,
        hanViet: item.hanViet,
        meaning: item.meaning,
        fromWord: item.char,
        isRich: true,
      }));
    }

    const lesson = COURSE_51_LESSONS.find((l) => l.id === unitFilter);
    if (!lesson) return [];

    const list: LessonCharItem[] = [];
    const seen = new Set<string>();

    for (const v of lesson.vocab || []) {
      const chars = v.hanzi.match(/[\u4e00-\u9fff]/g) || [];
      for (const c of chars) {
        if (!seen.has(c)) {
          seen.add(c);
          const rich = WRITING_CHARS.find((w) => w.char === c);
          list.push({
            char: c,
            pinyin: rich?.pinyin || v.pinyin,
            hanViet: rich?.hanViet || v.hanViet,
            meaning: rich?.meaning || v.meaning,
            fromWord: v.hanzi,
            isRich: Boolean(rich),
          });
        }
      }
    }

    if (!q) return list;
    return list.filter(
      (item) =>
        item.char.includes(q) ||
        item.pinyin.toLowerCase().includes(q) ||
        item.hanViet.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        item.fromWord.includes(q)
    );
  }, [unitFilter, searchQuery]);

  // Dynamic stroke sequence descriptions (uses WRITING_CHARS if available, else inferred from medians)
  const effectiveStrokeCount = strokeData
    ? strokeData.strokes.length
    : selectedChar.strokeCount;

  const effectiveStrokeDescriptions = useMemo(() => {
    const richMatch = WRITING_CHARS.find((w) => w.char === selectedChar.char);
    if (richMatch && (!strokeData || richMatch.strokeSequence.length === strokeData.strokes.length)) {
      return richMatch.strokeSequence;
    }
    if (strokeData && strokeData.medians.length > 0) {
      return strokeData.medians.map((m) => describeStrokeDirection(m));
    }
    return selectedChar.strokeSequence;
  }, [selectedChar.char, selectedChar.strokeSequence, strokeData]);

  // Canvas Redraw Logic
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
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
      redrawCanvas(strokes);
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [strokes]);

  const getCanvasCoords = (e: React.PointerEvent<HTMLCanvasElement>): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (isAnimating) stopAnimation();
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    const pt = getCanvasCoords(e);
    if (!pt) return;
    currentStrokeRef.current = [pt];
    redrawCanvas(strokes, [pt]);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current) return;
    const pt = getCanvasCoords(e);
    if (!pt) return;
    currentStrokeRef.current.push(pt);
    redrawCanvas(strokes, currentStrokeRef.current);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!currentStrokeRef.current) return;
    const pts = currentStrokeRef.current;
    currentStrokeRef.current = null;
    try {
      (e.target as HTMLElement).releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }
    if (pts.length > 0) {
      const nextStrokes = [...strokes, { points: pts, width: brushWidth }];
      setStrokes(nextStrokes);
      redrawCanvas(nextStrokes);
    }
  };

  const handleUndo = () => {
    if (strokes.length === 0) return;
    const nextStrokes = strokes.slice(0, -1);
    setStrokes(nextStrokes);
    redrawCanvas(nextStrokes);
  };

  const handleClear = () => {
    setStrokes([]);
    redrawCanvas([]);
  };

  const stopAnimation = () => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    setIsAnimating(false);
    setAnimatedStep(-1);
    setStrokeProgress(0);
  };

  const playStrokesRange = (startIdx: number, endIdxInclusive: number) => {
    if (!strokeData || strokeData.strokes.length === 0) return;
    stopAnimation();

    const clampedStart = Math.max(0, startIdx);
    const clampedEnd = Math.min(strokeData.strokes.length - 1, endIdxInclusive);
    const totalCount = clampedEnd - clampedStart + 1;
    if (totalCount <= 0) return;

    setIsAnimating(true);
    setAnimatedStep(clampedStart);
    setStrokeProgress(-1);

    const startTime = performance.now();

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const stepOffset = Math.floor(elapsed / STROKE_TOTAL_MS);

      if (stepOffset >= totalCount) {
        // Hold briefly on final frame then finish
        if (elapsed - totalCount * STROKE_TOTAL_MS < 750) {
          setAnimatedStep(clampedEnd);
          setStrokeProgress(1);
          rafRef.current = window.requestAnimationFrame(tick);
        } else {
          stopAnimation();
        }
        return;
      }

      const currentStroke = clampedStart + stepOffset;
      const withinStroke = elapsed - stepOffset * STROKE_TOTAL_MS;

      setAnimatedStep(currentStroke);
      if (withinStroke < STROKE_PAUSE_MS) {
        setStrokeProgress(-1); // Highlight start point "Điểm đặt bút"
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

  const handleAnimateStrokes = () => {
    if (isAnimating) {
      stopAnimation();
      return;
    }
    if (!strokeData || strokeData.strokes.length === 0) return;
    playStrokesRange(0, strokeData.strokes.length - 1);
  };

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handleSelectCharItem = (item: LessonCharItem) => {
    stopAnimation();
    const rich = WRITING_CHARS.find((w) => w.char === item.char);
    if (rich) {
      setSelectedChar(rich);
    } else {
      setSelectedChar({
        char: item.char,
        pinyin: item.pinyin,
        hanViet: item.hanViet,
        meaning: item.fromWord ? `${item.meaning} (trong từ: ${item.fromWord})` : item.meaning,
        radical: '字',
        radicalMeaning: `Từ vựng Bài ${unitFilter === 'all' ? 1 : unitFilter}`,
        strokeCount: 0,
        strokeSequence: [],
        paths: [],
      });
    }
    setStrokes([]);
    redrawCanvas([]);
  };

  const handleUnitChange = (uId: number | 'all') => {
    stopAnimation();
    setUnitFilter(uId);
    if (uId !== 'all') {
      const lesson = COURSE_51_LESSONS.find((l) => l.id === uId);
      if (lesson) {
        setVolumeFilter(lesson.volume);
        const chars = lesson.vocab?.[0]?.hanzi?.match(/[\u4e00-\u9fff]/g);
        if (chars && chars.length > 0) {
          const firstC = chars[0];
          const rich = WRITING_CHARS.find((w) => w.char === firstC);
          if (rich) {
            setSelectedChar(rich);
          } else {
            const v = lesson.vocab[0];
            setSelectedChar({
              char: firstC,
              pinyin: v.pinyin,
              hanViet: v.hanViet,
              meaning: `${v.meaning} (trong từ: ${v.hanzi})`,
              radical: '字',
              radicalMeaning: `Từ vựng Bài ${lesson.id}`,
              strokeCount: 0,
              strokeSequence: [],
              paths: [],
            });
          }
        }
      }
    } else {
      setSelectedChar(WRITING_CHARS[3]);
    }
    setStrokes([]);
    redrawCanvas([]);
    setShowVisualGrid(false);
  };

  const handleGoPrevLesson = () => {
    if (unitFilter === 'all') {
      handleUnitChange(1);
    } else {
      handleUnitChange(Math.max(1, unitFilter - 1));
    }
  };

  const handleGoNextLesson = () => {
    if (unitFilter === 'all') {
      handleUnitChange(1);
    } else {
      handleUnitChange(Math.min(51, unitFilter + 1));
    }
  };

  const handleVolumeChange = (vol: 'all' | 1 | 2 | 3 | 4 | 5) => {
    setVolumeFilter(vol);
    setUnitFilter('all');
    setShowVisualGrid(true);
  };

  const isPracticed = practicedChars.includes(selectedChar.char);
  const canAnimate = Boolean(strokeData && strokeData.strokes.length > 0);

  return (
    <div className="space-y-8">
      {/* Page Title & Stats */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C82829] bg-red-50 border border-red-100 rounded-lg mb-2">
            <PenTool className="w-3.5 h-3.5" />
            <span>Tập viết chữ Hán Mễ Tự Cách (米字格)</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Bảng Luyện Viết Chữ Hán
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Hiển thị rõ điểm đặt bút (1, 2, 3...) và mô phỏng hướng đi từng nét từ đầu nét tới cuối nét cho toàn bộ 51 bài học.
          </p>
        </div>

        <div className="text-xs text-slate-500 tabular-nums shrink-0 font-medium">
          Đã luyện viết: <strong className="text-emerald-700 font-bold">{practicedChars.length}</strong> chữ Hán
        </div>
      </div>

      {/* MOBILE-FIRST LESSON SELECTOR CARD (Thẻ chọn bài học sổ xuống) */}
      <section
        aria-label="Thẻ chọn bài học tập viết"
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C82829]" />
            <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-800">
              Thẻ chọn bài học tập viết
            </h2>
          </div>

          <div className="text-xs text-slate-500 font-mono">
            {unitFilter === 'all' ? (
              <span className="text-[#C82829] font-semibold">20 chữ nền tảng HSK 1</span>
            ) : (
              <span className="text-[#C82829] font-semibold">
                Bài {unitFilter} / 51 · {displayedCharList.length} chữ Hán
              </span>
            )}
          </div>
        </div>

        {/* Primary Interactive Dropdown Control Block */}
        <div className="relative">
          <div className="flex items-center justify-between gap-3 p-3.5 sm:p-4 bg-slate-50 hover:bg-slate-100/80 border border-slate-300 hover:border-[#C82829] rounded-xl transition-all cursor-pointer">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#C82829] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                {unitFilter === 'all' ? '20' : unitFilter}
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {unitFilter === 'all'
                    ? '20 Chữ Hán cơ bản nét bút thuận (HSK 1)'
                    : `Bài ${unitFilter}: ${currentLessonInfo?.hanziTitle || ''} (${currentLessonInfo?.pinyinTitle || ''})`}
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {unitFilter === 'all'
                    ? 'Chạm để chọn bài học từ Bài 1 đến Bài 51 Giáo trình Hán ngữ'
                    : `${currentLessonInfo?.viTitle} · ${currentLessonInfo?.hskLevel} · ${displayedCharList.length} chữ để tập viết`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 text-slate-500">
              <span className="hidden sm:inline text-xs font-medium text-slate-600">Đổi bài</span>
              <ChevronDown className="w-5 h-5 text-slate-600" />
            </div>
          </div>

          <select
            id="writing-mobile-lesson-dropdown"
            aria-label="Chọn bài học để luyện viết chữ Hán"
            value={unitFilter}
            onChange={(e) => {
              const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
              handleUnitChange(val);
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
          >
            <option value="all">✍️ 20 Chữ Hán cơ bản bút thuận (HSK 1)</option>
            {COURSE_VOLUMES.map((vol) => (
              <optgroup key={vol.volume} label={`📁 ${vol.label} (${vol.range})`}>
                {COURSE_51_LESSONS.filter((l) => l.volume === vol.volume).map((l) => (
                  <option key={l.id} value={l.id}>
                    Bài {l.id}: {l.hanziTitle} ({l.pinyinTitle}) — {l.viTitle}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Thumb Navigation & Visual Grid Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          <button
            type="button"
            onClick={handleGoPrevLesson}
            disabled={unitFilter === 1}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-slate-600" />
            <span>Bài trước</span>
          </button>

          <button
            type="button"
            onClick={handleGoNextLesson}
            disabled={unitFilter === 51}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            <span>Bài tiếp</span>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>

          <button
            type="button"
            onClick={() => handleUnitChange('all')}
            className={`inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
              unitFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <span>20 chữ cơ bản</span>
          </button>

          <button
            type="button"
            onClick={() => setShowVisualGrid((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-colors cursor-pointer ${
              showVisualGrid
                ? 'bg-[#C82829] text-white'
                : 'border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>{showVisualGrid ? 'Đóng lưới' : 'Lưới 51 bài'}</span>
            {showVisualGrid ? (
              <ChevronUp className="w-3.5 h-3.5 ml-0.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
            )}
          </button>
        </div>

        {/* Expandable Visual Lesson Grid */}
        {showVisualGrid && (
          <div className="pt-3 border-t border-slate-200 space-y-4">
            <div className="flex items-center gap-1 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => handleVolumeChange('all')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                  volumeFilter === 'all'
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                Tất cả (51 bài)
              </button>
              {COURSE_VOLUMES.map((vol) => (
                <button
                  key={vol.volume}
                  type="button"
                  onClick={() => handleVolumeChange(vol.volume)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    volumeFilter === vol.volume
                      ? 'bg-[#C82829] text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {vol.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2 max-h-72 overflow-y-auto pr-1">
              {availableLessons.map((l) => {
                const isActive = unitFilter === l.id;
                return (
                  <button
                    key={l.id}
                    type="button"
                    onClick={() => handleUnitChange(l.id)}
                    className={`p-2.5 text-left rounded-xl border transition-all cursor-pointer ${
                      isActive
                        ? 'border-[#C82829] bg-red-50/70 ring-1 ring-[#C82829]'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
                      <span className="font-bold text-[#C82829]">Bài {l.id}</span>
                      <span>{l.hskLevel}</span>
                    </div>
                    <div className="font-hanzi font-bold text-slate-900 text-base mt-1 truncate">
                      {l.hanziTitle}
                    </div>
                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                      {l.viTitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Character Quick Selection Strip */}
        <div className="pt-3 border-t border-slate-100 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-700">
              Chọn chữ Hán ({displayedCharList.length} chữ):
            </span>
            <div className="relative w-40 sm:w-56">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm chữ..."
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C82829]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-2 pt-1">
            {displayedCharList.map((item) => {
              const active = item.char === selectedChar.char;
              const practiced = practicedChars.includes(item.char);
              return (
                <button
                  key={item.char}
                  type="button"
                  onClick={() => handleSelectCharItem(item)}
                  className={`relative flex flex-col items-center justify-center min-w-[54px] h-[64px] px-2.5 py-1.5 rounded-xl border transition-all cursor-pointer shrink-0 shadow-2xs ${
                    active
                      ? 'border-[#C82829] bg-red-50/80 ring-2 ring-[#C82829]'
                      : 'border-slate-200 hover:border-slate-300 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  {practiced && (
                    <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white" />
                  )}
                  <span className="font-hanzi text-2xl font-bold leading-tight">
                    {item.char}
                  </span>
                  <span className="font-mono text-[10px] text-[#C82829] font-medium leading-tight truncate max-w-[48px]">
                    {item.pinyin}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* TWO-ZONE WRITING STUDIO */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
        {/* Left Zone: Writing Canvas Stage */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-4 shadow-xs">
          {/* Top Canvas Action Buttons */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleAnimateStrokes}
              disabled={isLoadingStrokes || !canAnimate}
              className={`inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-xs disabled:opacity-50 disabled:cursor-not-allowed ${
                isAnimating
                  ? 'bg-slate-900 text-white hover:bg-slate-800'
                  : 'bg-[#C82829] text-white hover:bg-[#AD1F20]'
              }`}
            >
              {isAnimating ? (
                <>
                  <Square className="w-3.5 h-3.5 fill-current" />
                  <span>
                    Dừng ({animatedStep + 1}/{effectiveStrokeCount})
                  </span>
                </>
              ) : (
                <>
                  <Play className="w-3.5 h-3.5" />
                  <span>
                    {isLoadingStrokes
                      ? 'Đang tải nét...'
                      : `Hướng dẫn viết (${effectiveStrokeCount} nét)`}
                  </span>
                </>
              )}
            </button>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowStartDots((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap cursor-pointer ${
                  showStartDots
                    ? 'bg-red-50 border-red-200 text-[#C82829]'
                    : 'bg-slate-100 border-transparent text-slate-600 hover:bg-slate-200'
                }`}
                title="Hiển thị vị trí đặt bút 1, 2, 3... và hướng kéo nét"
              >
                <Compass className="w-3.5 h-3.5" />
                <span>Điểm đặt bút</span>
              </button>

              <button
                type="button"
                onClick={() => setShowGhost((prev) => !prev)}
                className="inline-flex items-center gap-1.5 h-10 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                {showGhost ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                <span>{showGhost ? 'Ẩn chữ mờ' : 'Hiện chữ mờ'}</span>
              </button>
            </div>
          </div>

          {/* Mi Zi Ge Grid + Stroke Start/End Guide + Interactive Canvas */}
          <div className="relative w-full aspect-square max-w-[400px] mx-auto bg-[#FFFDFB] border-2 border-[#C82829]/45 rounded-2xl overflow-hidden select-none shadow-inner">
            {/* Mi Zi Ge Grid SVG */}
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

            {/* Real Calligraphic Ghost, Numbered Start Points & Start-to-End Stroke Animation */}
            <HanziStrokeOverlay
              char={selectedChar.char}
              strokeData={strokeData}
              showGhost={showGhost}
              showStartDots={showStartDots}
              isAnimating={isAnimating}
              activeStrokeIdx={animatedStep}
              strokeProgress={strokeProgress}
            />

            {/* User Drawing Canvas */}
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
              <span>Điểm đặt bút &amp; mũi tên hướng kéo nét</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-amber-500 inline-block" />
              <span>Đầu bút chạy từ đầu nét tới cuối nét</span>
            </span>
          </div>

          {/* Canvas Bottom Toolbar */}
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

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleUndo}
                disabled={strokes.length === 0}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-40 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed shadow-2xs"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Hoàn tác</span>
              </button>
              <button
                type="button"
                onClick={handleClear}
                disabled={strokes.length === 0}
                className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 disabled:opacity-40 rounded-xl transition-colors cursor-pointer disabled:cursor-not-allowed shadow-2xs"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Xóa bảng</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Zone: Character Details & Interactive Stroke Sequence */}
        <div className="lg:col-span-6 space-y-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-center gap-4 sm:gap-5">
                <div className="w-20 h-20 flex items-center justify-center bg-slate-50 border border-slate-200 rounded-2xl font-hanzi text-5xl font-bold text-slate-900 shrink-0 shadow-2xs">
                  {selectedChar.char}
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-[#C82829]">
                    {selectedChar.pinyin}
                  </div>
                  <div className="text-base font-semibold text-slate-900 mt-0.5">
                    {selectedChar.meaning}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Hán-Việt: <span className="font-semibold text-slate-700">{selectedChar.hanViet}</span>
                    {effectiveStrokeCount > 0 && (
                      <>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums font-mono">{effectiveStrokeCount} nét</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    speakChinese(selectedChar.char, speechSpeed, undefined, {
                      fallbackPinyin: selectedChar.pinyin,
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-10 px-3.5 text-xs font-bold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                >
                  <Volume2 className="w-4 h-4 text-[#C82829]" />
                  <span>Nghe</span>
                </button>
                <button
                  type="button"
                  onClick={() => onTogglePracticed(selectedChar.char)}
                  className={`inline-flex items-center gap-1.5 h-10 px-4 text-xs font-bold rounded-xl transition-colors cursor-pointer shadow-xs ${
                    isPracticed
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : 'bg-slate-900 text-white hover:bg-slate-800'
                  }`}
                >
                  <Check className="w-4 h-4" />
                  <span>{isPracticed ? 'Đã luyện' : 'Đánh dấu'}</span>
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 pt-4 border-t border-slate-100">
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Bộ thủ / Nguồn gốc
                </div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-hanzi text-xl font-bold text-slate-900">
                    {selectedChar.radical}
                  </span>
                  <span className="text-xs sm:text-sm text-slate-700 font-medium">
                    {selectedChar.radicalMeaning}
                  </span>
                </div>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Quy tắc bút thuận
                </div>
                <div className="mt-1 text-xs sm:text-sm text-slate-700 leading-snug">
                  Ngang trước sổ sau, phẩy trước mác sau, trên trước dưới sau.
                </div>
              </div>
            </div>

            {/* Interactive Stroke Order List — Click any stroke to watch just that stroke */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Thứ tự các nét ({effectiveStrokeCount} nét)
                </h3>
                {canAnimate && (
                  <span className="text-[11px] text-slate-500">
                    Chạm từng nét để xem cách đặt bút
                  </span>
                )}
              </div>

              <ol className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 max-h-72 overflow-y-auto pr-1">
                {effectiveStrokeDescriptions.map((desc, idx) => {
                  const isCurrent = isAnimating && animatedStep === idx;
                  return (
                    <li key={idx}>
                      <button
                        type="button"
                        disabled={!canAnimate}
                        onClick={() => playStrokesRange(idx, idx)}
                        className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-default ${
                          isCurrent
                            ? 'bg-[#C82829]/8 border-[#C82829] text-slate-900 font-semibold ring-1 ring-[#C82829]'
                            : 'bg-white border-slate-200 hover:border-[#C82829]/60 hover:bg-red-50/30'
                        }`}
                      >
                        <span
                          className={`inline-flex items-center justify-center w-5 h-5 rounded-full font-mono text-[11px] font-bold tabular-nums shrink-0 ${
                            isCurrent
                              ? 'bg-[#C82829] text-white'
                              : 'bg-red-50 text-[#C82829]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <span className="truncate flex-1">{desc}</span>
                        {canAnimate && (
                          <Play className="w-3 h-3 text-slate-400 shrink-0" />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

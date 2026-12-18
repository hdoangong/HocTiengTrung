import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Delete,
  Eye,
  EyeOff,
  Keyboard,
  MessageSquare,
  PenTool,
  RotateCw,
  Search,
  Sparkles,
  Volume2,
  X,
  XCircle,
} from 'lucide-react';
import { ALL_COURSE_VOCABULARY, COURSE_51_LESSONS, COURSE_VOLUMES } from '../data/course51Lessons';
import { DIALOGUES } from '../data/curriculum';
import { speakChinese } from '../utils/audio';
import {
  applyToneToSyllable,
  convertToneNumbersInPinyin,
  normalizePinyinForCompare,
  stripToneMarks,
  tokenizePinyinWords,
  TONE_VOWEL_GROUPS,
} from '../utils/pinyinTones';

interface PinyinOnlyStudioProps {
  speechSpeed: 'slow' | 'normal';
  onChangeSpeed: (speed: 'slow' | 'normal') => void;
}

interface PinyinPracticeItem {
  id: string;
  unitId: number;
  kind: 'word' | 'sentence';
  pinyin: string;
  hanViet?: string;
  meaning: string;
  examplePinyin?: string;
  exampleVi?: string;
  /** Used strictly under the hood so audio TTS speaks authentic Mandarin without displaying Hanzi */
  speakHanzi: string;
  exampleSpeakHanzi?: string;
}

export const PinyinOnlyStudio: React.FC<PinyinOnlyStudioProps> = ({
  speechSpeed,
  onChangeSpeed,
}) => {
  const [unitFilter, setUnitFilter] = useState<number | 'all'>(1);
  const [searchQuery, setSearchQuery] = useState('');
  const [mainMode, setMainMode] = useState<'read' | 'write'>('read');
  const [itemScope, setItemScope] = useState<'word' | 'sentence'>('word');

  // Flashcard state (Read mode)
  const [cardIndex, setCardIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);

  // Write mode state
  const [writeIndex, setWriteIndex] = useState(0);
  const [typedPinyin, setTypedPinyin] = useState('');
  const [strictTones, setStrictTones] = useState(true);
  const [showWriteHint, setShowWriteHint] = useState(false);
  const [hasChecked, setHasChecked] = useState(false);
  const [activeToneGroup, setActiveToneGroup] = useState<number | null>(null);

  const currentLessonInfo = useMemo(() => {
    if (unitFilter === 'all') return null;
    return COURSE_51_LESSONS.find((l) => l.id === unitFilter) || null;
  }, [unitFilter]);

  // Build pure Pinyin word & sentence items for the selected lesson(s)
  const allItems = useMemo(() => {
    const words: PinyinPracticeItem[] = [];
    const sentences: PinyinPracticeItem[] = [];

    const filteredVocab =
      unitFilter === 'all'
        ? ALL_COURSE_VOCABULARY
        : ALL_COURSE_VOCABULARY.filter((v) => v.unitId === unitFilter);

    for (const v of filteredVocab) {
      words.push({
        id: `pw_${v.id}`,
        unitId: v.unitId,
        kind: 'word',
        pinyin: v.pinyin,
        hanViet: v.hanViet,
        meaning: v.meaning,
        examplePinyin: v.examplePinyin,
        exampleVi: v.exampleVi,
        speakHanzi: v.hanzi,
        exampleSpeakHanzi: v.exampleHanzi,
      });

      if (v.examplePinyin && v.exampleVi) {
        sentences.push({
          id: `ps_${v.id}`,
          unitId: v.unitId,
          kind: 'sentence',
          pinyin: v.examplePinyin,
          meaning: v.exampleVi,
          speakHanzi: v.exampleHanzi || v.hanzi,
        });
      }
    }

    // Also include dialogue sentences for matching units (or all)
    const relevantDialogues =
      unitFilter === 'all'
        ? DIALOGUES
        : DIALOGUES.filter((d) => d.unitId === unitFilter);

    for (const d of relevantDialogues) {
      d.lines.forEach((line, idx) => {
        sentences.unshift({
          id: `pd_${d.unitId}_${idx}`,
          unitId: d.unitId,
          kind: 'sentence',
          pinyin: line.pinyin,
          meaning: `${line.speaker.replace(/\s*\([^)]*\)/g, '')}: ${line.vietnamese}`,
          speakHanzi: line.hanzi,
        });
      });
    }

    return { words, sentences };
  }, [unitFilter]);

  const filteredItems = useMemo(() => {
    const source = itemScope === 'word' ? allItems.words : allItems.sentences;
    const q = searchQuery.trim().toLowerCase();
    const qNoTone = stripToneMarks(q);
    if (!q) return source;

    return source.filter((item) => {
      const pyLower = item.pinyin.toLowerCase();
      const pyNoTone = stripToneMarks(pyLower);
      return (
        pyLower.includes(q) ||
        pyNoTone.includes(qNoTone) ||
        item.meaning.toLowerCase().includes(q) ||
        (item.hanViet && item.hanViet.toLowerCase().includes(q))
      );
    });
  }, [allItems, itemScope, searchQuery]);

  // Reset indices when filters change
  useEffect(() => {
    setCardIndex(0);
    setIsFlipped(false);
    setWriteIndex(0);
    setTypedPinyin('');
    setShowWriteHint(false);
    setHasChecked(false);
  }, [unitFilter, itemScope, searchQuery]);

  const safeCardIdx =
    filteredItems.length > 0 ? Math.min(cardIndex, filteredItems.length - 1) : 0;
  const activeCard = filteredItems[safeCardIdx];

  const safeWriteIdx =
    filteredItems.length > 0 ? Math.min(writeIndex, filteredItems.length - 1) : 0;
  const activeWriteItem = filteredItems[safeWriteIdx];

  const handleUnitChange = (val: number | 'all') => {
    setUnitFilter(val);
  };

  const handleGoPrevLesson = () => {
    if (unitFilter === 'all') handleUnitChange(1);
    else handleUnitChange(Math.max(1, unitFilter - 1));
  };

  const handleGoNextLesson = () => {
    if (unitFilter === 'all') handleUnitChange(1);
    else handleUnitChange(Math.min(51, unitFilter + 1));
  };

  const handleJumpToWrite = (idx: number) => {
    setWriteIndex(idx);
    setTypedPinyin('');
    setShowWriteHint(false);
    setHasChecked(false);
    setMainMode('write');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleApplyToneToLastSyllable = (tone: 1 | 2 | 3 | 4) => {
    setTypedPinyin((prev) => {
      const match = prev.match(/([a-zA-ZüÜvV]+)(\s*)$/);
      if (!match) return prev;
      const prefix = prev.slice(0, prev.length - match[0].length);
      const converted = applyToneToSyllable(match[1], tone);
      return prefix + converted + match[2];
    });
    setHasChecked(false);
  };

  const handleInsertChar = (ch: string) => {
    setTypedPinyin((prev) => prev + ch);
    setHasChecked(false);
    setActiveToneGroup(null);
  };

  // Evaluate Pinyin writing
  const isWriteCorrect = useMemo(() => {
    if (!activeWriteItem) return false;
    const expected = normalizePinyinForCompare(activeWriteItem.pinyin, strictTones);
    const actual = normalizePinyinForCompare(typedPinyin, strictTones);
    return actual.length > 0 && actual === expected;
  }, [activeWriteItem, typedPinyin, strictTones]);

  const expectedSyllables = useMemo(
    () => (activeWriteItem ? tokenizePinyinWords(activeWriteItem.pinyin) : []),
    [activeWriteItem]
  );

  const actualSyllables = useMemo(() => tokenizePinyinWords(typedPinyin), [typedPinyin]);

  return (
    <div className="space-y-8">
      {/* Header & Global Controls */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C82829] bg-red-50 border border-red-100 rounded-lg mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Học giao tiếp nhanh · Chỉ dùng Pinyin</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Đọc &amp; Viết Từ Vựng, Câu Chỉ Pinyin
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Học đọc hiểu, nghe phát âm và tập gõ lại từ vựng cùng câu giao tiếp hoàn toàn bằng chữ Pinyin và nghĩa tiếng Việt — không cần nhớ chữ Hán.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onChangeSpeed('slow')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              speechSpeed === 'slow'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đọc chậm
          </button>
          <button
            type="button"
            onClick={() => onChangeSpeed('normal')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
              speechSpeed === 'normal'
                ? 'bg-white text-slate-900 shadow-sm font-semibold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đọc chuẩn
          </button>
        </div>
      </div>

      {/* MOBILE-FIRST LESSON DROPDOWN & MODE SWITCHER */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        {/* Dropdown Picker + Thumb Buttons */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-300 hover:border-[#C82829] rounded-xl transition-all cursor-pointer">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-lg bg-[#C82829] text-white flex items-center justify-center font-bold text-sm shrink-0">
                  {unitFilter === 'all' ? '51' : unitFilter}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {unitFilter === 'all'
                      ? 'Tất cả 51 bài (Chỉ Pinyin)'
                      : `Bài ${unitFilter}: ${currentLessonInfo?.pinyinTitle || ''}`}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {unitFilter === 'all'
                      ? `${allItems.words.length} từ · ${allItems.sentences.length} câu Pinyin`
                      : `${currentLessonInfo?.viTitle} · ${allItems.words.length} từ · ${allItems.sentences.length} câu`}
                  </div>
                </div>
              </div>
              <ChevronDown className="w-5 h-5 text-slate-600 shrink-0" />
            </div>

            <select
              aria-label="Chọn bài học Pinyin"
              value={unitFilter}
              onChange={(e) => {
                const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
                handleUnitChange(val);
              }}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
            >
              <option value="all">📚 Tất cả 51 bài Giáo trình Hán ngữ</option>
              {COURSE_VOLUMES.map((vol) => (
                <optgroup key={vol.volume} label={`📁 ${vol.label} (${vol.range})`}>
                  {COURSE_51_LESSONS.filter((l) => l.volume === vol.volume).map((l) => (
                    <option key={l.id} value={l.id}>
                      Bài {l.id}: {l.pinyinTitle} — {l.viTitle}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={unitFilter === 1}
              onClick={handleGoPrevLesson}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 h-11 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Bài trước</span>
            </button>
            <button
              type="button"
              disabled={unitFilter === 51}
              onClick={handleGoNextLesson}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 h-11 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Bài tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mode Tabs + Word/Sentence Scope + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pt-2 border-t border-slate-100">
          <div className="flex flex-wrap items-center gap-2">
            {/* Read vs Write */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setMainMode('read')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  mainMode === 'read'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Volume2 className="w-3.5 h-3.5 text-[#C82829]" />
                <span>Học Đọc Pinyin</span>
              </button>
              <button
                type="button"
                onClick={() => setMainMode('write')}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold rounded-lg transition-colors cursor-pointer ${
                  mainMode === 'write'
                    ? 'bg-[#C82829] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Keyboard className="w-3.5 h-3.5" />
                <span>Luyện Viết Pinyin</span>
              </button>
            </div>

            {/* Word vs Sentence Scope */}
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              <button
                type="button"
                onClick={() => setItemScope('word')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  itemScope === 'word'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>Từ vựng ({allItems.words.length})</span>
              </button>
              <button
                type="button"
                onClick={() => setItemScope('sentence')}
                className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  itemScope === 'sentence'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Câu ({allItems.sentences.length})</span>
              </button>
            </div>
          </div>

          {/* Search */}
          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm Pinyin (vd: nihao) hoặc nghĩa..."
              className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C82829]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </section>

      {filteredItems.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-800">
            Không có mục Pinyin nào khớp với từ khóa tìm kiếm.
          </p>
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#C82829] rounded-xl cursor-pointer"
          >
            Xóa tìm kiếm
          </button>
        </div>
      ) : mainMode === 'read' ? (
        /* ========================================================= */
        /* MODE 1: READ & LISTEN ONLY PINYIN (NO HANZI)              */
        /* ========================================================= */
        <div className="space-y-8">
          {/* Pinyin Flashcard */}
          {activeCard && (
            <section className="max-w-2xl mx-auto space-y-4">
              <div className="perspective-1000">
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setIsFlipped((prev) => !prev)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.code === 'Space') {
                      e.preventDefault();
                      setIsFlipped((prev) => !prev);
                    }
                  }}
                  aria-label="Lật thẻ Pinyin"
                  className={`relative w-full min-h-[260px] sm:min-h-[280px] preserve-3d transition-transform duration-200 cursor-pointer ${
                    isFlipped ? 'rotate-y-180' : ''
                  }`}
                >
                  {/* Front: PURE PINYIN */}
                  <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-semibold text-slate-700">
                        Bài {activeCard.unitId} · {activeCard.kind === 'word' ? 'Từ vựng Pinyin' : 'Câu giao tiếp Pinyin'}
                      </span>
                      <span className="font-mono font-semibold text-slate-600 tabular-nums">
                        {String(safeCardIdx + 1).padStart(2, '0')} / {String(filteredItems.length).padStart(2, '0')}
                      </span>
                    </div>

                    <div className="text-center space-y-2 my-auto py-4">
                      <div
                        className={`font-mono font-bold text-[#C82829] tracking-wide leading-snug ${
                          activeCard.kind === 'word' ? 'text-4xl sm:text-5xl' : 'text-2xl sm:text-3xl'
                        }`}
                      >
                        {activeCard.pinyin}
                      </div>
                      {activeCard.hanViet && (
                        <div className="text-xs sm:text-sm text-slate-500 font-medium">
                          Âm Hán-Việt: {activeCard.hanViet}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                      <span className="text-xs text-slate-400">Chạm thẻ để xem nghĩa tiếng Việt</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakChinese(activeCard.speakHanzi, speechSpeed, undefined, {
                            fallbackPinyin: activeCard.pinyin,
                          });
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4 text-[#C82829]" />
                        <span>Nghe phát âm</span>
                      </button>
                    </div>
                  </div>

                  {/* Back: VIETNAMESE MEANING + PINYIN EXAMPLE */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span className="font-mono text-[#C82829] font-bold text-sm">
                        {activeCard.pinyin}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          speakChinese(activeCard.speakHanzi, speechSpeed, undefined, {
                            fallbackPinyin: activeCard.pinyin,
                          });
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#C82829]" />
                        <span>Nghe</span>
                      </button>
                    </div>

                    <div className="my-auto py-3 space-y-3">
                      <div>
                        <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                          Nghĩa tiếng Việt
                        </div>
                        <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                          {activeCard.meaning}
                        </div>
                      </div>

                      {activeCard.examplePinyin && (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                              Câu ví dụ Pinyin
                            </span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                speakChinese(
                                  activeCard.exampleSpeakHanzi || activeCard.speakHanzi,
                                  speechSpeed,
                                  undefined,
                                  { fallbackPinyin: activeCard.examplePinyin }
                                );
                              }}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#C82829] cursor-pointer"
                            >
                              <Volume2 className="w-3.5 h-3.5" />
                              <span>Nghe câu</span>
                            </button>
                          </div>
                          <p className="font-mono text-sm sm:text-base font-semibold text-[#C82829]">
                            {activeCard.examplePinyin}
                          </p>
                          {activeCard.exampleVi && (
                            <p className="text-xs sm:text-sm text-slate-700">
                              {activeCard.exampleVi}
                            </p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="text-[11px] text-slate-400 text-right">
                      Chạm thẻ để lật lại
                    </div>
                  </div>
                </div>
              </div>

              {/* Flashcard Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setCardIndex((safeCardIdx - 1 + filteredItems.length) % filteredItems.length);
                    }}
                    className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                    <span>Trước</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsFlipped(false);
                      setCardIndex((safeCardIdx + 1) % filteredItems.length);
                    }}
                    className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer"
                  >
                    <span>Tiếp</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsFlipped((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                  >
                    <RotateCw className="w-4 h-4" />
                    <span>Lật thẻ</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleJumpToWrite(safeCardIdx)}
                    className="inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-bold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-xl cursor-pointer"
                  >
                    <PenTool className="w-4 h-4" />
                    <span>Tập viết Pinyin</span>
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Full Pure-Pinyin Reading List (Zero Hanzi!) */}
          <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                  Danh sách {itemScope === 'word' ? 'từ vựng' : 'câu'} chỉ dùng Pinyin
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Hiển thị {Math.min(filteredItems.length, 80)} trên {filteredItems.length} mục (chạm để đọc &amp; luyện viết)
                </p>
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredItems.slice(0, 80).map((item, idx) => {
                const isSelected = idx === safeCardIdx;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setCardIndex(idx);
                      setIsFlipped(false);
                    }}
                    className={`p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 cursor-pointer transition-colors ${
                      isSelected ? 'bg-red-50/50' : 'hover:bg-slate-50'
                    }`}
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2">
                        <span className="inline-block px-2 py-0.5 text-[10px] font-bold font-mono rounded bg-slate-100 text-slate-600">
                          Bài {item.unitId}
                        </span>
                        <span className="font-mono text-base sm:text-lg font-bold text-[#C82829]">
                          {item.pinyin}
                        </span>
                        {item.hanViet && (
                          <span className="text-xs text-slate-500">({item.hanViet})</span>
                        )}
                      </div>
                      <div className="text-sm font-medium text-slate-900">{item.meaning}</div>
                      {item.examplePinyin && (
                        <div className="text-xs text-slate-600 pt-0.5">
                          <span className="font-mono font-medium text-slate-800">
                            {item.examplePinyin}
                          </span>
                          {item.exampleVi && (
                            <span className="text-slate-500"> — {item.exampleVi}</span>
                          )}
                        </div>
                      )}
                    </div>

                    <div
                      className="flex items-center gap-2 shrink-0 self-end sm:self-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          speakChinese(item.speakHanzi, speechSpeed, undefined, {
                            fallbackPinyin: item.pinyin,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5 text-[#C82829]" />
                        <span>Nghe</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleJumpToWrite(idx)}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C82829] bg-red-50 hover:bg-red-100 border border-red-200 rounded-xl cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Viết Pinyin</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      ) : (
        /* ========================================================= */
        /* MODE 2: WRITE VOCABULARY & SENTENCES IN PINYIN ONLY       */
        /* ========================================================= */
        activeWriteItem && (
          <section className="max-w-2xl mx-auto bg-white border border-slate-200 rounded-2xl p-4 sm:p-6 space-y-5 shadow-xs">
            {/* Navigation & Item Counter */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="px-2.5 py-1 text-xs font-bold font-mono rounded-lg bg-red-50 text-[#C82829]">
                  {itemScope === 'word' ? 'Từ' : 'Câu'} {safeWriteIdx + 1} / {filteredItems.length}
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Bài {activeWriteItem.unitId}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setWriteIndex(
                      (safeWriteIdx - 1 + filteredItems.length) % filteredItems.length
                    );
                    setTypedPinyin('');
                    setShowWriteHint(false);
                    setHasChecked(false);
                  }}
                  className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Trước</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWriteIndex((safeWriteIdx + 1) % filteredItems.length);
                    setTypedPinyin('');
                    setShowWriteHint(false);
                    setHasChecked(false);
                  }}
                  className="inline-flex items-center gap-1 h-9 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 cursor-pointer"
                >
                  <span>Tiếp</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Prompt Card: Vietnamese Meaning + Audio + Optional Pinyin Hint */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Nghe và viết lại bằng Pinyin:
                </div>
                <div className="font-display text-xl sm:text-2xl font-bold text-slate-900">
                  {activeWriteItem.meaning}
                </div>
                {activeWriteItem.hanViet && (
                  <div className="text-xs text-slate-600 font-medium">
                    Hán-Việt: {activeWriteItem.hanViet}
                  </div>
                )}
                {showWriteHint && (
                  <div className="pt-1 font-mono text-base font-bold text-[#C82829]">
                    Gợi ý: {activeWriteItem.pinyin}
                  </div>
                )}
              </div>

              <div className="flex sm:flex-col items-center sm:items-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    speakChinese(activeWriteItem.speakHanzi, speechSpeed, undefined, {
                      fallbackPinyin: activeWriteItem.pinyin,
                    })
                  }
                  className="inline-flex items-center gap-1.5 h-10 px-4 text-xs font-bold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-xl cursor-pointer shadow-xs"
                >
                  <Volume2 className="w-4 h-4" />
                  <span>Nghe đọc</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowWriteHint((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 h-9 px-3 text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl cursor-pointer"
                >
                  {showWriteHint ? (
                    <EyeOff className="w-3.5 h-3.5" />
                  ) : (
                    <Eye className="w-3.5 h-3.5" />
                  )}
                  <span>{showWriteHint ? 'Ẩn gợi ý' : 'Xem Pinyin mẫu'}</span>
                </button>
              </div>
            </div>

            {/* Tone Strictness Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs text-slate-700">
                <Sparkles className="w-4 h-4 text-[#C82829] shrink-0" />
                <span>
                  Mẹo: gõ số <code className="px-1 bg-white border border-slate-200 rounded font-mono">1–4</code> sau âm tiết (vd: <code className="px-1 bg-white border border-slate-200 rounded font-mono">ni3 hao3</code>) để tự thành <strong className="text-[#C82829]">nǐ hǎo</strong>!
                </span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStrictTones((prev) => !prev);
                  setHasChecked(false);
                }}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                  strictTones
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-300'
                }`}
              >
                {strictTones ? 'Kiểm tra cả dấu thanh' : 'Bỏ qua dấu thanh'}
              </button>
            </div>

            {/* Pinyin Input Box */}
            <div className="space-y-3">
              <div className="relative">
                <input
                  type="text"
                  value={typedPinyin}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  onChange={(e) => {
                    const converted = convertToneNumbersInPinyin(e.target.value);
                    setTypedPinyin(converted);
                    setHasChecked(false);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && typedPinyin.trim()) {
                      e.preventDefault();
                      setHasChecked(true);
                    }
                  }}
                  placeholder={
                    itemScope === 'word'
                      ? 'Gõ Pinyin của từ (vd: ni3 hao3 hoặc nǐ hǎo)...'
                      : 'Gõ cả câu Pinyin (vd: ni3 jiao4 shen2me ming2zi)...'
                  }
                  className="w-full p-4 pr-11 font-mono text-lg sm:text-xl font-semibold bg-white border-2 border-slate-300 focus:border-[#C82829] rounded-xl text-slate-900 placeholder:font-sans placeholder:text-sm placeholder:font-normal placeholder:text-slate-400 focus:outline-none"
                />
                {typedPinyin && (
                  <button
                    type="button"
                    onClick={() => {
                      setTypedPinyin((prev) => prev.slice(0, -1));
                      setHasChecked(false);
                    }}
                    aria-label="Xóa 1 ký tự"
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <Delete className="w-4 h-4" />
                  </button>
                )}
              </div>

              {/* Quick Tone Controls for Mobile */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">
                    Gắn thanh vào âm vừa gõ:
                  </span>
                  {(
                    [
                      { tone: 1, label: 'Thanh 1 (ˉ)' },
                      { tone: 2, label: 'Thanh 2 (ˊ)' },
                      { tone: 3, label: 'Thanh 3 (ˇ)' },
                      { tone: 4, label: 'Thanh 4 (ˋ)' },
                    ] as const
                  ).map((btn) => (
                    <button
                      key={btn.tone}
                      type="button"
                      onClick={() => handleApplyToneToLastSyllable(btn.tone)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-white hover:bg-red-50 border border-slate-200 hover:border-[#C82829] text-slate-800 rounded-lg cursor-pointer"
                    >
                      {btn.label}
                    </button>
                  ))}
                </div>

                {/* Vowel Tone Picker */}
                <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
                  <span className="text-[11px] font-semibold text-slate-500 mr-1">
                    Hoặc chèn nguyên âm có dấu:
                  </span>
                  {TONE_VOWEL_GROUPS.map((grp, idx) => (
                    <button
                      key={grp.base}
                      type="button"
                      onClick={() =>
                        setActiveToneGroup((prev) => (prev === idx ? null : idx))
                      }
                      className={`w-8 h-8 flex items-center justify-center font-mono text-sm font-bold rounded-lg border cursor-pointer ${
                        activeToneGroup === idx
                          ? 'bg-[#C82829] text-white border-[#C82829]'
                          : 'bg-white text-slate-800 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {grp.base}
                    </button>
                  ))}
                </div>

                {activeToneGroup !== null && (
                  <div className="flex items-center gap-2 pt-1">
                    {TONE_VOWEL_GROUPS[activeToneGroup].tones.map((ch) => (
                      <button
                        key={ch}
                        type="button"
                        onClick={() => handleInsertChar(ch)}
                        className="flex-1 h-10 bg-white border border-[#C82829]/40 hover:bg-red-50 rounded-lg font-mono text-lg font-bold text-[#C82829] cursor-pointer"
                      >
                        {ch}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setTypedPinyin('');
                    setHasChecked(false);
                  }}
                  className="px-4 py-2.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl cursor-pointer"
                >
                  Xóa nhập lại
                </button>
                <button
                  type="button"
                  disabled={!typedPinyin.trim()}
                  onClick={() => setHasChecked(true)}
                  className="px-5 py-2.5 text-xs sm:text-sm font-bold text-white bg-[#C82829] hover:bg-[#AD1F20] disabled:opacity-45 rounded-xl cursor-pointer shadow-xs"
                >
                  Kiểm tra Pinyin
                </button>
              </div>
            </div>

            {/* Check Result Feedback */}
            {hasChecked && (
              <div
                className={`rounded-xl border p-4 space-y-3 ${
                  isWriteCorrect
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {isWriteCorrect ? (
                      <>
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <span className="text-sm font-bold text-emerald-900">
                          Chuẩn xác! Pinyin đáp án: {activeWriteItem.pinyin}
                        </span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-5 h-5 text-amber-600 shrink-0" />
                        <span className="text-sm font-bold text-amber-900">
                          Chưa khớp hoàn toàn. Đáp án chuẩn: <span className="font-mono text-[#C82829]">{activeWriteItem.pinyin}</span>
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Syllable-by-syllable comparison */}
                <div className="flex flex-wrap gap-1.5">
                  {expectedSyllables.map((exp, i) => {
                    const act = actualSyllables[i] || '';
                    const exact =
                      normalizePinyinForCompare(act, true) ===
                      normalizePinyinForCompare(exp, true);
                    const lettersOnly =
                      normalizePinyinForCompare(act, false) ===
                      normalizePinyinForCompare(exp, false);

                    return (
                      <div
                        key={`${exp}-${i}`}
                        className={`px-2.5 py-1.5 rounded-lg border text-center min-w-[54px] bg-white ${
                          exact || (!strictTones && lettersOnly)
                            ? 'border-emerald-300 text-emerald-800'
                            : lettersOnly
                            ? 'border-amber-300 text-amber-800'
                            : 'border-red-300 text-[#C82829]'
                        }`}
                      >
                        <div className="font-mono text-sm font-bold">{exp}</div>
                        <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                          {exact
                            ? '✓ Đúng'
                            : lettersOnly
                            ? strictTones
                              ? `sai dấu (${act})`
                              : '✓ Đúng'
                            : act
                            ? `bạn: ${act}`
                            : 'thiếu'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )
      )}
    </div>
  );
};

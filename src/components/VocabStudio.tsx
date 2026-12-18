import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Filter,
  Grid,
  PenTool,
  RotateCw,
  Search,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { ALL_COURSE_VOCABULARY, COURSE_51_LESSONS, COURSE_VOLUMES } from '../data/course51Lessons';
import { VocabItem } from '../types/learning';
import { speakChinese } from '../utils/audio';
import { WritingPracticeModal, WritingTargetWord } from './WritingPracticeModal';

interface VocabStudioProps {
  initialUnitFilter: number | 'all';
  masteredIds: string[];
  practicedChars: string[];
  speechSpeed: 'slow' | 'normal';
  onChangeSpeed: (speed: 'slow' | 'normal') => void;
  onToggleMastered: (id: string) => void;
  onTogglePracticedChar: (char: string) => void;
}

const ITEMS_PER_PAGE = 50;

export const VocabStudio: React.FC<VocabStudioProps> = ({
  initialUnitFilter,
  masteredIds,
  practicedChars,
  speechSpeed,
  onChangeSpeed,
  onToggleMastered,
  onTogglePracticedChar,
}) => {
  const [volumeFilter, setVolumeFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [unitFilter, setUnitFilter] = useState<number | 'all'>(initialUnitFilter);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unmastered' | 'mastered'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [showPinyinFront, setShowPinyinFront] = useState(true);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [showVisualGrid, setShowVisualGrid] = useState(false);
  const [writingWord, setWritingWord] = useState<WritingTargetWord | null>(null);

  // Synchronize when initialUnitFilter changes from parent
  useEffect(() => {
    setUnitFilter(initialUnitFilter);
    if (initialUnitFilter !== 'all') {
      const lesson = COURSE_51_LESSONS.find((l) => l.id === initialUnitFilter);
      if (lesson) {
        setVolumeFilter(lesson.volume);
      }
    }
    setCurrentIndex(0);
    setCurrentPage(1);
    setIsFlipped(false);
  }, [initialUnitFilter]);

  // Lessons available under current volume filter
  const availableLessons = useMemo(() => {
    if (volumeFilter === 'all') return COURSE_51_LESSONS;
    return COURSE_51_LESSONS.filter((l) => l.volume === volumeFilter);
  }, [volumeFilter]);

  // Active lesson object if filtered to a specific lesson
  const currentLessonInfo = useMemo(() => {
    if (unitFilter === 'all') return null;
    return COURSE_51_LESSONS.find((l) => l.id === unitFilter) || null;
  }, [unitFilter]);

  // Filtered vocabulary list
  const filteredVocab = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ALL_COURSE_VOCABULARY.filter((item) => {
      // Volume filter
      if (volumeFilter !== 'all') {
        const lesson = COURSE_51_LESSONS.find((l) => l.id === item.unitId);
        if (!lesson || lesson.volume !== volumeFilter) return false;
      }

      // Unit filter
      if (unitFilter !== 'all' && item.unitId !== unitFilter) return false;

      // Mastered status
      const isMastered = masteredIds.includes(item.id);
      if (statusFilter === 'mastered' && !isMastered) return false;
      if (statusFilter === 'unmastered' && isMastered) return false;

      // Text search
      if (!q) return true;
      return (
        item.hanzi.includes(q) ||
        item.pinyin.toLowerCase().includes(q) ||
        item.hanViet.toLowerCase().includes(q) ||
        item.meaning.toLowerCase().includes(q) ||
        `bài ${item.unitId}`.includes(q) ||
        item.exampleHanzi.includes(q) ||
        item.exampleVi.toLowerCase().includes(q)
      );
    });
  }, [volumeFilter, unitFilter, statusFilter, searchQuery, masteredIds]);

  const safeIndex = filteredVocab.length > 0 ? Math.min(currentIndex, filteredVocab.length - 1) : 0;
  const activeCard = filteredVocab[safeIndex];

  // Pagination for table
  const totalPages = Math.ceil(filteredVocab.length / ITEMS_PER_PAGE);
  const paginatedVocab = useMemo(() => {
    if (unitFilter !== 'all' && filteredVocab.length <= 100) {
      // When viewing a specific single lesson, display all words without chunking
      return filteredVocab;
    }
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredVocab.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredVocab, currentPage, unitFilter]);

  // Keyboard navigation for flashcards
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      if (filteredVocab.length === 0) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setIsFlipped((prev) => !prev);
      } else if (e.code === 'ArrowRight') {
        setIsFlipped(false);
        setCurrentIndex((prev) => (prev + 1) % filteredVocab.length);
      } else if (e.code === 'ArrowLeft') {
        setIsFlipped(false);
        setCurrentIndex((prev) => (prev - 1 + filteredVocab.length) % filteredVocab.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredVocab.length]);

  const handleNext = () => {
    if (filteredVocab.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((safeIndex + 1) % filteredVocab.length);
  };

  const handlePrev = () => {
    if (filteredVocab.length === 0) return;
    setIsFlipped(false);
    setCurrentIndex((safeIndex - 1 + filteredVocab.length) % filteredVocab.length);
  };

  const resetFilters = () => {
    setVolumeFilter('all');
    setUnitFilter('all');
    setStatusFilter('all');
    setSearchQuery('');
    setCurrentIndex(0);
    setCurrentPage(1);
    setIsFlipped(false);
  };

  const handleVolumeChange = (vol: 'all' | 1 | 2 | 3 | 4 | 5) => {
    setVolumeFilter(vol);
    setUnitFilter('all');
    setCurrentIndex(0);
    setCurrentPage(1);
    setIsFlipped(false);
  };

  const handleUnitChange = (uId: number | 'all') => {
    setUnitFilter(uId);
    if (uId !== 'all') {
      const lesson = COURSE_51_LESSONS.find((l) => l.id === uId);
      if (lesson) {
        setVolumeFilter(lesson.volume);
      }
    }
    setCurrentIndex(0);
    setCurrentPage(1);
    setIsFlipped(false);
    setShowVisualGrid(false);
  };

  const handleGoPrevLesson = () => {
    if (unitFilter === 'all') {
      handleUnitChange(1);
    } else {
      const prevId = Math.max(1, unitFilter - 1);
      handleUnitChange(prevId);
    }
  };

  const handleGoNextLesson = () => {
    if (unitFilter === 'all') {
      handleUnitChange(1);
    } else {
      const nextId = Math.min(51, unitFilter + 1);
      handleUnitChange(nextId);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Title & Quick TTS Speed Bar */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#C82829] bg-red-50 border border-red-100 rounded-lg mb-2">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Giáo trình Hán ngữ · 51 Bài học</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Kho Từ vựng &amp; Flashcard
          </h1>
          <p className="text-slate-600 text-xs sm:text-sm mt-1 max-w-2xl leading-relaxed">
            Tra cứu và luyện phản xạ 933+ từ vựng từ Bài 1 đến Bài 51 (HSK 1 đến HSK 5) với chữ Hán, Pinyin, Hán-Việt và âm thanh mẫu chuẩn.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setShowPinyinFront((prev) => !prev)}
            className="px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            {showPinyinFront ? 'Ẩn Pinyin' : 'Hiện Pinyin'}
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeSpeed('slow')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                speechSpeed === 'slow'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chậm
            </button>
            <button
              type="button"
              onClick={() => onChangeSpeed('normal')}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                speechSpeed === 'normal'
                  ? 'bg-white text-slate-900 shadow-sm font-semibold'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chuẩn
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE-FIRST LESSON SELECTOR CARD (Thẻ chọn bài học sổ xuống) */}
      <section
        aria-label="Thẻ chọn bài học"
        className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-4"
      >
        {/* Card Header & Active Badge */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-[#C82829]" />
            <h2 className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-slate-800">
              Thẻ chọn bài học
            </h2>
          </div>

          <div className="text-xs text-slate-500 font-mono">
            {unitFilter === 'all' ? (
              <span className="text-[#C82829] font-medium">Tất cả 51 bài ({ALL_COURSE_VOCABULARY.length} từ)</span>
            ) : (
              <span className="text-[#C82829] font-medium">
                Bài {unitFilter} / 51 · {currentLessonInfo?.vocab?.length || 0} từ
              </span>
            )}
          </div>
        </div>

        {/* Primary Interactive Dropdown Control Block */}
        <div className="relative">
          {/* Visual Dropdown Presentation Card */}
          <div className="flex items-center justify-between gap-3 p-3.5 sm:p-4 bg-slate-50 hover:bg-slate-100/80 border border-slate-300 hover:border-[#C82829] rounded-xl transition-all cursor-pointer">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-[#C82829] text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-sm">
                {unitFilter === 'all' ? '51' : unitFilter}
              </div>
              <div className="min-w-0">
                <div className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {unitFilter === 'all'
                    ? 'Tất cả 51 bài Giáo trình Hán ngữ'
                    : `Bài ${unitFilter}: ${currentLessonInfo?.hanziTitle || ''} (${currentLessonInfo?.pinyinTitle || ''})`}
                </div>
                <div className="text-xs text-slate-500 truncate mt-0.5">
                  {unitFilter === 'all'
                    ? 'Chạm vào đây để chọn nhanh bài từ Bài 1 đến Bài 51'
                    : `${currentLessonInfo?.viTitle} · ${currentLessonInfo?.hskLevel} · ${currentLessonInfo?.vocab.length} từ vựng`}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0 text-slate-500">
              <span className="hidden sm:inline text-xs font-medium text-slate-600">Đổi bài</span>
              <ChevronDown className="w-5 h-5 text-slate-600" />
            </div>
          </div>

          {/* Native Mobile Dropdown Overlay (Spans entire card for 1-tap mobile picker opening) */}
          <select
            id="mobile-lesson-dropdown"
            aria-label="Chọn bài học Giáo trình Hán ngữ"
            value={unitFilter}
            onChange={(e) => {
              const val = e.target.value === 'all' ? 'all' : Number(e.target.value);
              handleUnitChange(val);
            }}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
          >
            <option value="all">📚 Tất cả 51 bài học ({ALL_COURSE_VOCABULARY.length} từ vựng)</option>
            {COURSE_VOLUMES.map((vol) => (
              <optgroup key={vol.volume} label={`📁 ${vol.label} (${vol.range})`}>
                {COURSE_51_LESSONS.filter((l) => l.volume === vol.volume).map((l) => (
                  <option key={l.id} value={l.id}>
                    Bài {l.id}: {l.hanziTitle} ({l.pinyinTitle}) — {l.viTitle} [{l.vocab?.length || 0} từ]
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>

        {/* Thumb Navigation & Visual Grid Switcher */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
          {/* Previous Lesson Thumb Button */}
          <button
            type="button"
            onClick={handleGoPrevLesson}
            disabled={unitFilter === 1}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors active:scale-98 cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4 text-slate-600" />
            <span>Bài trước</span>
          </button>

          {/* Next Lesson Thumb Button */}
          <button
            type="button"
            onClick={handleGoNextLesson}
            disabled={unitFilter === 51}
            className="inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed transition-colors active:scale-98 cursor-pointer"
          >
            <span>Bài tiếp</span>
            <ChevronRight className="w-4 h-4 text-slate-600" />
          </button>

          {/* Show All Lessons Button */}
          <button
            type="button"
            onClick={() => handleUnitChange('all')}
            className={`inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-colors active:scale-98 cursor-pointer ${
              unitFilter === 'all'
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
            }`}
          >
            <span>Xem cả 51 bài</span>
          </button>

          {/* Toggle In-App Visual Grid Sheet */}
          <button
            type="button"
            onClick={() => setShowVisualGrid((prev) => !prev)}
            className={`inline-flex items-center justify-center gap-1.5 h-11 px-3 text-xs sm:text-sm font-semibold rounded-xl transition-colors active:scale-98 cursor-pointer ${
              showVisualGrid
                ? 'bg-[#C82829] text-white'
                : 'border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800'
            }`}
          >
            <Grid className="w-4 h-4" />
            <span>{showVisualGrid ? 'Đóng lưới' : 'Lưới bài học'}</span>
            {showVisualGrid ? (
              <ChevronUp className="w-3.5 h-3.5 ml-0.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 ml-0.5" />
            )}
          </button>
        </div>

        {/* Expandable Visual Lesson Grid (Mobile touch tiles) */}
        {showVisualGrid && (
          <div className="pt-3 border-t border-slate-200 space-y-4 animate-in fade-in duration-150">
            {/* Quick Volume Sub-tabs inside Grid */}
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
                Tất cả (51)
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

            {/* Grid of Lesson Cards */}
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
                      <span>{l.vocab?.length || 0} từ</span>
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

        {/* Search & Status Controls */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          {/* Search Box */}
          <div className="relative w-full">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentIndex(0);
                setCurrentPage(1);
                setIsFlipped(false);
              }}
              placeholder="Tìm chữ Hán, Pinyin, Hán-Việt, nghĩa..."
              className="w-full pl-9 pr-9 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#C82829] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Status Segmented Control & Counter */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-auto">
              {(
                [
                  { id: 'all', label: 'Tất cả' },
                  { id: 'unmastered', label: 'Chưa thuộc' },
                  { id: 'mastered', label: 'Đã thuộc' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setCurrentIndex(0);
                    setCurrentPage(1);
                    setIsFlipped(false);
                  }}
                  className={`flex-1 sm:flex-none px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="text-xs text-slate-500 tabular-nums flex items-center justify-between sm:justify-end gap-2">
              <span>
                Tìm thấy <strong className="text-slate-900">{filteredVocab.length}</strong> từ
              </span>
              <span aria-hidden="true">·</span>
              <span>
                Đã thuộc <strong className="text-emerald-700">{masteredIds.length}/{ALL_COURSE_VOCABULARY.length}</strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* FLASHCARD STAGE */}
      {activeCard ? (
        <section className="max-w-2xl mx-auto space-y-4">
          <div className="perspective-1000">
            <div
              role="button"
              tabIndex={0}
              onClick={() => setIsFlipped((prev) => !prev)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') setIsFlipped((prev) => !prev);
              }}
              aria-label="Lật thẻ từ vựng"
              className={`relative w-full min-h-[310px] sm:min-h-[330px] preserve-3d transition-transform duration-200 cursor-pointer ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* Front Face */}
              <div className="absolute inset-0 backface-hidden bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <span className="font-semibold text-slate-800">Bài {activeCard.unitId}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{activeCard.partOfSpeech}</span>
                  </div>
                  <span className="font-mono tabular-nums text-slate-600 font-medium">
                    {String(safeIndex + 1).padStart(2, '0')} / {String(filteredVocab.length).padStart(2, '0')}
                  </span>
                </div>

                <div className="text-center space-y-3 my-auto py-4">
                  <div className="font-hanzi text-6xl sm:text-7xl font-bold text-slate-900 tracking-wide select-none">
                    {activeCard.hanzi}
                  </div>
                  {showPinyinFront && (
                    <div className="font-mono text-xl sm:text-2xl font-semibold text-[#C82829]">
                      {activeCard.pinyin}
                    </div>
                  )}
                </div>

                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <span className="text-[11px] sm:text-xs text-slate-400">Chạm thẻ để lật xem nghĩa</span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakChinese(activeCard.hanzi, speechSpeed, undefined, {
                        fallbackPinyin: activeCard.pinyin,
                      });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Volume2 className="w-4 h-4 text-[#C82829]" />
                    <span>Nghe từ</span>
                  </button>
                </div>
              </div>

              {/* Back Face */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 flex flex-col justify-between shadow-sm">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <div className="flex items-center gap-2">
                    <span className="font-hanzi text-base font-bold text-slate-900">
                      {activeCard.hanzi}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-[#C82829] font-semibold">
                      {activeCard.pinyin}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Hán-Việt: {activeCard.hanViet}</span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      speakChinese(activeCard.hanzi, speechSpeed, undefined, {
                        fallbackPinyin: activeCard.pinyin,
                      });
                    }}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900 cursor-pointer"
                  >
                    <Volume2 className="w-3.5 h-3.5 text-[#C82829]" />
                    <span>Đọc</span>
                  </button>
                </div>

                <div className="my-auto py-3 space-y-4">
                  <div>
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Nghĩa tiếng Việt
                    </div>
                    <div className="font-display text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                      {activeCard.meaning}
                    </div>
                  </div>

                  {activeCard.exampleHanzi && (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 sm:p-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                          Ví dụ ứng dụng
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            speakChinese(activeCard.exampleHanzi, speechSpeed, undefined, {
                              fallbackPinyin: activeCard.examplePinyin,
                            });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#C82829] hover:text-[#AD1F20] cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                          <span>Nghe câu</span>
                        </button>
                      </div>
                      <p className="font-hanzi text-base sm:text-lg font-medium text-slate-900">
                        {activeCard.exampleHanzi}
                      </p>
                      {activeCard.examplePinyin && (
                        <p className="font-mono text-xs text-slate-600">{activeCard.examplePinyin}</p>
                      )}
                      {activeCard.exampleVi && (
                        <p className="text-xs sm:text-sm text-slate-700">{activeCard.exampleVi}</p>
                      )}
                    </div>
                  )}
                </div>

                <div className="text-[11px] text-slate-400 text-right">
                  Chạm thẻ để quay lại mặt trước
                </div>
              </div>
            </div>
          </div>

          {/* Flashcard Action Controls (Mobile ergonomic buttons) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 h-11 px-3.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Trước</span>
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="inline-flex items-center gap-1.5 h-11 px-3.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                <span>Tiếp</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setWritingWord({
                    hanzi: activeCard.hanzi,
                    pinyin: activeCard.pinyin,
                    meaning: activeCard.meaning,
                    hanViet: activeCard.hanViet,
                  })
                }
                className="inline-flex items-center gap-1.5 h-11 px-3.5 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-xs"
              >
                <PenTool className="w-4 h-4 text-[#C82829]" />
                <span className="hidden xs:inline">Luyện viết</span>
              </button>

              <button
                type="button"
                onClick={() => setIsFlipped((prev) => !prev)}
                className="inline-flex items-center gap-1.5 h-11 px-3.5 text-xs sm:text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
              >
                <RotateCw className="w-4 h-4" />
                <span>Lật</span>
              </button>

              <button
                type="button"
                onClick={() => onToggleMastered(activeCard.id)}
                className={`inline-flex items-center gap-1.5 h-11 px-4 text-xs sm:text-sm font-bold rounded-xl transition-colors whitespace-nowrap cursor-pointer shadow-xs ${
                  masteredIds.includes(activeCard.id)
                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'bg-[#C82829] text-white hover:bg-[#AD1F20]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>
                  {masteredIds.includes(activeCard.id) ? 'Đã thuộc' : 'Thuộc'}
                </span>
              </button>
            </div>
          </div>
        </section>
      ) : (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-3">
          <p className="text-sm sm:text-base font-semibold text-slate-800">
            Không tìm thấy từ vựng phù hợp với bộ lọc hiện tại.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-xl transition-colors cursor-pointer"
          >
            Xóa bộ lọc &amp; Xem tất cả từ
          </button>
        </div>
      )}

      {/* FULL FILTERED TABLE (Optimized for Mobile Viewing) */}
      {filteredVocab.length > 0 && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
          <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-base sm:text-lg font-bold text-slate-900">
                Danh sách từ vựng chi tiết
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {unitFilter === 'all'
                  ? `Hiển thị ${paginatedVocab.length} trên tổng số ${filteredVocab.length} từ`
                  : `Bài ${unitFilter}: ${filteredVocab.length} từ vựng`}
              </p>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && unitFilter === 'all' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                >
                  Trước
                </button>
                <span className="text-xs text-slate-600 font-mono font-medium">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-50 cursor-pointer"
                >
                  Sau
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px] sm:min-w-full">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <th className="py-3 px-3 sm:px-4 w-16">Bài</th>
                  <th className="py-3 px-3 sm:px-4">Chữ Hán</th>
                  <th className="py-3 px-3 sm:px-4">Pinyin</th>
                  <th className="py-3 px-3 sm:px-4">Hán-Việt</th>
                  <th className="py-3 px-3 sm:px-4">Nghĩa tiếng Việt</th>
                  <th className="py-3 px-3 sm:px-4">Ví dụ thực tế</th>
                  <th className="py-3 px-3 sm:px-4 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                {paginatedVocab.map((item) => {
                  const globalIdx = filteredVocab.findIndex((v) => v.id === item.id);
                  const isMastered = masteredIds.includes(item.id);
                  const isCurrent = globalIdx === safeIndex;
                  return (
                    <tr
                      key={item.id}
                      onClick={() => {
                        setCurrentIndex(globalIdx >= 0 ? globalIdx : 0);
                        setIsFlipped(false);
                      }}
                      className={`cursor-pointer transition-colors ${
                        isCurrent ? 'bg-red-50/50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="py-3 px-3 sm:px-4">
                        <span className="inline-block px-2 py-0.5 text-[11px] font-bold font-mono rounded bg-slate-100 text-slate-700">
                          {item.unitId}
                        </span>
                      </td>
                      <td className="py-3 px-3 sm:px-4 font-hanzi text-lg sm:text-xl font-bold text-slate-900">
                        {item.hanzi}
                      </td>
                      <td className="py-3 px-3 sm:px-4 font-mono text-xs sm:text-sm text-[#C82829] font-semibold">
                        {item.pinyin}
                      </td>
                      <td className="py-3 px-3 sm:px-4 text-slate-600 font-medium">
                        {item.hanViet}
                      </td>
                      <td className="py-3 px-3 sm:px-4 font-semibold text-slate-900">
                        {item.meaning}
                      </td>
                      <td className="py-3 px-3 sm:px-4 text-xs text-slate-600 max-w-xs">
                        {item.exampleHanzi ? (
                          <div>
                            <span className="font-hanzi text-slate-900 font-medium">
                              {item.exampleHanzi}
                            </span>
                            {item.exampleVi && (
                              <p className="text-slate-500 text-[11px] truncate mt-0.5">
                                {item.exampleVi}
                              </p>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td
                        className="py-3 px-3 sm:px-4 text-right"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              speakChinese(item.hanzi, speechSpeed, undefined, {
                                fallbackPinyin: item.pinyin,
                              })
                            }
                            aria-label={`Nghe phát âm ${item.hanzi}`}
                            title="Nghe phát âm"
                            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          >
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setWritingWord({
                                hanzi: item.hanzi,
                                pinyin: item.pinyin,
                                meaning: item.meaning,
                                hanViet: item.hanViet,
                              })
                            }
                            aria-label={`Luyện viết ${item.hanzi}`}
                            title="Luyện viết chữ Hán"
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:text-[#C82829] bg-slate-100 hover:bg-red-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Viết</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleMastered(item.id)}
                            className={`px-2.5 py-1 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                              isMastered
                                ? 'bg-emerald-50 border-emerald-300 text-emerald-700'
                                : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
                            }`}
                          >
                            {isMastered ? 'Đã thuộc' : 'Chưa thuộc'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Bottom Pagination Bar */}
          {totalPages > 1 && unitFilter === 'all' && (
            <div className="px-5 py-3 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Trang {currentPage} / {totalPages} ({filteredVocab.length} từ)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={currentPage === 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer"
                >
                  Trang trước
                </button>
                <button
                  type="button"
                  disabled={currentPage === totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    window.scrollTo({ top: 300, behavior: 'smooth' });
                  }}
                  className="px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-200 bg-white text-slate-700 disabled:opacity-40 disabled:cursor-not-allowed hover:bg-slate-100 cursor-pointer"
                >
                  Trang sau
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      <WritingPracticeModal
        word={writingWord}
        practicedChars={practicedChars}
        speechSpeed={speechSpeed}
        onTogglePracticed={onTogglePracticedChar}
        onClose={() => setWritingWord(null)}
      />
    </div>
  );
};

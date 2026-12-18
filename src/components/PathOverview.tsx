import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Circle,
  ExternalLink,
  PenTool,
  PlayCircle,
  Search,
} from 'lucide-react';
import { WRITING_CHARS } from '../data/curriculum';
import { ALL_COURSE_VOCABULARY, COURSE_51_LESSONS, COURSE_VOLUMES, PLAYLIST_ID } from '../data/course51Lessons';
import { LearningProgress, NavSection } from '../types/learning';
import { UnitVideoAndReview } from './UnitVideoAndReview';

interface PathOverviewProps {
  progress: LearningProgress;
  onStartUnitVocab: (unitId: number) => void;
  onStartUnitDialogue: (unitId: number) => void;
  onToggleUnitComplete: (unitId: number) => void;
  onTogglePracticedChar: (char: string) => void;
  onSaveUnitVideoUrl: (unitId: number, url: string) => void;
  onSaveUnitReviewScore: (unitId: number, score: number) => void;
  onNavigate: (section: NavSection) => void;
}

export const PathOverview: React.FC<PathOverviewProps> = ({
  progress,
  onStartUnitVocab,
  onStartUnitDialogue,
  onToggleUnitComplete,
  onTogglePracticedChar,
  onSaveUnitVideoUrl,
  onSaveUnitReviewScore,
  onNavigate,
}) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [activeLessonUnitId, setActiveLessonUnitId] = useState<number>(1);
  const [volumeFilter, setVolumeFilter] = useState<'all' | 1 | 2 | 3 | 4 | 5>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const totalVocab = ALL_COURSE_VOCABULARY.length;
  const masteredCount = progress.masteredVocabIds.length;
  const practicedCount = progress.practicedChars.length;
  const completedUnitsCount = progress.completedUnits.length;

  const filteredLessons = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return COURSE_51_LESSONS.filter((lesson) => {
      if (volumeFilter !== 'all' && lesson.volume !== volumeFilter) return false;
      if (!q) return true;
      return (
        `bài ${lesson.id}`.includes(q) ||
        String(lesson.id) === q ||
        lesson.hanziTitle.toLowerCase().includes(q) ||
        lesson.pinyinTitle.toLowerCase().includes(q) ||
        lesson.viTitle.toLowerCase().includes(q) ||
        lesson.hskLevel.toLowerCase().includes(q)
      );
    });
  }, [volumeFilter, searchQuery]);

  const openUnitVideoAndReview = (unitId: number) => {
    setActiveLessonUnitId(unitId);
    const el = document.getElementById('lesson-video-review');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  // Next unfinished lesson for hero CTA
  const nextLessonId = useMemo(() => {
    const found = COURSE_51_LESSONS.find((l) => !progress.completedUnits.includes(l.id));
    return found ? found.id : 1;
  }, [progress.completedUnits]);

  return (
    <div className="space-y-12">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-slate-200 rounded-xl p-6 sm:p-8">
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
              <span>Giáo trình Hán ngữ 1–5</span>
              <span aria-hidden="true">·</span>
              <span>Chuẩn HSK 1–5</span>
              <span aria-hidden="true">·</span>
              <span>51 bài giảng video kèm ôn tập</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-[42px] font-bold tracking-tight text-slate-900 leading-[1.15] [text-wrap:balance]">
              Học tiếng Trung bài bản từ con số 0
            </h1>

            <p className="text-slate-600 text-base leading-relaxed max-w-xl">
              Theo sát lộ trình 51 bài giảng video hoàn chỉnh từ nhập môn đến HSK 5. Sau mỗi bài học có ngay phần từ vựng phát âm chuẩn, tóm tắt ngữ pháp và bài ôn tập riêng theo đúng nội dung bài đó.
            </p>
          </div>

          <div className="pt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => openUnitVideoAndReview(nextLessonId)}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Xem video Bài {nextLessonId}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate('tones')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Bảng ghép vần Pinyin</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div className="h-full min-h-[280px] lg:min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 relative">
            {!heroImgFailed ? (
              <img
                src="/src/assets/images/hero_chinese_study_1797345049823.jpg"
                alt="Góc học tiếng Trung với bút lông, nghiên mực và vở ghi chữ Hán"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 text-center">
                <span className="font-hanzi-serif text-6xl text-slate-800 mb-3">学而时习之</span>
                <span className="text-sm text-slate-600">Học đi đôi với thực hành mỗi ngày</span>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 4-Column Progress Summary Strip */}
      <section
        aria-label="Tiến độ học tập"
        className="grid grid-cols-2 lg:grid-cols-4 bg-white border border-slate-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-slate-200"
      >
        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 font-medium">Bài học hoàn thành</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {completedUnitsCount}{' '}
            <span className="text-sm font-normal text-slate-400">/ {COURSE_51_LESSONS.length}</span>
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-slate-200 lg:border-l-0">
          <p className="text-xs text-slate-500 font-medium">Bài đã đạt ôn tập</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {Object.keys(progress.unitReviewBestScores).length}{' '}
            <span className="text-sm font-normal text-slate-400">/ {COURSE_51_LESSONS.length}</span>
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <p className="text-xs text-slate-500 font-medium">Từ vựng đã thuộc</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {masteredCount} <span className="text-sm font-normal text-slate-400">/ {totalVocab}</span>
          </p>
        </div>

        <div className="p-5 sm:p-6 border-l border-slate-200 lg:border-l-0">
          <p className="text-xs text-slate-500 font-medium">Chữ Hán đã luyện viết</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {practicedCount}{' '}
            <span className="text-sm font-normal text-slate-400">/ {WRITING_CHARS.length}</span>
          </p>
        </div>
      </section>

      {/* Embedded Course Video Player & Per-Lesson Review Workspace */}
      <UnitVideoAndReview
        selectedUnitId={activeLessonUnitId}
        onSelectUnit={setActiveLessonUnitId}
        speechSpeed={progress.speechSpeed}
        unitVideoUrls={progress.unitVideoUrls}
        unitReviewBestScores={progress.unitReviewBestScores}
        completedUnits={progress.completedUnits}
        practicedChars={progress.practicedChars}
        onSaveUnitVideoUrl={onSaveUnitVideoUrl}
        onSaveUnitReviewScore={onSaveUnitReviewScore}
        onToggleUnitComplete={onToggleUnitComplete}
        onTogglePracticedChar={onTogglePracticedChar}
        onStartUnitVocab={onStartUnitVocab}
        onStartUnitDialogue={onStartUnitDialogue}
      />

      {/* Full 51-Lesson Playlist Directory */}
      <section className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              Danh sách 51 bài học khóa Giáo trình Hán ngữ
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Chọn bất kỳ bài nào để phát video giảng dạy và làm bài ôn tập tương ứng ngay phía trên.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            <a
              href={`https://youtube.com/playlist?list=${PLAYLIST_ID}`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
            >
              <span>Danh sách phát YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>

            <button
              type="button"
              onClick={() => onNavigate('writing')}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#C82829] hover:text-[#AD1F20] whitespace-nowrap cursor-pointer"
            >
              <PenTool className="w-4 h-4" />
              <span>Luyện viết chữ Hán</span>
            </button>
          </div>
        </div>

        {/* Volume Filter Tabs & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl p-3">
          <div className="flex items-center gap-1 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setVolumeFilter('all')}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                volumeFilter === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              Tất cả (51)
            </button>
            {COURSE_VOLUMES.map((vol) => (
              <button
                key={vol.volume}
                type="button"
                onClick={() => setVolumeFilter(vol.volume)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  volumeFilter === vol.volume
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {vol.label} ({vol.range})
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64 shrink-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài số, chữ Hán, chủ đề..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400"
            />
          </div>
        </div>

        {/* Lesson Cards Grid */}
        {filteredLessons.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Không tìm thấy bài học phù hợp với từ khóa &ldquo;{searchQuery}&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredLessons.map((lesson) => {
              const isDone = progress.completedUnits.includes(lesson.id);
              const isSelected = activeLessonUnitId === lesson.id;
              const bestReview = progress.unitReviewBestScores[lesson.id];

              return (
                <article
                  key={lesson.id}
                  className={`flex flex-col justify-between bg-white border rounded-xl p-5 transition-colors ${
                    isSelected
                      ? 'border-[#C82829] bg-red-50/20'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Unboxed inline metadata row (zero-pill discipline) */}
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 tabular-nums">
                      <div className="flex items-center gap-1.5 min-w-0 truncate">
                        <span className="font-semibold text-slate-700">Bài {lesson.id}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.hskLevel}</span>
                        <span aria-hidden="true">·</span>
                        <span>{lesson.duration}</span>
                        {typeof bestReview === 'number' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-medium text-emerald-700">
                              Ôn {bestReview}/5
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onToggleUnitComplete(lesson.id)}
                        aria-label={
                          isDone ? `Bỏ hoàn thành Bài ${lesson.id}` : `Đánh dấu xong Bài ${lesson.id}`
                        }
                        className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                          isDone ? 'text-emerald-700' : 'text-slate-400 hover:text-slate-700'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        ) : (
                          <Circle className="w-4 h-4" />
                        )}
                      </button>
                    </div>

                    <div className="space-y-1">
                      <div className="font-hanzi text-lg font-bold text-[#C82829] leading-snug">
                        {lesson.hanziTitle}
                      </div>
                      <div className="text-sm font-semibold text-slate-900 leading-snug">
                        {lesson.viTitle}
                      </div>
                      <div className="font-mono text-xs text-slate-500">{lesson.pinyinTitle}</div>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed pt-0.5">
                      {lesson.summary}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs text-slate-500">
                      {lesson.vocab.length} từ · 5 câu ôn tập
                    </span>

                    <button
                      type="button"
                      onClick={() => openUnitVideoAndReview(lesson.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isSelected
                          ? 'bg-[#C82829] text-white hover:bg-[#AD1F20]'
                          : 'bg-slate-900 text-white hover:bg-slate-800'
                      }`}
                    >
                      <PlayCircle className="w-3.5 h-3.5" />
                      <span>{isSelected ? 'Đang mở' : 'Xem & Ôn tập'}</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};

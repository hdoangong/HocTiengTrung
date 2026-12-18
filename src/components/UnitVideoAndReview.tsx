import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Link2,
  PenTool,
  RotateCcw,
  Upload,
  Video,
  Volume2,
  XCircle,
} from 'lucide-react';
import { COURSE_51_LESSONS, COURSE_VOLUMES, PLAYLIST_ID } from '../data/course51Lessons';
import { CourseLesson, LessonVocabItem } from '../types/learning';
import { speakChinese, stopSpeaking } from '../utils/audio';
import { WritingPracticeModal, WritingTargetWord } from './WritingPracticeModal';

interface UnitVideoAndReviewProps {
  selectedUnitId: number;
  onSelectUnit: (unitId: number) => void;
  speechSpeed: 'slow' | 'normal';
  unitVideoUrls: Record<number, string>;
  unitReviewBestScores: Record<number, number>;
  completedUnits: number[];
  practicedChars: string[];
  onSaveUnitVideoUrl: (unitId: number, url: string) => void;
  onSaveUnitReviewScore: (unitId: number, score: number) => void;
  onToggleUnitComplete: (unitId: number) => void;
  onTogglePracticedChar: (char: string) => void;
  onStartUnitVocab: (unitId: number) => void;
  onStartUnitDialogue: (unitId: number) => void;
}

type ReviewQuestion =
  | {
      id: string;
      kind: 'audio' | 'hanzi' | 'vi';
      prompt: string;
      target: LessonVocabItem;
      options: LessonVocabItem[];
    }
  | {
      id: string;
      kind: 'grammar';
      prompt: string;
      correctAnswer: string;
      options: string[];
      explanation: string;
    };

function parseYouTubeEmbedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (url.pathname === '/watch') {
        const id = url.searchParams.get('v');
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
      if (url.pathname.startsWith('/embed/')) {
        const id = url.pathname.split('/embed/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
      if (url.pathname.startsWith('/shorts/')) {
        const id = url.pathname.split('/shorts/')[1]?.split('/')[0];
        return id ? `https://www.youtube.com/embed/${id}?rel=0` : null;
      }
    }
  } catch {
    return null;
  }
  return null;
}

function shuffle<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateLessonReviewQuestions(lesson: CourseLesson): ReviewQuestion[] {
  const sameLessonWords = shuffle(lesson.vocab);

  // Pull extra distractors from neighboring lessons of similar level if a lesson has < 4 unique meanings
  const neighborLessons = COURSE_51_LESSONS.filter(
    (l) => l.id !== lesson.id && Math.abs(l.id - lesson.id) <= 3
  );
  const neighborWords = neighborLessons.flatMap((l) => l.vocab);

  const kinds: ('hanzi' | 'audio' | 'vi' | 'audio')[] = ['hanzi', 'audio', 'vi', 'audio'];

  const vocabQuestions: ReviewQuestion[] = sameLessonWords.slice(0, 4).map((target, idx) => {
    const sameUnitDistractors = lesson.vocab.filter(
      (w) => w.id !== target.id && w.meaning !== target.meaning
    );
    const extraDistractors = neighborWords.filter(
      (w) => w.id !== target.id && w.meaning !== target.meaning
    );

    const pool = [...shuffle(sameUnitDistractors), ...shuffle(extraDistractors)].slice(0, 3);
    const options = shuffle([target, ...pool]);
    const kind = kinds[idx % kinds.length];

    const prompt =
      kind === 'audio'
        ? `Nghe phát âm và chọn nghĩa đúng của từ trong Bài ${lesson.id}:`
        : kind === 'hanzi'
        ? `Chữ Hán trong Bài ${lesson.id} dưới đây có nghĩa là gì?`
        : `Chọn chữ Hán đúng với nghĩa tiếng Việt sau (Bài ${lesson.id}):`;

    return {
      id: `${lesson.id}_${target.id}_${idx}`,
      kind,
      prompt,
      target,
      options,
    };
  });

  const grammarQuestion: ReviewQuestion = {
    id: `${lesson.id}_grammar`,
    kind: 'grammar',
    prompt: lesson.sentenceQuiz.prompt,
    correctAnswer: lesson.sentenceQuiz.correctAnswer,
    options: shuffle([lesson.sentenceQuiz.correctAnswer, ...lesson.sentenceQuiz.distractors]),
    explanation: lesson.sentenceQuiz.explanation,
  };

  return [...vocabQuestions, grammarQuestion];
}

const LESSON_1_COMBINATION_FINALS = ['a', 'o', 'e', 'i', 'u', 'ü', 'ai', 'ei', 'ao', 'ou'] as const;

interface ComboRowData {
  initial: string;
  initialAudio?: string;
  isSpecialRow?: boolean;
  cells: Partial<Record<(typeof LESSON_1_COMBINATION_FINALS)[number], string>>;
}

const LESSON_1_COMBINATION_ROWS: ComboRowData[] = [
  {
    initial: 'b',
    initialAudio: 'bō',
    cells: { a: 'ba', o: 'bo', i: 'bi', u: 'bu', ai: 'bai', ei: 'bei', ao: 'bao' },
  },
  {
    initial: 'p',
    initialAudio: 'pō',
    cells: { a: 'pa', o: 'po', i: 'pi', u: 'pu', ai: 'pai', ei: 'pei', ao: 'pao', ou: 'pou' },
  },
  {
    initial: 'm',
    initialAudio: 'mō',
    cells: { a: 'ma', o: 'mo', e: 'me', i: 'mi', u: 'mu', ai: 'mai', ei: 'mei', ao: 'mao', ou: 'mou' },
  },
  {
    initial: 'f',
    initialAudio: 'fó',
    cells: { a: 'fa', o: 'fo', u: 'fu', ei: 'fei', ou: 'fou' },
  },
  {
    initial: 'd',
    initialAudio: 'dé',
    cells: { a: 'da', e: 'de', i: 'di', u: 'du', ai: 'dai', ei: 'dei', ao: 'dao', ou: 'dou' },
  },
  {
    initial: 't',
    initialAudio: 'tè',
    cells: { a: 'ta', e: 'te', i: 'ti', u: 'tu', ai: 'tai', ao: 'tao', ou: 'tou' },
  },
  {
    initial: 'n',
    initialAudio: 'nè',
    cells: { a: 'na', e: 'ne', i: 'ni', u: 'nu', ü: 'nü', ai: 'nai', ei: 'nei', ao: 'nao', ou: 'nou' },
  },
  {
    initial: 'l',
    initialAudio: 'lè',
    cells: { a: 'la', e: 'le', i: 'li', u: 'lu', ü: 'lü', ai: 'lai', ei: 'lei', ao: 'lao', ou: 'lou' },
  },
  {
    initial: 'g',
    initialAudio: 'gē',
    cells: { a: 'ga', e: 'ge', u: 'gu', ai: 'gai', ei: 'gei', ao: 'gao', ou: 'gou' },
  },
  {
    initial: 'k',
    initialAudio: 'kē',
    cells: { a: 'ka', e: 'ke', u: 'ku', ai: 'kai', ei: 'kei', ao: 'kao', ou: 'kou' },
  },
  {
    initial: 'h',
    initialAudio: 'hē',
    cells: { a: 'ha', e: 'he', u: 'hu', ai: 'hai', ei: 'hei', ao: 'hao', ou: 'hou' },
  },
  {
    initial: '',
    isSpecialRow: true,
    cells: { i: 'yi', u: 'wu', ü: 'yu' },
  },
];

function playLesson1SyllableAudio(syllable: string, speed: 'slow' | 'normal' = 'normal'): void {
  const customMap: Record<string, { hanzi: string; pinyin: string }> = {
    de: { hanzi: '得', pinyin: 'dé' },
    te: { hanzi: '特', pinyin: 'tè' },
    ne: { hanzi: '呢', pinyin: 'ne' },
    le: { hanzi: '勒', pinyin: 'lè' },
    me: { hanzi: '么', pinyin: 'me' },
    ge: { hanzi: '哥', pinyin: 'gē' },
    ke: { hanzi: '棵', pinyin: 'kē' },
    he: { hanzi: '喝', pinyin: 'hē' },
    bo: { hanzi: '波', pinyin: 'bō' },
    po: { hanzi: '坡', pinyin: 'pō' },
    mo: { hanzi: '摸', pinyin: 'mō' },
    fo: { hanzi: '佛', pinyin: 'fó' },
    yi: { hanzi: '一', pinyin: 'yī' },
    wu: { hanzi: '五', pinyin: 'wǔ' },
    yu: { hanzi: '鱼', pinyin: 'yú' },
    nü: { hanzi: '女', pinyin: 'nǚ' },
    lü: { hanzi: '绿', pinyin: 'lǜ' },
  };

  if (customMap[syllable]) {
    speakChinese(customMap[syllable].hanzi, speed, undefined, { fallbackPinyin: customMap[syllable].pinyin });
  } else {
    speakChinese(syllable, speed, undefined, { fallbackPinyin: syllable });
  }
}

export const UnitVideoAndReview: React.FC<UnitVideoAndReviewProps> = ({
  selectedUnitId,
  onSelectUnit,
  speechSpeed,
  unitVideoUrls,
  unitReviewBestScores,
  completedUnits,
  practicedChars,
  onSaveUnitVideoUrl,
  onSaveUnitReviewScore,
  onToggleUnitComplete,
  onTogglePracticedChar,
  onStartUnitVocab,
  onStartUnitDialogue,
}) => {
  const lesson = useMemo(
    () => COURSE_51_LESSONS.find((l) => l.id === selectedUnitId) ?? COURSE_51_LESSONS[0],
    [selectedUnitId]
  );

  const [playerTab, setPlayerTab] = useState<'youtube' | 'summary' | 'custom'>('youtube');
  const [writingWord, setWritingWord] = useState<WritingTargetWord | null>(null);
  const [seekSeconds, setSeekSeconds] = useState<number | null>(null);
  const savedCustomUrl = unitVideoUrls[lesson.id] ?? '';
  const [urlDraft, setUrlDraft] = useState(savedCustomUrl);
  const [localVideoObjectUrl, setLocalVideoObjectUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Per-lesson Review Quiz State
  const [questions, setQuestions] = useState<ReviewQuestion[]>(() =>
    generateLessonReviewQuestions(lesson)
  );
  const [qIdx, setQIdx] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [reviewScore, setReviewScore] = useState(0);
  const [isReviewDone, setIsReviewDone] = useState(false);

  // Reset quiz & custom input when switching lesson
  useEffect(() => {
    stopSpeaking();
    setUrlDraft(unitVideoUrls[lesson.id] ?? '');
    setQuestions(generateLessonReviewQuestions(lesson));
    setQIdx(0);
    setSelectedAnswer(null);
    setReviewScore(0);
    setIsReviewDone(false);
    setPlayerTab('youtube');
    setSeekSeconds(null);
  }, [lesson, unitVideoUrls]);

  useEffect(() => {
    return () => {
      stopSpeaking();
      if (localVideoObjectUrl) {
        URL.revokeObjectURL(localVideoObjectUrl);
      }
    };
  }, [localVideoObjectUrl]);

  const defaultEmbedUrl =
    seekSeconds !== null
      ? `https://www.youtube.com/embed/${lesson.videoId}?list=${PLAYLIST_ID}&start=${seekSeconds}&autoplay=1&rel=0`
      : `https://www.youtube.com/embed/${lesson.videoId}?list=${PLAYLIST_ID}&rel=0`;
  const youtubeWatchUrl = `https://www.youtube.com/watch?v=${lesson.videoId}&list=${PLAYLIST_ID}`;
  const customEmbedUrl = useMemo(() => parseYouTubeEmbedUrl(savedCustomUrl), [savedCustomUrl]);

  const handleSaveCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveUnitVideoUrl(lesson.id, urlDraft.trim());
    if (localVideoObjectUrl) {
      URL.revokeObjectURL(localVideoObjectUrl);
      setLocalVideoObjectUrl(null);
    }
  };

  const handleSelectLocalVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (localVideoObjectUrl) {
      URL.revokeObjectURL(localVideoObjectUrl);
    }
    const objUrl = URL.createObjectURL(file);
    setLocalVideoObjectUrl(objUrl);
    setPlayerTab('custom');
  };

  // Review quiz handlers
  const activeQ = questions[qIdx];
  const hasAnswered = selectedAnswer !== null;

  const isAnswerCorrect = useMemo(() => {
    if (!activeQ || selectedAnswer === null) return false;
    if (activeQ.kind === 'grammar') {
      return selectedAnswer === activeQ.correctAnswer;
    }
    return selectedAnswer === activeQ.target.id;
  }, [activeQ, selectedAnswer]);

  const handleChooseAnswer = (value: string) => {
    if (hasAnswered || !activeQ) return;
    setSelectedAnswer(value);
    const correct =
      activeQ.kind === 'grammar'
        ? value === activeQ.correctAnswer
        : value === activeQ.target.id;
    if (correct) {
      setReviewScore((prev) => prev + 1);
    }
  };

  const handleNextQuestion = () => {
    if (qIdx + 1 >= questions.length) {
      setIsReviewDone(true);
      onSaveUnitReviewScore(lesson.id, reviewScore);
    } else {
      setQIdx((prev) => prev + 1);
      setSelectedAnswer(null);
    }
  };

  const handleRestartReview = () => {
    setQuestions(generateLessonReviewQuestions(lesson));
    setQIdx(0);
    setSelectedAnswer(null);
    setReviewScore(0);
    setIsReviewDone(false);
  };

  const bestScore = unitReviewBestScores[lesson.id];
  const isLessonCompleted = completedUnits.includes(lesson.id);

  return (
    <section
      id="lesson-video-review"
      aria-label="Video khóa học và ôn tập theo nội dung bài"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-8 space-y-6"
    >
      {/* Header with Lesson Navigator (1..51) */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium tabular-nums">
            <span>Bài {lesson.id} / 51</span>
            <span aria-hidden="true">·</span>
            <span>Quyển {lesson.volume}</span>
            <span aria-hidden="true">·</span>
            <span>{lesson.hskLevel}</span>
            <span aria-hidden="true">·</span>
            <span>Thời lượng {lesson.duration}</span>
          </div>

          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 leading-snug">
            Bài {lesson.id}:{' '}
            <span className="font-hanzi text-[#C82829]">{lesson.hanziTitle}</span>{' '}
            <span className="font-normal text-slate-600 text-lg">— {lesson.viTitle}</span>
          </h2>
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onSelectUnit(Math.max(1, lesson.id - 1))}
            disabled={lesson.id === 1}
            className="inline-flex items-center justify-center gap-1 h-10 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-35 rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden xs:inline">Bài trước</span>
          </button>

          <select
            aria-label="Chọn bài học nhanh"
            value={lesson.id}
            onChange={(e) => onSelectUnit(Number(e.target.value))}
            className="flex-1 sm:flex-none h-10 px-3 py-2 text-xs sm:text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl max-w-full sm:max-w-[280px] cursor-pointer shadow-xs"
          >
            {COURSE_VOLUMES.map((vol) => (
              <optgroup key={vol.volume} label={`${vol.label} (${vol.range})`}>
                {COURSE_51_LESSONS.filter((l) => l.volume === vol.volume).map((l) => (
                  <option key={l.id} value={l.id}>
                    Bài {l.id}: {l.hanziTitle} — {l.viTitle}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>

          <button
            type="button"
            onClick={() => onSelectUnit(Math.min(51, lesson.id + 1))}
            disabled={lesson.id === 51}
            className="inline-flex items-center justify-center gap-1 h-10 px-3 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-35 rounded-xl transition-colors whitespace-nowrap cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <span className="hidden xs:inline">Bài tiếp</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Embedded Course Video (Left 7 cols) + Per-Lesson Review Quiz (Right 5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT: Video & Core Lesson Notes */}
        <div className="lg:col-span-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setPlayerTab('youtube')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  playerTab === 'youtube'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Video khóa học
              </button>
              <button
                type="button"
                onClick={() => setPlayerTab('summary')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  playerTab === 'summary'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Từ vựng &amp; Ngữ pháp ({lesson.vocab.length})
              </button>
              <button
                type="button"
                onClick={() => setPlayerTab('custom')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  playerTab === 'custom'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Video riêng / MP4
              </button>
            </div>

            <a
              href={youtubeWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#C82829] transition-colors whitespace-nowrap"
            >
              <span>Mở trên YouTube</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {playerTab === 'youtube' && (
            <div className="space-y-4">
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-950">
                <iframe
                  key={`${lesson.videoId}-${seekSeconds ?? 'base'}`}
                  src={defaultEmbedUrl}
                  title={`Bài ${lesson.id}: ${lesson.hanziTitle} — ${lesson.viTitle}`}
                  className="w-full h-full"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>

              {lesson.chapters && lesson.chapters.length > 0 && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-slate-900">
                      Mục lục video Bài {lesson.id} (bấm mốc thời gian để nhảy tới phần học)
                    </h3>
                    <span className="text-xs text-slate-500 tabular-nums">
                      {lesson.chapters.length} phần
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[210px] overflow-y-auto pr-1">
                    {lesson.chapters.map((ch) => {
                      const isActiveChapter = seekSeconds === ch.seconds;
                      return (
                        <button
                          key={ch.time}
                          type="button"
                          onClick={() => setSeekSeconds(ch.seconds)}
                          className={`flex items-start gap-2.5 px-3 py-2 rounded-lg border text-left transition-colors cursor-pointer ${
                            isActiveChapter
                              ? 'bg-[#C82829]/5 border-[#C82829] text-slate-900'
                              : 'bg-white border-slate-200 hover:border-slate-300 text-slate-700'
                          }`}
                        >
                          <span className="font-mono text-[11px] font-semibold text-[#C82829] tabular-nums shrink-0 mt-0.5">
                            {ch.time}
                          </span>
                          <span className="text-xs leading-snug">{ch.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Compact Lesson Summary & Audio Vocab Preview under Video */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 sm:p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                      Nội dung trọng tâm Bài {lesson.id} ({lesson.vocab.length} từ vựng)
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{lesson.summary}</p>
                  </div>
                </div>

                {lesson.id === 1 && (
                  <div className="bg-white border border-rose-200 rounded-xl p-4 sm:p-5 space-y-4 my-3 shadow-xs">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                      <div>
                        <span className="text-xs font-semibold uppercase tracking-wider text-[#C82829]">
                          I. Ngữ âm (trang 24)
                        </span>
                        <h4 className="text-sm font-bold text-slate-900 mt-0.5">1. Thanh mẫu</h4>
                      </div>
                      <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-1 rounded-full">
                        Bấm vào mỗi chữ để nghe phát âm
                      </span>
                    </div>

                    <div className="space-y-4 text-xs text-slate-700">
                      {/* Âm môi */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between font-medium text-slate-800">
                          <div className="flex items-center gap-2">
                            <span>- Âm môi: b, p, m</span>
                            <span className="text-sky-500 font-mono text-xs">--- ua</span>
                          </div>
                          <span className="text-red-500 text-sm" title="Môi">👄</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => speakChinese('bō', speechSpeed, undefined, { fallbackPinyin: 'bō' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">b</span>
                              <span className="text-slate-600 font-mono text-xs">( p )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('pō', speechSpeed, undefined, { fallbackPinyin: 'pō' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">p</span>
                              <span className="text-slate-600 font-mono text-xs">( p )* 💨</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('mō', speechSpeed, undefined, { fallbackPinyin: 'mō' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">m</span>
                              <span className="text-slate-600 font-mono text-xs">( m )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>
                        </div>
                      </div>

                      {/* Âm môi răng */}
                      <div className="space-y-2.5 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between font-medium text-slate-800">
                          <div className="flex items-center gap-2">
                            <span>- Âm môi răng: f</span>
                            <span className="text-sky-500 font-mono text-xs">--- ua</span>
                          </div>
                          <span className="text-amber-800 text-sm" title="Môi răng">👄</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => speakChinese('fó', speechSpeed, undefined, { fallbackPinyin: 'fó' })}
                            className="flex items-center justify-between p-2.5 bg-amber-50/50 hover:bg-amber-100/70 border border-amber-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-amber-700 group-hover:scale-110 transition-transform">f</span>
                              <span className="text-slate-600 font-mono text-xs">( ph )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-amber-700" />
                          </button>
                        </div>
                      </div>

                      {/* Âm đầu lưỡi */}
                      <div className="space-y-2.5 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between font-medium text-slate-800">
                          <div className="flex items-center gap-2">
                            <span>- Âm đầu lưỡi: d, t, n, l</span>
                            <span className="text-sky-500 font-mono text-xs">--- ưa</span>
                          </div>
                          <span className="text-rose-500 text-sm" title="Đầu lưỡi">👅</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                          <button
                            type="button"
                            onClick={() => speakChinese('dé', speechSpeed, undefined, { fallbackPinyin: 'dé' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">d</span>
                              <span className="text-slate-600 font-mono text-xs">( t )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('tè', speechSpeed, undefined, { fallbackPinyin: 'tè' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">t</span>
                              <span className="text-slate-600 font-mono text-xs">( th )* 💨</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('nè', speechSpeed, undefined, { fallbackPinyin: 'nè' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">n</span>
                              <span className="text-slate-600 font-mono text-xs">( n )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('lè', speechSpeed, undefined, { fallbackPinyin: 'lè' })}
                            className="flex items-center justify-between p-2.5 bg-rose-50/50 hover:bg-rose-100/70 border border-rose-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">l</span>
                              <span className="text-slate-600 font-mono text-xs">( l )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-[#C82829]" />
                          </button>
                        </div>
                      </div>

                      {/* Âm cuống lưỡi */}
                      <div className="space-y-2.5 pt-2 border-t border-slate-100">
                        <div className="flex items-center justify-between font-medium text-slate-800">
                          <div className="flex items-center gap-2">
                            <span>- Âm cuống lưỡi: g, k, h</span>
                            <span className="text-sky-500 font-mono text-xs">--- ưa</span>
                          </div>
                          <span className="text-indigo-500 text-sm" title="Cuống lưỡi">🗣️</span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <button
                            type="button"
                            onClick={() => speakChinese('gē', speechSpeed, undefined, { fallbackPinyin: 'gē' })}
                            className="flex items-center justify-between p-2.5 bg-indigo-50/50 hover:bg-indigo-100/70 border border-indigo-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-indigo-700 group-hover:scale-110 transition-transform">g</span>
                              <span className="text-slate-600 font-mono text-xs">( c )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-indigo-700" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('kē', speechSpeed, undefined, { fallbackPinyin: 'kē' })}
                            className="flex items-center justify-between p-2.5 bg-indigo-50/50 hover:bg-indigo-100/70 border border-indigo-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-indigo-700 group-hover:scale-110 transition-transform">k</span>
                              <span className="text-slate-600 font-mono text-xs">( kh )* 💨</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-indigo-700" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('hē', speechSpeed, undefined, { fallbackPinyin: 'hē' })}
                            className="flex items-center justify-between p-2.5 bg-indigo-50/50 hover:bg-indigo-100/70 border border-indigo-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-indigo-700 group-hover:scale-110 transition-transform">h</span>
                              <span className="text-slate-600 font-mono text-xs">( h )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-indigo-700" />
                          </button>
                        </div>
                      </div>

                      {/* 2. Vận mẫu */}
                      <div className="space-y-3 pt-4 border-t border-slate-200 mt-4">
                        <h4 className="text-sm font-bold text-slate-900">2. Vận mẫu</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => speakChinese('a', speechSpeed, undefined, { fallbackPinyin: 'a' })}
                            className="flex items-center justify-between p-2.5 bg-emerald-50/50 hover:bg-emerald-100/70 border border-emerald-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-emerald-700 group-hover:scale-110 transition-transform">a</span>
                              <span className="text-slate-600 font-mono text-xs">( a )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-emerald-700" />
                          </button>

                          <button
                            type="button"
                            onClick={() => speakChinese('o', speechSpeed, undefined, { fallbackPinyin: 'o' })}
                            className="flex items-center justify-between p-2.5 bg-emerald-50/50 hover:bg-emerald-100/70 border border-emerald-100 rounded-lg transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-emerald-700 group-hover:scale-110 transition-transform">o</span>
                              <span className="text-slate-600 font-mono text-xs">( uô )</span>
                            </div>
                            <Volume2 className="w-4 h-4 text-emerald-700" />
                          </button>
                        </div>

                        {/* e vận mẫu rule */}
                        <div className="p-3 bg-emerald-50/30 border border-emerald-100 rounded-lg space-y-2 mt-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-base font-bold text-emerald-700">e</span>
                              <span className="text-slate-600 text-xs">:</span>
                            </div>
                            <span className="text-xs text-slate-500 font-medium">Quy tắc đọc vận mẫu e</span>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                            <div className="p-2 bg-white border border-emerald-100 rounded flex items-center justify-between">
                              <div>
                                <span className="font-semibold text-emerald-800">( ơ )</span> khi đi với <span className="text-sky-600 font-bold">d, n, l, m</span>
                              </div>
                              <span className="text-slate-500 font-mono">tơ, nơ, lơ, mơ</span>
                            </div>
                            <div className="p-2 bg-white border border-emerald-100 rounded flex items-center justify-between">
                              <div>
                                <span className="font-semibold text-emerald-800">( ưa )</span> các trường hợp khác
                              </div>
                              <span className="text-slate-500">ưa</span>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1">
                            {([
                              { syllable: 'de', hanzi: '得', pinyin: 'dé' },
                              { syllable: 'ne', hanzi: '呢', pinyin: 'ne' },
                              { syllable: 'le', hanzi: '勒', pinyin: 'lè' },
                              { syllable: 'me', hanzi: '么', pinyin: 'me' },
                            ] as const).map(({ syllable, hanzi, pinyin }) => (
                              <button
                                key={syllable}
                                type="button"
                                onClick={() => speakChinese(hanzi, speechSpeed, undefined, { fallbackPinyin: pinyin })}
                                className="flex items-center justify-between p-2 bg-white hover:bg-emerald-50 border border-emerald-100 rounded-md transition-colors cursor-pointer group"
                              >
                                <span className="font-mono font-bold text-emerald-700 group-hover:scale-110 transition-transform">{syllable}</span>
                                <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* i, u, ü vận mẫu rules */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mt-2">
                          {/* i rule */}
                          <div className="p-3 bg-emerald-50/30 border border-emerald-100 rounded-lg space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-mono text-base font-bold text-emerald-700">i</span>
                              <span className="text-xs text-slate-500 font-medium">Quy tắc đọc i</span>
                            </div>
                            <div className="space-y-1.5 text-xs">
                              <div className="p-1.5 bg-white border border-emerald-100 rounded flex items-center justify-between">
                                <span className="font-semibold text-emerald-800">( i )</span>
                                <span className="text-slate-500">thông thường</span>
                              </div>
                              <div className="p-1.5 bg-white border border-emerald-100 rounded flex flex-col gap-0.5">
                                <div className="flex items-center justify-between">
                                  <span className="font-semibold text-emerald-800">( ư )</span>
                                  <span className="text-sky-600 font-bold text-[11px]">Z, ZH, S, SH, C, CH, R</span>
                                </div>
                              </div>
                            </div>
                            <div className="pt-1">
                              <button
                                type="button"
                                onClick={() => speakChinese('yi', speechSpeed, undefined, { fallbackPinyin: 'yī' })}
                                className="w-full flex items-center justify-between p-2 bg-white hover:bg-emerald-50 border border-emerald-100 rounded-md transition-colors cursor-pointer group"
                              >
                                <span className="font-mono font-bold text-emerald-700 group-hover:scale-110 transition-transform">i (yi)</span>
                                <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                              </button>
                            </div>
                          </div>

                          {/* u rule */}
                          <div className="p-3 bg-emerald-50/30 border border-emerald-100 rounded-lg space-y-2 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-base font-bold text-emerald-700">u</span>
                                <span className="text-xs text-slate-500 font-medium">Vận mẫu u</span>
                              </div>
                              <div className="p-1.5 bg-white border border-emerald-100 rounded flex items-center justify-between mt-2 text-xs">
                                <span className="font-semibold text-emerald-800">( u )</span>
                                <span className="text-slate-500">như u</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakChinese('wu', speechSpeed, undefined, { fallbackPinyin: 'wū' })}
                              className="w-full flex items-center justify-between p-2 bg-white hover:bg-emerald-50 border border-emerald-100 rounded-md transition-colors cursor-pointer group"
                            >
                              <span className="font-mono font-bold text-emerald-700 group-hover:scale-110 transition-transform">u (wu)</span>
                              <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                            </button>
                          </div>

                          {/* ü rule */}
                          <div className="p-3 bg-emerald-50/30 border border-emerald-100 rounded-lg space-y-2 flex flex-col justify-between">
                            <div>
                              <div className="flex items-center justify-between">
                                <span className="font-mono text-base font-bold text-emerald-700">ü</span>
                                <span className="text-xs text-slate-500 font-medium">Vận mẫu ü</span>
                              </div>
                              <div className="p-1.5 bg-white border border-emerald-100 rounded flex items-center justify-between mt-2 text-xs">
                                <span className="font-semibold text-emerald-800">( uy )</span>
                                <span className="text-slate-500">như uy</span>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => speakChinese('yu', speechSpeed, undefined, { fallbackPinyin: 'yū' })}
                              className="w-full flex items-center justify-between p-2 bg-white hover:bg-emerald-50 border border-emerald-100 rounded-md transition-colors cursor-pointer group"
                            >
                              <span className="font-mono font-bold text-emerald-700 group-hover:scale-110 transition-transform">ü (yu)</span>
                              <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                            </button>
                          </div>
                        </div>

                        {/* Compound Finals: ai, ei, ao, ou */}
                        <div className="space-y-2.5 pt-4 border-t border-slate-200 mt-4">
                          <h4 className="text-sm font-bold text-slate-900">3. Vận mẫu kép (ai, ei, ao, ou)</h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
                            {[
                              { pinyin: 'ai', label: 'ai', viet: 'ai' },
                              { pinyin: 'ei', label: 'ei', viet: 'ây' },
                              { pinyin: 'ao', label: 'ao', viet: 'ao' },
                              { pinyin: 'ou', label: 'ou', viet: 'âu' },
                            ].map((item) => (
                              <button
                                key={item.pinyin}
                                type="button"
                                onClick={() => speakChinese(item.pinyin, speechSpeed, undefined, { fallbackPinyin: item.pinyin })}
                                className="flex items-center justify-between p-2.5 bg-emerald-50/50 hover:bg-emerald-100/70 border border-emerald-100 rounded-lg transition-colors cursor-pointer group"
                              >
                                <div className="flex items-center gap-2">
                                  <span className="font-mono text-base font-bold text-emerald-700 group-hover:scale-110 transition-transform">{item.pinyin}</span>
                                  <span className="text-slate-600 font-mono text-xs">( {item.viet} )</span>
                                </div>
                                <Volume2 className="w-4 h-4 text-emerald-700" />
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* 4. Bảng tổng hợp Thanh mẫu & Vận mẫu */}
                        <div className="space-y-3 pt-5 border-t border-slate-200 mt-5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-sm font-bold text-slate-900">4. Bảng tổng hợp Thanh mẫu & Vận mẫu</h4>
                            <span className="text-[11px] text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full">
                              Bấm vào ô để nghe
                            </span>
                          </div>

                          <div className="bg-white border border-slate-300 rounded-lg overflow-hidden shadow-xs">
                            {/* Thanh mẫu Header */}
                            <div className="bg-slate-100 border-b border-slate-300 px-4 py-2 text-center font-bold text-slate-800 text-xs uppercase tracking-wider">
                              Thanh mẫu
                            </div>
                            <div className="grid grid-cols-4 divide-x divide-y divide-slate-300 text-center text-xs">
                              {[
                                { symbol: 'b', note: '[bua]', audio: 'bō' },
                                { symbol: 'p*', note: '[pua]', audio: 'pō' },
                                { symbol: 'm', note: '[mua]', audio: 'mō' },
                                { symbol: 'f', note: '[phua]', audio: 'fó' },
                                { symbol: 'd', note: '[tưa]', audio: 'dé' },
                                { symbol: 't*', note: '[thưa]', audio: 'tè' },
                                { symbol: 'n', note: '[nưa]', audio: 'nè' },
                                { symbol: 'l', note: '[lưa]', audio: 'lè' },
                                { symbol: 'g', note: '[gưa]', audio: 'gē' },
                                { symbol: 'k*', note: '[khưa]', audio: 'kē' },
                                { symbol: 'h', note: '[khưa/hưa]', audio: 'hē' },
                                { symbol: '', note: '', audio: '' },
                              ].map((item, idx) => item.symbol ? (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => speakChinese(item.audio, speechSpeed, undefined, { fallbackPinyin: item.audio })}
                                  className="p-3 bg-white hover:bg-rose-50 transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5 group"
                                >
                                  <span className="font-mono text-base font-bold text-[#C82829] group-hover:scale-110 transition-transform">{item.symbol}</span>
                                  <span className="text-[11px] text-slate-500 font-mono">{item.note}</span>
                                </button>
                              ) : (
                                <div key={idx} className="p-3 bg-slate-50/50"></div>
                              ))}
                            </div>

                            {/* Vận mẫu Header */}
                            <div className="bg-slate-100 border-y border-slate-300 px-4 py-2 text-center font-bold text-slate-800 text-xs uppercase tracking-wider">
                              Vận mẫu
                            </div>
                            <div className="grid grid-cols-6 divide-x divide-y divide-slate-300 text-center text-xs">
                              {[
                                { symbol: 'a', note: '[a]', audio: 'a' },
                                { symbol: 'o', note: '[ua]', audio: 'o' },
                                { symbol: 'e', note: '[ơ/ưa]', audio: 'de' },
                                { symbol: 'i', note: '[i/ư]', audio: 'yi' },
                                { symbol: 'u', note: '[u]', audio: 'wu' },
                                { symbol: 'ü', note: '[uy]', audio: 'yu' },
                                { symbol: 'ai', note: '[ai]', audio: 'ai' },
                                { symbol: 'ei', note: '[ây]', audio: 'ei' },
                                { symbol: 'ao', note: '[ao]', audio: 'ao' },
                                { symbol: 'ou', note: '[âu]', audio: 'ou' },
                                { symbol: '', note: '', audio: '' },
                                { symbol: '', note: '', audio: '' },
                              ].map((item, idx) => item.symbol ? (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => speakChinese(item.audio, speechSpeed, undefined, { fallbackPinyin: item.audio })}
                                  className="p-3 bg-white hover:bg-emerald-50 transition-colors cursor-pointer flex flex-col items-center justify-center gap-0.5 group"
                                >
                                  <span className="font-mono text-base font-bold text-emerald-700 group-hover:scale-110 transition-transform">{item.symbol}</span>
                                  <span className="text-[11px] text-slate-500 font-mono">{item.note}</span>
                                </button>
                              ) : (
                                <div key={idx} className="p-3 bg-slate-50/50"></div>
                              ))}
                            </div>
                          </div>
                        </div>

                        {/* 5. Bảng ghép âm Thanh mẫu & Vận mẫu (Bài 1) */}
                        <div className="space-y-3 pt-5 border-t border-slate-200 mt-5">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                            <div>
                              <h4 className="text-sm font-bold text-slate-900">
                                5. Bảng ghép âm Thanh mẫu & Vận mẫu (Bài 1)
                              </h4>
                              <p className="text-[11px] text-slate-500 mt-0.5">
                                Bấm vào bất kỳ ô âm tiết, thanh mẫu hoặc vận mẫu nào để nghe phát âm
                              </p>
                            </div>
                            <span className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-full self-start sm:self-auto font-medium">
                              👆 Bấm vào ô để nghe đọc
                            </span>
                          </div>

                          <div className="overflow-x-auto rounded-lg border border-amber-300 shadow-xs bg-white">
                            <table className="w-full border-collapse text-center select-none text-xs">
                              <thead>
                                <tr>
                                  <th className="w-12 min-w-12 bg-[#FDE68A] border-r border-b border-amber-300 py-2.5 px-2"></th>
                                  {LESSON_1_COMBINATION_FINALS.map((final) => (
                                    <th
                                      key={final}
                                      onClick={() => playLesson1SyllableAudio(final, speechSpeed)}
                                      className="min-w-12 bg-[#FDE68A] hover:bg-amber-300 border-r border-b border-amber-300 py-2.5 px-1 font-mono text-sm font-semibold text-amber-900 cursor-pointer transition-colors"
                                      title={`Nghe vận mẫu ${final}`}
                                    >
                                      {final}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {LESSON_1_COMBINATION_ROWS.map((row, rIdx) => (
                                  <tr key={rIdx} className="hover:bg-amber-50/30 transition-colors">
                                    <td
                                      onClick={() => {
                                        if (row.initialAudio) {
                                          speakChinese(row.initialAudio, speechSpeed, undefined, { fallbackPinyin: row.initialAudio });
                                        }
                                      }}
                                      className={`border-r border-b border-amber-300 py-2 px-2 font-mono text-sm font-semibold text-amber-900 ${
                                        row.initial
                                          ? 'bg-[#FDE68A] hover:bg-amber-300 cursor-pointer transition-colors'
                                          : 'bg-[#FDE68A]'
                                      }`}
                                      title={row.initial ? `Nghe thanh mẫu ${row.initial}` : undefined}
                                    >
                                      {row.initial}
                                    </td>
                                    {LESSON_1_COMBINATION_FINALS.map((final) => {
                                      const syllable = row.cells[final];
                                      if (!syllable) {
                                        return (
                                          <td
                                            key={final}
                                            className="border-r border-b border-slate-200 bg-slate-50/50 py-2 px-1"
                                          />
                                        );
                                      }
                                      return (
                                        <td
                                          key={final}
                                          onClick={() => playLesson1SyllableAudio(syllable, speechSpeed)}
                                          className={`border-r border-b border-slate-300 py-2 px-1 font-mono text-sm cursor-pointer transition-all hover:bg-rose-50 hover:font-bold ${
                                            row.isSpecialRow
                                              ? 'text-blue-600 font-semibold'
                                              : 'text-[#C82829] font-medium'
                                          }`}
                                          title={`Nghe: ${syllable}`}
                                        >
                                          {syllable}
                                        </td>
                                      );
                                    })}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[360px] overflow-y-auto pr-1">
                  {lesson.vocab.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-2 px-3.5 py-2.5 bg-white border border-slate-200 rounded-lg"
                    >
                      <div className="min-w-0">
                        <div className="flex items-baseline gap-2">
                          <span className="font-hanzi text-base font-semibold text-slate-900">
                            {item.hanzi}
                          </span>
                          <span className="font-mono text-xs text-slate-500">{item.pinyin}</span>
                        </div>
                        <div className="text-xs text-slate-600 truncate mt-0.5">{item.meaning}</div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            speakChinese(item.hanzi, speechSpeed, undefined, {
                              fallbackPinyin: item.pinyin,
                            })
                          }
                          aria-label={`Nghe phát âm ${item.hanzi}`}
                          className="p-1.5 text-slate-600 hover:text-[#C82829] bg-slate-100 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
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
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-[#C82829] bg-slate-100 hover:bg-red-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <PenTool className="w-3 h-3" />
                          <span>Luyện viết</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {playerTab === 'summary' && (
            <div className="border border-slate-200 rounded-xl p-5 space-y-5 bg-slate-50">
              <div className="space-y-2">
                <div className="text-xs font-medium text-slate-500">
                  Ngữ pháp &amp; ghi chú Bài {lesson.id}
                </div>
                <p className="text-sm text-slate-700 leading-relaxed">{lesson.summary}</p>
                <ul className="space-y-1.5 pt-1">
                  {lesson.grammarPoints.map((pt, i) => (
                    <li key={i} className="text-xs text-slate-700 leading-relaxed flex gap-2">
                      <span className="font-mono font-semibold text-[#C82829]">0{i + 1}.</span>
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <div className="text-xs font-medium text-slate-500">
                  Từ vựng cốt lõi (nhấn để nghe phát âm)
                </div>
                {lesson.vocab.map((item) => (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-lg p-3.5 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-baseline gap-2.5">
                        <span className="font-hanzi text-xl font-bold text-slate-900">
                          {item.hanzi}
                        </span>
                        <span className="font-mono text-xs text-[#C82829] font-medium">
                          {item.pinyin}
                        </span>
                        <span className="text-xs text-slate-500">Hán-Việt: {item.hanViet}</span>
                      </div>
                      <div className="text-sm font-medium text-slate-800">{item.meaning}</div>
                      <div className="text-xs text-slate-500 pt-0.5">
                        <span className="font-hanzi text-slate-700">{item.exampleHanzi}</span>{' '}
                        <span>({item.examplePinyin})</span> — {item.exampleVi}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          speakChinese(`${item.hanzi}。${item.exampleHanzi}`, speechSpeed, undefined, {
                            fallbackPinyin: item.pinyin,
                          })
                        }
                        aria-label={`Nghe từ ${item.hanzi}`}
                        className="p-2 text-slate-600 hover:text-[#C82829] bg-slate-100 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                      >
                        <Volume2 className="w-4 h-4" />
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
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-red-50 hover:text-[#C82829] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <PenTool className="w-3.5 h-3.5" />
                        <span>Luyện viết</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {lesson.id <= 6 && (
                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => onStartUnitVocab(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Mở thẻ từ vựng mở rộng</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartUnitDialogue(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Luyện hội thoại Bài {lesson.id}</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {playerTab === 'custom' && (
            <div className="space-y-4">
              <div className="aspect-video w-full rounded-xl overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center">
                {localVideoObjectUrl ? (
                  <video
                    src={localVideoObjectUrl}
                    controls
                    className="w-full h-full object-contain"
                  />
                ) : customEmbedUrl ? (
                  <iframe
                    src={customEmbedUrl}
                    title={`Video tùy chỉnh Bài ${lesson.id}`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : savedCustomUrl ? (
                  <video src={savedCustomUrl} controls className="w-full h-full object-contain" />
                ) : (
                  <div className="p-6 text-center space-y-2 max-w-sm">
                    <Video className="w-8 h-8 text-slate-500 mx-auto" />
                    <p className="text-sm font-medium text-slate-200">
                      Gắn video bài giảng cá nhân (tùy chọn)
                    </p>
                    <p className="text-xs text-slate-400">
                      Video mặc định từ danh sách phát đã sẵn sàng ở tab &ldquo;Video khóa học&rdquo;.
                    </p>
                  </div>
                )}
              </div>

              <form
                onSubmit={handleSaveCustomUrl}
                className="flex flex-col sm:flex-row gap-2 bg-slate-50 border border-slate-200 rounded-xl p-3"
              >
                <div className="relative flex-1">
                  <Link2 className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    value={urlDraft}
                    onChange={(e) => setUrlDraft(e.target.value)}
                    placeholder={`Dán link YouTube hoặc MP4 khác cho Bài ${lesson.id}...`}
                    className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <button
                  type="submit"
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Lưu link
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="video/*"
                  onChange={handleSelectLocalVideo}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>Chọn file MP4</span>
                </button>
              </form>
            </div>
          )}
        </div>

        {/* RIGHT: Tailored Per-Lesson Review Quiz ("Ôn tập theo nội dung Bài X") */}
        <div className="lg:col-span-5 bg-slate-50 border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-slate-900">
                Ôn tập sau Bài {lesson.id}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Kiểm tra từ vựng &amp; ngữ pháp bài{' '}
                <span className="font-hanzi font-medium text-slate-700">{lesson.hanziTitle}</span>
              </p>
            </div>

            {typeof bestScore === 'number' && (
              <span className="font-mono text-xs font-semibold text-emerald-700 tabular-nums shrink-0">
                Cao nhất: {bestScore}/{questions.length}
              </span>
            )}
          </div>

          {!isReviewDone && activeQ ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between text-xs text-slate-500 tabular-nums">
                <span>
                  Câu {qIdx + 1} / {questions.length}{' '}
                  {activeQ.kind === 'grammar' ? '· Ngữ pháp & Mẫu câu' : '· Từ vựng bài học'}
                </span>
                <span>Điểm: {reviewScore}</span>
              </div>

              <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#C82829] transition-transform duration-200 origin-left"
                  style={{
                    width: '100%',
                    transform: `scaleX(${(qIdx + 1) / questions.length})`,
                  }}
                />
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-4 text-center space-y-2">
                <p className="text-xs font-medium text-slate-600 leading-relaxed">
                  {activeQ.prompt}
                </p>

                {activeQ.kind === 'hanzi' && (
                  <div className="py-1">
                    <div className="font-hanzi text-4xl font-bold text-slate-900">
                      {activeQ.target.hanzi}
                    </div>
                    <div className="font-mono text-xs text-slate-500 mt-1">
                      {activeQ.target.pinyin}
                    </div>
                  </div>
                )}

                {activeQ.kind === 'vi' && (
                  <div className="py-2">
                    <div className="font-display text-xl font-bold text-slate-900">
                      {activeQ.target.meaning}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      Hán-Việt: {activeQ.target.hanViet}
                    </div>
                  </div>
                )}

                {activeQ.kind === 'audio' && (
                  <div className="py-2 flex justify-center">
                    <button
                      type="button"
                      onClick={() =>
                        speakChinese(activeQ.target.hanzi, speechSpeed, undefined, {
                          fallbackPinyin: activeQ.target.pinyin,
                        })
                      }
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-lg transition-colors cursor-pointer"
                    >
                      <Volume2 className="w-4 h-4" />
                      <span>Nghe phát âm</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Answer Options */}
              {activeQ.kind === 'grammar' ? (
                <div className="space-y-2">
                  {activeQ.options.map((optText, i) => {
                    const isSelected = selectedAnswer === optText;
                    const isRight = optText === activeQ.correctAnswer;

                    let cls =
                      'bg-white border-slate-200 text-slate-900 hover:border-slate-300';
                    if (hasAnswered) {
                      if (isRight) {
                        cls = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                      } else if (isSelected && !isRight) {
                        cls = 'bg-red-50 border-red-600 text-red-950';
                      } else {
                        cls = 'bg-white/60 border-slate-200 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={i}
                        type="button"
                        disabled={hasAnswered}
                        onClick={() => handleChooseAnswer(optText)}
                        className={`w-full px-4 py-2.5 rounded-lg border text-left text-xs sm:text-sm font-medium transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {optText}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-2">
                  {activeQ.options.map((opt) => {
                    const isSelected = selectedAnswer === opt.id;
                    const isRight = opt.id === activeQ.target.id;

                    let cls =
                      'bg-white border-slate-200 text-slate-900 hover:border-slate-300';
                    if (hasAnswered) {
                      if (isRight) {
                        cls = 'bg-emerald-50 border-emerald-600 text-emerald-950';
                      } else if (isSelected && !isRight) {
                        cls = 'bg-red-50 border-red-600 text-red-950';
                      } else {
                        cls = 'bg-white/60 border-slate-200 text-slate-400';
                      }
                    }

                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={hasAnswered}
                        onClick={() => handleChooseAnswer(opt.id)}
                        className={`w-full px-4 py-2.5 rounded-lg border text-left transition-colors cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        {activeQ.kind === 'vi' ? (
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-hanzi text-lg font-semibold">{opt.hanzi}</span>
                            <span className="font-mono text-xs text-slate-500">{opt.pinyin}</span>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-medium">{opt.meaning}</span>
                            {hasAnswered && (
                              <span className="font-hanzi text-sm text-slate-600">
                                {opt.hanzi} ({opt.pinyin})
                              </span>
                            )}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {hasAnswered && (
                <div
                  className={`p-3.5 rounded-lg border flex items-center justify-between gap-3 ${
                    isAnswerCorrect
                      ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                      : 'bg-red-50 border-red-200 text-red-900'
                  }`}
                >
                  <div className="flex items-start gap-2 min-w-0">
                    {isAnswerCorrect ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                    )}
                    <div className="text-xs leading-relaxed">
                      <span className="font-semibold">
                        {isAnswerCorrect ? 'Chính xác!' : 'Chưa đúng.'}
                      </span>{' '}
                      {activeQ.kind === 'grammar' ? (
                        <span>{activeQ.explanation}</span>
                      ) : (
                        <>
                          <span className="font-hanzi font-semibold">{activeQ.target.hanzi}</span> (
                          {activeQ.target.pinyin}) — {activeQ.target.meaning}
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleNextQuestion}
                    className="px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {qIdx + 1 >= questions.length ? 'Kết thúc' : 'Tiếp'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-center space-y-4">
              <div className="text-xs font-medium text-slate-500">
                Kết quả ôn tập Bài {lesson.id}
              </div>
              <div className="font-mono text-4xl font-bold text-[#C82829] tabular-nums">
                {reviewScore} / {questions.length}
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {reviewScore >= 4
                  ? 'Tuyệt vời! Bạn đã nắm vững nội dung bài giảng này và sẵn sàng sang bài tiếp theo.'
                  : 'Hãy xem lại video hoặc nghe lại 5 từ trọng tâm của bài rồi làm lại bài ôn tập nhé.'}
              </p>

              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleRestartReview}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Làm lại</span>
                </button>

                {!isLessonCompleted && (
                  <button
                    type="button"
                    onClick={() => onToggleUnitComplete(lesson.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đánh dấu xong Bài {lesson.id}</span>
                  </button>
                )}

                {lesson.id < 51 && (
                  <button
                    type="button"
                    onClick={() => onSelectUnit(lesson.id + 1)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-lg transition-colors cursor-pointer"
                  >
                    <span>Học Bài {lesson.id + 1}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Direct Grammar Takeaways under Quiz */}
          <div className="pt-3 border-t border-slate-200 space-y-1.5">
            <div className="text-xs font-semibold text-slate-700">
              Điểm ngữ pháp cần nhớ của Bài {lesson.id}:
            </div>
            {lesson.grammarPoints.map((gp, idx) => (
              <p key={idx} className="text-xs text-slate-600 leading-relaxed">
                • {gp}
              </p>
            ))}
          </div>
        </div>
      </div>
      <WritingPracticeModal
        word={writingWord}
        practicedChars={practicedChars}
        speechSpeed={speechSpeed}
        onTogglePracticed={onTogglePracticedChar}
        onClose={() => setWritingWord(null)}
      />
    </section>
  );
};

import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, Volume2, X, XCircle } from 'lucide-react';
import { ALL_COURSE_VOCABULARY } from '../data/course51Lessons';
import { VocabItem } from '../types/learning';
import { speakChinese } from '../utils/audio';

interface QuickQuizModalProps {
  isOpen: boolean;
  speechSpeed: 'slow' | 'normal';
  onClose: () => void;
  onComplete: (score: number) => void;
}

interface QuizQuestion {
  id: string;
  mode: 'hanzi_to_vi' | 'vi_to_hanzi' | 'audio_to_vi';
  promptLabel: string;
  target: VocabItem;
  options: VocabItem[];
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function generateQuizQuestions(): QuizQuestion[] {
  const picked = shuffleArray(ALL_COURSE_VOCABULARY).slice(0, 8);
  const modes: QuizQuestion['mode'][] = ['hanzi_to_vi', 'vi_to_hanzi', 'audio_to_vi'];

  return picked.map((target, idx) => {
    const distractors = shuffleArray(
      ALL_COURSE_VOCABULARY.filter((v) => v.id !== target.id && v.meaning !== target.meaning)
    ).slice(0, 3);
    const options = shuffleArray([target, ...distractors]);
    const mode = modes[idx % modes.length];

    const promptLabel =
      mode === 'hanzi_to_vi'
        ? 'Từ chữ Hán này có nghĩa là gì?'
        : mode === 'vi_to_hanzi'
        ? 'Chọn chữ Hán đúng với nghĩa tiếng Việt:'
        : 'Nghe phát âm và chọn nghĩa đúng:';

    return {
      id: `${target.id}_${idx}`,
      mode,
      promptLabel,
      target,
      options,
    };
  });
}

export const QuickQuizModal: React.FC<QuickQuizModalProps> = ({
  isOpen,
  speechSpeed,
  onClose,
  onComplete,
}) => {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [score, setScore] = useState(0);
  const [isFinished, setIsFinished] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setQuestions(generateQuizQuestions());
      setCurrentIdx(0);
      setSelectedOptionId(null);
      setScore(0);
      setIsFinished(false);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen || questions.length === 0) return null;

  const activeQ = questions[currentIdx];
  const hasAnswered = selectedOptionId !== null;
  const isCorrect = selectedOptionId === activeQ.target.id;

  const handleSelectOption = (optId: string) => {
    if (hasAnswered) return;
    setSelectedOptionId(optId);
    if (optId === activeQ.target.id) {
      setScore((prev) => prev + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx + 1 >= questions.length) {
      setIsFinished(true);
      onComplete(score);
    } else {
      setCurrentIdx((prev) => prev + 1);
      setSelectedOptionId(null);
    }
  };

  const handleRestart = () => {
    setQuestions(generateQuizQuestions());
    setCurrentIdx(0);
    setSelectedOptionId(null);
    setScore(0);
    setIsFinished(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Kiểm tra nhanh từ vựng tiếng Trung"
    >
      <div className="w-full max-w-xl bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xl">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Kiểm tra nhanh HSK 1
            </h2>
            {!isFinished && (
              <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                Câu {currentIdx + 1} / {questions.length} · Điểm hiện tại: {score}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bài kiểm tra"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        {!isFinished ? (
          <div className="p-6 space-y-6">
            {/* Progress Bar */}
            <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-[#C82829] transition-transform duration-200 origin-left"
                style={{
                  width: '100%',
                  transform: `scaleX(${(currentIdx + 1) / questions.length})`,
                }}
              />
            </div>

            <div className="space-y-3 text-center">
              <p className="text-sm font-medium text-slate-600">{activeQ.promptLabel}</p>

              {activeQ.mode === 'hanzi_to_vi' && (
                <div className="py-3 space-y-1">
                  <div className="font-hanzi text-5xl font-bold text-slate-900">
                    {activeQ.target.hanzi}
                  </div>
                  <div className="font-mono text-sm text-slate-500">
                    {activeQ.target.pinyin}
                  </div>
                </div>
              )}

              {activeQ.mode === 'vi_to_hanzi' && (
                <div className="py-3">
                  <div className="font-display text-3xl font-bold text-slate-900">
                    {activeQ.target.meaning}
                  </div>
                  <div className="text-xs text-slate-500 mt-1">
                    Hán-Việt: {activeQ.target.hanViet}
                  </div>
                </div>
              )}

              {activeQ.mode === 'audio_to_vi' && (
                <div className="py-3 flex justify-center">
                  <button
                    type="button"
                    onClick={() =>
                      speakChinese(activeQ.target.hanzi, speechSpeed, undefined, {
                        fallbackPinyin: activeQ.target.pinyin,
                      })
                    }
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-xl transition-colors cursor-pointer"
                  >
                    <Volume2 className="w-5 h-5" />
                    <span>Bấm để nghe phát âm</span>
                  </button>
                </div>
              )}
            </div>

            {/* Answer Choices */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeQ.options.map((opt) => {
                const isSelected = selectedOptionId === opt.id;
                const isTarget = opt.id === activeQ.target.id;

                let btnClass =
                  'border-slate-200 bg-white text-slate-900 hover:border-slate-300';
                if (hasAnswered) {
                  if (isTarget) {
                    btnClass = 'border-emerald-600 bg-emerald-50 text-emerald-950';
                  } else if (isSelected && !isTarget) {
                    btnClass = 'border-red-600 bg-red-50 text-red-950';
                  } else {
                    btnClass = 'border-slate-200 bg-slate-50 text-slate-400';
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => handleSelectOption(opt.id)}
                    className={`p-4 rounded-xl border text-left transition-colors cursor-pointer disabled:cursor-default ${btnClass}`}
                  >
                    {activeQ.mode === 'vi_to_hanzi' ? (
                      <div>
                        <div className="font-hanzi text-2xl font-bold">{opt.hanzi}</div>
                        <div className="font-mono text-xs text-slate-500 mt-0.5">
                          {opt.pinyin}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div className="font-semibold text-base">{opt.meaning}</div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {hasAnswered ? `${opt.hanzi} · ${opt.pinyin}` : `Hán-Việt: ${opt.hanViet}`}
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Feedback Banner */}
            {hasAnswered && (
              <div
                className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  isCorrect
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                    : 'bg-red-50 border-red-200 text-red-900'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                  )}
                  <div className="text-sm">
                    <div className="font-semibold">
                      {isCorrect ? 'Chính xác!' : 'Chưa đúng rồi!'}
                    </div>
                    <div className="text-xs mt-0.5">
                      Đáp án: <span className="font-hanzi font-bold">{activeQ.target.hanzi}</span> ({activeQ.target.pinyin}) — {activeQ.target.meaning}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleNext}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-end sm:self-auto"
                >
                  {currentIdx + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="p-8 text-center space-y-6">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-500">Hoàn thành bài kiểm tra</div>
              <div className="font-mono text-5xl font-bold text-[#C82829] tabular-nums">
                {score} / {questions.length}
              </div>
              <p className="text-sm text-slate-600 max-w-sm mx-auto pt-1">
                {score >= 7
                  ? 'Rất ấn tượng! Bạn đã nắm rất chắc mặt chữ và nghĩa từ vựng cơ bản.'
                  : score >= 5
                  ? 'Khá tốt! Hãy ôn thêm phần thẻ từ vựng để phản xạ nhanh hơn nhé.'
                  : 'Cố lên! Hãy thử luyện lại bảng thanh điệu và thẻ ghi nhớ rồi làm lại bài nhé.'}
              </p>
            </div>

            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={handleRestart}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-lg transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Làm đề mới</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                Quay lại học
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

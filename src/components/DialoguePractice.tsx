import React, { useEffect, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Headphones,
  PenTool,
  Play,
  Square,
  Volume2,
} from 'lucide-react';
import { DIALOGUES } from '../data/curriculum';
import { speakChinese, stopSpeaking } from '../utils/audio';
import { SentenceWritingLab } from './SentenceWritingLab';

interface DialoguePracticeProps {
  initialUnitId: number;
  practicedChars: string[];
  speechSpeed: 'slow' | 'normal';
  onChangeSpeed: (speed: 'slow' | 'normal') => void;
  onTogglePracticedChar: (char: string) => void;
}

export const DialoguePractice: React.FC<DialoguePracticeProps> = ({
  initialUnitId,
  practicedChars,
  speechSpeed,
  onChangeSpeed,
  onTogglePracticedChar,
}) => {
  const [selectedUnitId, setSelectedUnitId] = useState<number>(initialUnitId);
  const [activeTab, setActiveTab] = useState<'listen' | 'write'>('listen');
  const [writingLineIdx, setWritingLineIdx] = useState<number>(0);

  const [showPinyin, setShowPinyin] = useState(true);
  const [showVietnamese, setShowVietnamese] = useState(true);
  const [playingLineIdx, setPlayingLineIdx] = useState<number | null>(null);
  const [isPlayingAll, setIsPlayingAll] = useState(false);
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  useEffect(() => {
    setSelectedUnitId(initialUnitId);
    stopSpeaking();
    setPlayingLineIdx(null);
    setIsPlayingAll(false);
    setWritingLineIdx(0);
  }, [initialUnitId]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const currentDialogue =
    DIALOGUES.find((d) => d.unitId === selectedUnitId) ?? DIALOGUES[0];

  const handleSelectDialogueUnit = (unitId: number) => {
    stopSpeaking();
    setIsPlayingAll(false);
    setPlayingLineIdx(null);
    setSelectedUnitId(unitId);
    setWritingLineIdx(0);
  };

  const handlePlayLine = (idx: number) => {
    setIsPlayingAll(false);
    setPlayingLineIdx(idx);
    const line = currentDialogue.lines[idx];
    speakChinese(
      line.hanzi,
      speechSpeed,
      () => {
        setPlayingLineIdx((prev) => (prev === idx ? null : prev));
      },
      { fallbackPinyin: line.pinyin }
    );
  };

  const handlePlayAll = () => {
    if (isPlayingAll) {
      stopSpeaking();
      setIsPlayingAll(false);
      setPlayingLineIdx(null);
      return;
    }

    setIsPlayingAll(true);
    let idx = 0;

    const speakNext = () => {
      if (idx >= currentDialogue.lines.length) {
        setIsPlayingAll(false);
        setPlayingLineIdx(null);
        return;
      }
      const activeIdx = idx;
      const line = currentDialogue.lines[activeIdx];
      setPlayingLineIdx(activeIdx);
      speakChinese(
        line.hanzi,
        speechSpeed,
        () => {
          idx += 1;
          setTimeout(() => {
            setIsPlayingAll((stillPlaying) => {
              if (stillPlaying) speakNext();
              return stillPlaying;
            });
          }, 300);
        },
        { fallbackPinyin: line.pinyin }
      );
    };

    speakNext();
  };

  const handleStartWriteSentence = (lineIdx: number) => {
    stopSpeaking();
    setIsPlayingAll(false);
    setPlayingLineIdx(null);
    setWritingLineIdx(lineIdx);
    setActiveTab('write');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const currentIdxInList = DIALOGUES.findIndex((d) => d.unitId === currentDialogue.unitId);

  return (
    <div className="space-y-8">
      {/* Header & Display Toggles */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Hội thoại giao tiếp &amp; Luyện viết câu
          </h1>
          <p className="text-slate-600 text-xs sm:text-base mt-1.5 max-w-2xl">
            Luyện nghe nói theo tình huống đời thường, đồng thời tập viết từng chữ Hán và gõ lại trọn câu hội thoại.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {activeTab === 'listen' && (
            <>
              <button
                type="button"
                onClick={() => setShowPinyin((prev) => !prev)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  showPinyin
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {showPinyin ? 'Đang hiện Pinyin' : 'Đã ẩn Pinyin'}
              </button>

              <button
                type="button"
                onClick={() => setShowVietnamese((prev) => !prev)}
                className={`px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
                  showVietnamese
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {showVietnamese ? 'Đang hiện dịch Việt' : 'Đã ẩn dịch Việt'}
              </button>
            </>
          )}

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => onChangeSpeed('slow')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                speechSpeed === 'slow' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Chậm
            </button>
            <button
              type="button"
              onClick={() => onChangeSpeed('normal')}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                speechSpeed === 'normal' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Chuẩn
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE-FIRST DIALOGUE SELECTOR CARD & MODE SWITCHER */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Dropdown Picker */}
          <div className="relative flex-1">
            <div className="flex items-center justify-between gap-3 p-3 bg-slate-50 hover:bg-slate-100/80 border border-slate-300 hover:border-[#C82829] rounded-xl transition-all cursor-pointer">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#C82829] text-white flex items-center justify-center font-bold text-xs shrink-0">
                  B{currentDialogue.unitId}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    Bài {currentDialogue.unitId}: {currentDialogue.title}
                  </div>
                  <div className="text-xs text-slate-500 truncate">
                    {currentDialogue.lines.length} câu hội thoại · Chạm để đổi chủ đề
                  </div>
                </div>
              </div>
              <ChevronDown className="w-5 h-5 text-slate-600 shrink-0" />
            </div>

            <select
              aria-label="Chọn bài hội thoại"
              value={currentDialogue.unitId}
              onChange={(e) => handleSelectDialogueUnit(Number(e.target.value))}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer text-base"
            >
              {DIALOGUES.map((d) => (
                <option key={d.unitId} value={d.unitId}>
                  Bài {d.unitId}: {d.title} ({d.lines.length} câu)
                </option>
              ))}
            </select>
          </div>

          {/* Prev / Next Topic Buttons */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={currentIdxInList <= 0}
              onClick={() =>
                currentIdxInList > 0 &&
                handleSelectDialogueUnit(DIALOGUES[currentIdxInList - 1].unitId)
              }
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 h-11 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Bài trước</span>
            </button>
            <button
              type="button"
              disabled={currentIdxInList >= DIALOGUES.length - 1}
              onClick={() =>
                currentIdxInList < DIALOGUES.length - 1 &&
                handleSelectDialogueUnit(DIALOGUES[currentIdxInList + 1].unitId)
              }
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 h-11 px-3 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Bài tiếp</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Dialogue Mode Tabs: Listen/Read vs Sentence Writing */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-full sm:w-fit">
          <button
            type="button"
            onClick={() => setActiveTab('listen')}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'listen'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Headphones className="w-3.5 h-3.5 text-[#C82829]" />
            <span>Nghe &amp; Đọc hội thoại</span>
          </button>

          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setIsPlayingAll(false);
              setPlayingLineIdx(null);
              setActiveTab('write');
            }}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'write'
                ? 'bg-[#C82829] text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>Luyện viết câu ({currentDialogue.lines.length} câu)</span>
          </button>
        </div>
      </section>

      {/* Main Split: Conversation / Sentence Writing + Cultural Context */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Either Listen/Read Lines OR Sentence Writing Lab */}
        <div className="lg:col-span-8 space-y-4">
          {activeTab === 'listen' ? (
            <>
              {/* Scenario Banner */}
              <div className="relative h-48 sm:h-56 rounded-xl overflow-hidden border border-slate-200 bg-slate-900">
                {!bannerImgFailed ? (
                  <img
                    src="/src/assets/images/culture_tea_table_1797345051628.jpg"
                    alt="Không gian bàn trà tĩnh lặng cho hội thoại tiếng Trung"
                    referrerPolicy="no-referrer"
                    onError={() => setBannerImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-slate-800 to-slate-900" />
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/50 to-transparent flex flex-col justify-end p-6">
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div>
                      <div className="text-xs text-slate-300 font-medium">
                        Bài {currentDialogue.unitId} · Tình huống thực tế
                      </div>
                      <h2 className="font-display text-2xl font-bold text-white mt-1">
                        {currentDialogue.title}
                      </h2>
                      <p className="text-sm text-slate-200 mt-1">
                        {currentDialogue.scenario}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handlePlayAll}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
                    >
                      {isPlayingAll ? (
                        <>
                          <Square className="w-3.5 h-3.5" />
                          <span>Dừng phát</span>
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          <span>Nghe cả đoạn</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Lines */}
              <div className="space-y-3">
                {currentDialogue.lines.map((line, idx) => {
                  const isSpeaking = playingLineIdx === idx;
                  return (
                    <div
                      key={idx}
                      className={`bg-white border rounded-xl p-4 sm:p-5 transition-colors ${
                        isSpeaking ? 'border-[#C82829] bg-[#C82829]/[0.02]' : 'border-slate-200'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="text-xs font-semibold text-slate-500">
                            {line.speaker}
                          </div>
                          <p className="font-hanzi text-xl sm:text-2xl font-semibold text-slate-900 leading-snug">
                            {line.hanzi}
                          </p>
                          {showPinyin && (
                            <p className="font-mono text-sm text-[#C82829]">
                              {line.pinyin}
                            </p>
                          )}
                          {showVietnamese && (
                            <p className="text-sm text-slate-600 pt-0.5">
                              {line.vietnamese}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 self-end sm:self-start">
                          <button
                            type="button"
                            onClick={() => handlePlayLine(idx)}
                            aria-label={`Nghe câu của ${line.speaker}`}
                            className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                              isSpeaking
                                ? 'bg-[#C82829] text-white'
                                : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                            }`}
                          >
                            <Volume2 className="w-3.5 h-3.5" />
                            <span>{isSpeaking ? 'Đang đọc' : 'Nghe'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleStartWriteSentence(idx)}
                            aria-label={`Luyện viết câu ${line.hanzi}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-[#C82829] bg-red-50 hover:bg-red-100 border border-red-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <PenTool className="w-3.5 h-3.5" />
                            <span>Viết câu</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <SentenceWritingLab
              lines={currentDialogue.lines}
              activeLineIndex={writingLineIdx}
              onSelectLineIndex={setWritingLineIdx}
              practicedChars={practicedChars}
              speechSpeed={speechSpeed}
              onTogglePracticedChar={onTogglePracticedChar}
            />
          )}
        </div>

        {/* Right: Cultural & Grammar Note */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-900">
              Lưu ý giao tiếp &amp; Ngữ pháp
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed mt-2">
              {currentDialogue.culturalNote}
            </p>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3">
            <h4 className="text-xs font-semibold text-slate-900">
              {activeTab === 'write'
                ? 'Mẹo luyện viết câu hội thoại'
                : 'Mẹo luyện nói hiệu quả'}
            </h4>
            {activeTab === 'write' ? (
              <ul className="space-y-2 text-sm text-slate-600">
                <li>1. Chọn chế độ “Tập viết từng chữ” để xem điểm đặt bút (1, 2, 3...) và tô theo nét chuẩn.</li>
                <li>2. Bấm “Chữ tiếp theo” ngay bên dưới ô viết để nối liền các chữ thành câu.</li>
                <li>3. Chuyển sang “Viết / Gõ lại cả câu” để tự kiểm tra trí nhớ mặt chữ.</li>
              </ul>
            ) : (
              <ul className="space-y-2 text-sm text-slate-600">
                <li>1. Nghe cả đoạn một lần để làm quen ngữ điệu tự nhiên.</li>
                <li>2. Bấm nghe từng câu ở tốc độ chậm và nhại lại ngay sau đó.</li>
                <li>3. Bấm “Viết câu” bên cạnh mỗi câu để tập viết từng chữ Hán trong câu đó.</li>
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};

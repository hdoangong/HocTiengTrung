import React, { useMemo, useState } from 'react';
import { Play, Volume2 } from 'lucide-react';
import { TONES } from '../data/curriculum';
import { playTonePitchSynth, speakChinese } from '../utils/audio';
import { FullPinyinMatrix } from './FullPinyinMatrix';

interface TonePinyinLabProps {
  speechSpeed: 'slow' | 'normal';
  onChangeSpeed: (speed: 'slow' | 'normal') => void;
}

function buildCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 2) {
    return `M ${points[0].x} ${points[0].y} L ${points[1].x} ${points[1].y}`;
  }
  if (points.length === 3) {
    return `M ${points[0].x} ${points[0].y} Q ${points[1].x} ${points[1].y} ${points[2].x} ${points[2].y}`;
  }
  return '';
}

export const TonePinyinLab: React.FC<TonePinyinLabProps> = ({
  speechSpeed,
  onChangeSpeed,
}) => {
  const [selectedTone, setSelectedTone] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [isPlayingSeq, setIsPlayingSeq] = useState(false);

  const activeToneInfo = useMemo(
    () => TONES.find((t) => t.tone === selectedTone) ?? TONES[0],
    [selectedTone]
  );

  const handlePlayTone = (toneNum: 1 | 2 | 3 | 4 | 5) => {
    setSelectedTone(toneNum);
    const info = TONES.find((t) => t.tone === toneNum);
    if (info) {
      speakChinese(info.exampleHanzi, speechSpeed, undefined, {
        fallbackPinyin: info.examplePinyin,
      });
    } else {
      playTonePitchSynth(toneNum);
    }
  };

  const handlePlayAllFourTones = () => {
    if (isPlayingSeq) return;
    setIsPlayingSeq(true);
    const sequence: (1 | 2 | 3 | 4)[] = [1, 2, 3, 4];
    let step = 0;

    const playNext = () => {
      if (step >= sequence.length) {
        setIsPlayingSeq(false);
        return;
      }
      const tone = sequence[step];
      setSelectedTone(tone);
      const info = TONES.find((t) => t.tone === tone);
      step += 1;
      if (info) {
        speakChinese(
          info.exampleHanzi,
          speechSpeed,
          () => {
            window.setTimeout(playNext, 260);
          },
          { fallbackPinyin: info.examplePinyin }
        );
      } else {
        playTonePitchSynth(tone);
        window.setTimeout(playNext, 650);
      }
    };

    playNext();
  };

  return (
    <div className="space-y-10">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">
            Bảng ghép vần Pinyin &amp; Thanh điệu
          </h1>
          <p className="text-slate-600 text-sm sm:text-base mt-1.5 max-w-2xl">
            Bấm trực tiếp vào từng ô trong bảng ghép vần để nghe cách đọc chuẩn, và luyện đường đi cao độ của 4 thanh điệu tiếng Trung.
          </p>
        </div>

        {/* Speed segmented control */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onChangeSpeed('slow')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              speechSpeed === 'slow'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Đọc chậm
          </button>
          <button
            type="button"
            onClick={() => onChangeSpeed('normal')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              speechSpeed === 'normal'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Tốc độ chuẩn
          </button>
        </div>
      </div>

      {/* Full Interactive 24x37 Pinyin Matrix */}
      <FullPinyinMatrix speechSpeed={speechSpeed} />

      {/* Two-Zone Tone Contour Sandbox */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Zone: Interactive 5-Level Pitch Diagram */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Biểu đồ cao độ 5 mức (Chao)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Mức 5 là giọng cao nhất, mức 1 là giọng trầm nhất ở cổ họng
              </p>
            </div>
            <button
              type="button"
              onClick={handlePlayAllFourTones}
              disabled={isPlayingSeq}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isPlayingSeq ? 'Đang phát 4 thanh...' : 'Nghe đối chiếu 4 thanh'}</span>
            </button>
          </div>

          <div className="relative bg-slate-50 border border-slate-200 rounded-lg p-4">
            <svg
              viewBox="0 0 110 100"
              className="w-full h-56 sm:h-64 overflow-visible"
              role="img"
              aria-label={`Đường biểu diễn ${activeToneInfo.name}`}
            >
              {[
                { level: 5, y: 20 },
                { level: 4, y: 36.25 },
                { level: 3, y: 52.5 },
                { level: 2, y: 68.75 },
                { level: 1, y: 85 },
              ].map((row) => (
                <g key={row.level}>
                  <line
                    x1="14"
                    y1={row.y}
                    x2="96"
                    y2={row.y}
                    stroke="#E2E8F0"
                    strokeWidth="0.6"
                    strokeDasharray={row.level % 2 === 0 ? '1.5 1.5' : undefined}
                  />
                  <text
                    x="11"
                    y={row.y + 1.5}
                    textAnchor="end"
                    className="fill-slate-400 text-[3.5px] font-mono"
                  >
                    {row.level}
                  </text>
                </g>
              ))}

              {TONES.filter((t) => t.tone !== selectedTone).map((t) => (
                <path
                  key={t.tone}
                  d={buildCurvePath(t.points)}
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="1.1"
                  strokeLinecap="round"
                  className="cursor-pointer hover:stroke-slate-400 transition-colors"
                  onClick={() => handlePlayTone(t.tone)}
                />
              ))}

              <path
                d={buildCurvePath(activeToneInfo.points)}
                fill="none"
                stroke="#C82829"
                strokeWidth="2.8"
                strokeLinecap="round"
              />

              <circle
                cx={activeToneInfo.points[0].x}
                cy={activeToneInfo.points[0].y}
                r="2.4"
                fill="#FFFFFF"
                stroke="#C82829"
                strokeWidth="1.4"
              />
              <circle
                cx={activeToneInfo.points[activeToneInfo.points.length - 1].x}
                cy={activeToneInfo.points[activeToneInfo.points.length - 1].y}
                r="2.8"
                fill="#C82829"
              />
            </svg>
          </div>

          <div className="mt-5 pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <span className="font-hanzi text-5xl font-bold text-slate-900">
                {activeToneInfo.exampleHanzi}
              </span>
              <div>
                <div className="font-mono text-xl font-semibold text-[#C82829]">
                  {activeToneInfo.examplePinyin}
                </div>
                <div className="text-sm text-slate-600">
                  Nghĩa: <span className="font-medium text-slate-900">{activeToneInfo.exampleMeaning}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => handlePlayTone(activeToneInfo.tone)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#C82829] hover:bg-[#AD1F20] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Volume2 className="w-4 h-4" />
              <span>Nghe phát âm</span>
            </button>
          </div>
        </div>

        {/* Right Zone: Tone Control Deck */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Chọn thanh điệu để luyện
            </h2>

            <div className="space-y-2">
              {TONES.map((t) => {
                const isSelected = t.tone === selectedTone;
                return (
                  <button
                    key={t.tone}
                    type="button"
                    onClick={() => handlePlayTone(t.tone)}
                    className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      isSelected
                        ? 'border-[#C82829] bg-[#C82829]/5 text-slate-900'
                        : 'border-slate-200 hover:border-slate-300 text-slate-700'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{t.name}</div>
                      <div className="text-xs text-slate-500 truncate">{t.markLabel}</div>
                    </div>
                    <span className="font-mono text-xs font-medium text-slate-600 tabular-nums shrink-0">
                      {t.pitchCode}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-2">
            <div className="text-xs font-semibold text-slate-900">
              Mẹo phát âm cho người Việt
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {activeToneInfo.description}
            </p>
            <p className="text-sm text-slate-800 font-medium leading-relaxed pt-1">
              {activeToneInfo.vietnameseTip}
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

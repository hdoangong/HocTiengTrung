import React, { useMemo, useState } from 'react';
import { Volume2 } from 'lucide-react';
import {
  applyToneMarkToSyllable,
  MATRIX_FINALS,
  MATRIX_ROWS,
  MATRIX_SYLLABLE_TONES,
  resolveMatrixSyllablePlayback,
  ToneNumber,
} from '../data/pinyinFullMatrix';
import { speakChinese } from '../utils/audio';

interface FullPinyinMatrixProps {
  speechSpeed: 'slow' | 'normal';
}

export const FullPinyinMatrix: React.FC<FullPinyinMatrixProps> = ({
  speechSpeed,
}) => {
  const [selectedTone, setSelectedTone] = useState<ToneNumber>(1);
  const [showToneMarksInGrid, setShowToneMarksInGrid] = useState(false);
  const [activeSyllable, setActiveSyllable] = useState<string>('ba');
  const [isSpeaking, setIsSpeaking] = useState(false);

  const activePlayback = useMemo(
    () => resolveMatrixSyllablePlayback(activeSyllable, selectedTone),
    [activeSyllable, selectedTone]
  );

  const activeAllTones = useMemo(() => {
    const entry = MATRIX_SYLLABLE_TONES[activeSyllable] ?? {};
    return ([1, 2, 3, 4] as ToneNumber[])
      .filter((t) => Boolean(entry[t]))
      .map((t) => ({
        tone: t,
        marked: applyToneMarkToSyllable(activeSyllable, t),
        hanzi: entry[t]!,
      }));
  }, [activeSyllable]);

  const handleCellClick = (syllable: string) => {
    setActiveSyllable(syllable);
    const resolved = resolveMatrixSyllablePlayback(syllable, selectedTone);
    if (resolved.hanzi) {
      setIsSpeaking(true);
      speakChinese(
        resolved.hanzi,
        speechSpeed,
        () => setIsSpeaking(false),
        { fallbackPinyin: resolved.markedPinyin }
      );
    }
  };

  const handlePlaySpecificTone = (tone: ToneNumber, hanzi: string, marked: string) => {
    setSelectedTone(tone);
    setIsSpeaking(true);
    speakChinese(
      hanzi,
      speechSpeed,
      () => setIsSpeaking(false),
      { fallbackPinyin: marked }
    );
  };

  return (
    <section className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
      {/* Header & Controls */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold text-slate-900">
            Bảng ghép vần Pinyin đầy đủ
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Bấm trực tiếp vào bất kỳ ô âm tiết nào trong bảng (409 âm tiết chuẩn) để nghe phát âm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setShowToneMarksInGrid((prev) => !prev)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap cursor-pointer ${
              showToneMarksInGrid
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
            }`}
          >
            {showToneMarksInGrid ? 'Ẩn dấu thanh trên ô' : 'Hiện dấu thanh trên ô'}
          </button>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {([1, 2, 3, 4] as ToneNumber[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setSelectedTone(t)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  selectedTone === t
                    ? 'bg-white text-[#C82829] font-semibold shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Thanh {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Syllable Readout Strip */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50 border border-slate-200 rounded-xl px-5 py-3.5">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-baseline gap-2.5">
            <span className="font-mono text-2xl sm:text-3xl font-bold text-[#C82829]">
              {activePlayback.markedPinyin}
            </span>
            {activePlayback.hanzi && (
              <span className="font-hanzi text-2xl font-semibold text-slate-800">
                {activePlayback.hanzi}
              </span>
            )}
          </div>

          <div className="text-xs text-slate-500">
            {activePlayback.toneUsed !== selectedTone ? (
              <span>
                Âm <span className="font-mono font-medium text-slate-700">{activeSyllable}</span> không có thanh {selectedTone}, đang đọc theo{' '}
                <span className="font-medium text-slate-800">Thanh {activePlayback.toneUsed}</span>
              </span>
            ) : (
              <span>
                Âm gốc: <span className="font-mono font-medium text-slate-700">{activeSyllable}</span> · Thanh {activePlayback.toneUsed}
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {activeAllTones.map((item) => {
            const isCurrent = item.tone === activePlayback.toneUsed;
            return (
              <button
                key={item.tone}
                type="button"
                onClick={() => handlePlaySpecificTone(item.tone, item.hanzi, item.marked)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-mono rounded-lg border transition-colors cursor-pointer ${
                  isCurrent
                    ? 'bg-[#C82829] text-white border-[#C82829]'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300'
                }`}
              >
                <span>{item.marked}</span>
                <span className="font-hanzi">{item.hanzi}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => handleCellClick(activeSyllable)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>{isSpeaking ? 'Đang đọc...' : 'Nghe lại'}</span>
          </button>
        </div>
      </div>

      {/* 24x37 Full Pinyin Matrix Table */}
      <div className="border border-slate-300 rounded-lg overflow-auto max-h-[640px] bg-white">
        <table className="w-max min-w-full border-collapse text-center select-none">
          <thead className="sticky top-0 z-20 bg-slate-100">
            <tr>
              {/* Top-left corner cell with diagonal divider */}
              <th
                scope="col"
                className="sticky left-0 z-30 bg-slate-100 border-b border-r border-slate-300 w-12 min-w-[48px] h-10 p-0"
                title="Thanh mẫu (hàng) × Vận mẫu (cột)"
              >
                <svg viewBox="0 0 48 40" className="w-12 h-10 block" aria-hidden="true">
                  <line x1="0" y1="0" x2="48" y2="40" stroke="#94A3B8" strokeWidth="1" />
                </svg>
              </th>

              {MATRIX_FINALS.map((finalLabel, colIdx) => {
                // Group borders matching -i (col 15), -u (col 25), -ü (col 33)
                const isGroupStart = colIdx === 15 || colIdx === 25 || colIdx === 33;
                return (
                  <th
                    key={`${finalLabel}-${colIdx}`}
                    scope="col"
                    className={`border-b border-r border-slate-300 px-1.5 h-10 min-w-[46px] font-mono text-xs font-semibold text-slate-800 whitespace-nowrap ${
                      isGroupStart ? 'border-l-2 border-l-slate-400' : ''
                    }`}
                  >
                    {finalLabel}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody>
            {MATRIX_ROWS.map((row, rowIdx) => (
              <tr key={`${row.label}-${rowIdx}`} className="group">
                {/* Sticky left initial column */}
                <th
                  scope="row"
                  className="sticky left-0 z-10 bg-slate-100 border-b border-r border-slate-300 w-12 min-w-[48px] h-9 font-mono text-xs font-semibold text-slate-800"
                >
                  {row.initial === '' ? '' : row.label}
                </th>

                {row.cells.map((syllable, colIdx) => {
                  const isGroupStart = colIdx === 15 || colIdx === 25 || colIdx === 33;
                  const borderLeftClass = isGroupStart
                    ? 'border-l-2 border-l-slate-400'
                    : '';

                  if (!syllable) {
                    return (
                      <td
                        key={colIdx}
                        className={`border-b border-r border-slate-200 bg-slate-50/70 h-9 min-w-[46px] ${borderLeftClass}`}
                      />
                    );
                  }

                  const isActive = activeSyllable === syllable;
                  const displayLabel = showToneMarksInGrid
                    ? resolveMatrixSyllablePlayback(syllable, selectedTone).markedPinyin
                    : syllable;

                  return (
                    <td
                      key={colIdx}
                      className={`border-b border-r border-slate-200 p-0 h-9 min-w-[46px] ${borderLeftClass}`}
                    >
                      <button
                        type="button"
                        onClick={() => handleCellClick(syllable)}
                        title={`Nghe âm ${syllable}`}
                        className={`w-full h-full px-1.5 font-mono text-xs transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-[#C82829] text-white font-semibold'
                            : 'text-slate-800 hover:bg-[#C82829]/12 hover:text-[#C82829]'
                        }`}
                      >
                        {displayLabel}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

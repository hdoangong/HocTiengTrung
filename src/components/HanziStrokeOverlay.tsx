import React, { useId, useMemo } from 'react';
import {
  computeMedianMetrics,
  getPointAtProgress,
  HanziStrokeData,
} from '../utils/hanziStrokes';

interface HanziStrokeOverlayProps {
  char: string;
  strokeData: HanziStrokeData | null;
  showGhost: boolean;
  showStartDots: boolean;
  isAnimating: boolean;
  activeStrokeIdx: number;
  /** 0..1 progress along active stroke median (negative during initial start-point pause) */
  strokeProgress: number;
}

export const HanziStrokeOverlay: React.FC<HanziStrokeOverlayProps> = ({
  char,
  strokeData,
  showGhost,
  showStartDots,
  isAnimating,
  activeStrokeIdx,
  strokeProgress,
}) => {
  const uid = useId().replace(/:/g, '');

  const medianMetricsList = useMemo(() => {
    if (!strokeData) return [];
    return strokeData.strokes.map((_, idx) =>
      computeMedianMetrics(strokeData.medians[idx])
    );
  }, [strokeData]);

  // Precompute active tip position
  const activeMetrics =
    isAnimating && activeStrokeIdx >= 0 && activeStrokeIdx < medianMetricsList.length
      ? medianMetricsList[activeStrokeIdx]
      : null;

  const drawProgress = Math.max(0, Math.min(1, strokeProgress));
  const currentTip = activeMetrics
    ? getPointAtProgress(activeMetrics, drawProgress)
    : null;

  const isStartPause = isAnimating && strokeProgress < 0;

  // Fallback ghost if strokeData is still loading or unavailable
  if (!strokeData) {
    if (!showGhost) return null;
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 flex items-center justify-center pointer-events-none font-hanzi-serif text-slate-300/70 text-[220px] sm:text-[260px] leading-none select-none"
      >
        {char}
      </div>
    );
  }

  // Case 1: Animated Step-by-Step Guide (from Start Point to End Point)
  if (isAnimating) {
    return (
      <svg
        viewBox="0 0 1024 1024"
        className="absolute inset-0 w-full h-full pointer-events-none z-10 bg-white/88"
        aria-hidden="true"
      >
        <defs>
          {strokeData.strokes.map((d, idx) => (
            <clipPath key={idx} id={`${uid}-clip-${idx}`}>
              <path d={d} />
            </clipPath>
          ))}
        </defs>

        {/* Strokes in flipped Makemeahanzi coordinate space */}
        <g transform="translate(0, 900) scale(1, -1)">
          {/* 1. Future strokes (light guide outline) */}
          {strokeData.strokes.map((d, idx) => {
            if (idx <= activeStrokeIdx) return null;
            return <path key={`f-${idx}`} d={d} fill="#E2E8F0" />;
          })}

          {/* 2. Completed previous strokes */}
          {strokeData.strokes.map((d, idx) => {
            if (idx >= activeStrokeIdx) return null;
            return <path key={`p-${idx}`} d={d} fill="#0F172A" />;
          })}

          {/* 3. Active stroke base silhouette + progressive fill from start to end */}
          {activeStrokeIdx >= 0 && activeStrokeIdx < strokeData.strokes.length && (
            <>
              <path
                d={strokeData.strokes[activeStrokeIdx]}
                fill="#FECACA"
                fillOpacity="0.65"
              />
              {activeMetrics && activeMetrics.pathD && drawProgress > 0 && (
                <g clipPath={`url(#${uid}-clip-${activeStrokeIdx})`}>
                  <path
                    d={activeMetrics.pathD}
                    fill="none"
                    stroke="#C82829"
                    strokeWidth="240"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={activeMetrics.totalLength}
                    strokeDashoffset={activeMetrics.totalLength * (1 - drawProgress)}
                  />
                </g>
              )}
            </>
          )}
        </g>

        {/* Upright Guides: Start Point ("Đặt bút"), Direction Arrow, Moving Pen Tip */}
        {activeMetrics && (
          <g>
            {/* Thin dashed center guide path from start to end */}
            <polyline
              points={activeMetrics.svgPoints.map((p) => `${p.x},${p.y}`).join(' ')}
              fill="none"
              stroke="#C82829"
              strokeOpacity="0.35"
              strokeWidth="6"
              strokeDasharray="16 14"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {/* End point subtle X / target marker */}
            <circle
              cx={activeMetrics.endSvg.x}
              cy={activeMetrics.endSvg.y}
              r="14"
              fill="#FFFFFF"
              stroke="#64748B"
              strokeWidth="5"
              strokeOpacity="0.7"
            />

            {/* Direction arrow from Start Point */}
            <g
              transform={`translate(${activeMetrics.startSvg.x}, ${activeMetrics.startSvg.y}) rotate(${activeMetrics.angleDeg})`}
            >
              <line
                x1="28"
                y1="0"
                x2="92"
                y2="0"
                stroke="#C82829"
                strokeWidth="8"
                strokeLinecap="round"
              />
              <polygon points="108,0 82,-14 82,14" fill="#C82829" />
            </g>

            {/* Pulsing Start Point ("Điểm đặt bút") */}
            <circle
              cx={activeMetrics.startSvg.x}
              cy={activeMetrics.startSvg.y}
              r={isStartPause ? '46' : '32'}
              fill="#EF4444"
              fillOpacity={isStartPause ? '0.28' : '0.18'}
            />
            <circle
              cx={activeMetrics.startSvg.x}
              cy={activeMetrics.startSvg.y}
              r="22"
              fill="#C82829"
              stroke="#FFFFFF"
              strokeWidth="6"
            />
            <text
              x={activeMetrics.startSvg.x}
              y={activeMetrics.startSvg.y + 8}
              textAnchor="middle"
              fontSize="24"
              fontWeight="800"
              fill="#FFFFFF"
              fontFamily="ui-monospace, monospace"
            >
              {activeStrokeIdx + 1}
            </text>

            {/* Moving Pen Tip Circle riding from Start to End */}
            {currentTip && drawProgress > 0 && drawProgress < 1 && (
              <>
                <circle
                  cx={currentTip.x}
                  cy={currentTip.y}
                  r="30"
                  fill="#F59E0B"
                  fillOpacity="0.35"
                />
                <circle
                  cx={currentTip.x}
                  cy={currentTip.y}
                  r="16"
                  fill="#F59E0B"
                  stroke="#FFFFFF"
                  strokeWidth="5"
                />
              </>
            )}
          </g>
        )}
      </svg>
    );
  }

  // Case 2: Static Ghost Template + Optional Start-Point ("Điểm đặt bút") Numbered Dots
  if (!showGhost && !showStartDots) return null;

  return (
    <svg
      viewBox="0 0 1024 1024"
      className="absolute inset-0 w-full h-full pointer-events-none select-none"
      aria-hidden="true"
    >
      {showGhost && (
        <g transform="translate(0, 900) scale(1, -1)">
          {strokeData.strokes.map((d, idx) => (
            <path
              key={idx}
              d={d}
              fill="#CBD5E1"
              fillOpacity="0.65"
            />
          ))}
        </g>
      )}

      {showStartDots &&
        medianMetricsList.map((m, idx) => {
          const isHighlighted = activeStrokeIdx === idx;
          return (
            <g key={`dot-${idx}`}>
              {/* Subtle direction tick */}
              <g
                transform={`translate(${m.startSvg.x}, ${m.startSvg.y}) rotate(${m.angleDeg})`}
              >
                <line
                  x1="18"
                  y1="0"
                  x2="52"
                  y2="0"
                  stroke="#C82829"
                  strokeOpacity={isHighlighted ? '0.95' : '0.55'}
                  strokeWidth="6"
                  strokeLinecap="round"
                />
                <polygon
                  points="62,0 44,-10 44,10"
                  fill="#C82829"
                  fillOpacity={isHighlighted ? '0.95' : '0.55'}
                />
              </g>

              {/* Numbered Start Point Circle */}
              <circle
                cx={m.startSvg.x}
                cy={m.startSvg.y}
                r={isHighlighted ? '26' : '20'}
                fill={isHighlighted ? '#C82829' : '#DC2626'}
                fillOpacity={isHighlighted ? '1' : '0.88'}
                stroke="#FFFFFF"
                strokeWidth="4"
              />
              <text
                x={m.startSvg.x}
                y={m.startSvg.y + 7}
                textAnchor="middle"
                fontSize={isHighlighted ? '23' : '20'}
                fontWeight="800"
                fill="#FFFFFF"
                fontFamily="ui-monospace, monospace"
              >
                {idx + 1}
              </text>
            </g>
          );
        })}
    </svg>
  );
};

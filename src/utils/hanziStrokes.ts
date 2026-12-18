export interface HanziStrokeData {
  strokes: string[];
  medians: [number, number][][];
  radStrokes?: number[];
}

export interface MedianMetrics {
  pathD: string;
  totalLength: number;
  startSvg: { x: number; y: number };
  endSvg: { x: number; y: number };
  angleDeg: number;
  cumulativeLengths: number[];
  svgPoints: { x: number; y: number }[];
}

const dataCache = new Map<string, HanziStrokeData | null>();
const pendingRequests = new Map<string, Promise<HanziStrokeData | null>>();

export async function fetchHanziStrokeData(char: string): Promise<HanziStrokeData | null> {
  const clean = char.trim();
  if (!clean || !/^[\u4e00-\u9fff]$/.test(clean)) return null;

  if (dataCache.has(clean)) {
    return dataCache.get(clean) ?? null;
  }

  const existing = pendingRequests.get(clean);
  if (existing) return existing;

  const req = (async () => {
    try {
      const res = await fetch(`/api/hanzi-strokes?char=${encodeURIComponent(clean)}`);
      if (!res.ok) {
        dataCache.set(clean, null);
        return null;
      }
      const json = (await res.json()) as HanziStrokeData;
      if (!Array.isArray(json.strokes) || !Array.isArray(json.medians)) {
        dataCache.set(clean, null);
        return null;
      }
      dataCache.set(clean, json);
      return json;
    } catch {
      return null;
    } finally {
      pendingRequests.delete(clean);
    }
  })();

  pendingRequests.set(clean, req);
  return req;
}

export function computeMedianMetrics(median: [number, number][] | undefined): MedianMetrics {
  if (!median || median.length === 0) {
    return {
      pathD: '',
      totalLength: 0,
      startSvg: { x: 512, y: 512 },
      endSvg: { x: 512, y: 512 },
      angleDeg: 0,
      cumulativeLengths: [0],
      svgPoints: [{ x: 512, y: 512 }],
    };
  }

  const svgPoints = median.map(([x, y]) => ({ x, y: 900 - y }));
  const cumulativeLengths: number[] = [0];
  let totalLength = 0;

  for (let i = 1; i < svgPoints.length; i++) {
    const dx = svgPoints[i].x - svgPoints[i - 1].x;
    const dy = svgPoints[i].y - svgPoints[i - 1].y;
    totalLength += Math.hypot(dx, dy);
    cumulativeLengths.push(totalLength);
  }

  const pathD = median
    .map(([x, y], i) => `${i === 0 ? 'M' : 'L'} ${x} ${y}`)
    .join(' ');

  const startSvg = svgPoints[0];
  const endSvg = svgPoints[svgPoints.length - 1];

  // Pick a point slightly ahead along the median to compute reliable initial brush direction
  let dirTarget = svgPoints[Math.min(1, svgPoints.length - 1)];
  for (let i = 1; i < svgPoints.length; i++) {
    if (cumulativeLengths[i] >= 45 || i === svgPoints.length - 1) {
      dirTarget = svgPoints[i];
      break;
    }
  }
  const angleDeg =
    (Math.atan2(dirTarget.y - startSvg.y, dirTarget.x - startSvg.x) * 180) / Math.PI;

  return {
    pathD,
    totalLength: Math.max(totalLength, 1),
    startSvg,
    endSvg,
    angleDeg,
    cumulativeLengths,
    svgPoints,
  };
}

export function getPointAtProgress(metrics: MedianMetrics, progress: number): { x: number; y: number } {
  const clamped = Math.max(0, Math.min(1, progress));
  const { svgPoints, cumulativeLengths, totalLength } = metrics;
  if (svgPoints.length === 0) return { x: 512, y: 512 };
  if (clamped <= 0) return svgPoints[0];
  if (clamped >= 1) return svgPoints[svgPoints.length - 1];

  const targetDist = clamped * totalLength;
  for (let i = 1; i < svgPoints.length; i++) {
    const prevDist = cumulativeLengths[i - 1];
    const currDist = cumulativeLengths[i];
    if (targetDist <= currDist) {
      const segLen = currDist - prevDist;
      const t = segLen > 0 ? (targetDist - prevDist) / segLen : 0;
      return {
        x: svgPoints[i - 1].x + (svgPoints[i].x - svgPoints[i - 1].x) * t,
        y: svgPoints[i - 1].y + (svgPoints[i].y - svgPoints[i - 1].y) * t,
      };
    }
  }
  return svgPoints[svgPoints.length - 1];
}

export function describeStrokeDirection(median: [number, number][] | undefined): string {
  if (!median || median.length < 2) return 'Viết theo chiều mẫu hướng dẫn';
  const [x0, y0] = median[0];
  const [xN, yN] = median[median.length - 1];
  const dx = xN - x0;
  const dy = yN - y0; // positive = UP in json space, negative = DOWN in json space

  // Check if there is a sharp turn (like 折 zhe, 钩 gou)
  let hasTurn = false;
  if (median.length >= 3) {
    const mid = median[Math.floor(median.length / 2)];
    const vx1 = mid[0] - x0;
    const vy1 = mid[1] - y0;
    const vx2 = xN - mid[0];
    const vy2 = yN - mid[1];
    const mag1 = Math.hypot(vx1, vy1);
    const mag2 = Math.hypot(vx2, vy2);
    if (mag1 > 60 && mag2 > 60) {
      const dot = (vx1 * vx2 + vy1 * vy2) / (mag1 * mag2);
      if (dot < 0.45) hasTurn = true;
    }
  }

  if (hasTurn) {
    if (dx > 40 && dy < -40) return 'Nét gập / móc (ngang rồi xuống hoặc gập góc)';
    if (dx > 40 && dy > 40) return 'Nét hất / cong móc sang phải';
    return 'Nét gập chuyển hướng liên tục không nhấc bút';
  }

  const len = Math.hypot(dx, dy);
  if (len < 130 && dy <= 0) {
    return 'Nét Chấm (点) · nhấn nhẹ từ trên xuống';
  }
  if (Math.abs(dx) > Math.abs(dy) * 2.2) {
    return dx >= 0 ? 'Nét Ngang (横) · từ trái sang phải' : 'Nét Ngang ngược';
  }
  if (Math.abs(dy) > Math.abs(dx) * 2.2) {
    return dy < 0 ? 'Nét Sổ (竖) · thẳng từ trên xuống dưới' : 'Nét Hất lên';
  }
  if (dx < -30 && dy < -30) {
    return 'Nét Phẩy (撇) · cong nhẹ từ trên phải xuống dưới trái';
  }
  if (dx > 30 && dy < -30) {
    return 'Nét Mác (捺) · kéo từ trên trái xuống dưới phải';
  }
  if (dx > 30 && dy > 20) {
    return 'Nét Hất (提) · hất nhanh từ dưới trái lên trên phải';
  }
  return 'Kéo liền nét từ điểm đặt bút (đỏ) tới cuối nét';
}

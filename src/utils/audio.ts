export type AudioPlaybackMode = 'server-tts' | 'browser-tts' | 'synth-fallback';

export interface SpeakResult {
  mode: AudioPlaybackMode;
  hasChineseVoice: boolean;
}

let activeAudioCtx: AudioContext | null = null;
let activeHtmlAudio: HTMLAudioElement | null = null;
let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtterance: SpeechSynthesisUtterance | null = null;
let cancelDelayTimer: number | null = null;
let fallbackStartTimer: number | null = null;
let synthStopTimers: number[] = [];
let currentSpeakSessionId = 0;

function initVoiceCache(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const load = () => {
    try {
      const list = window.speechSynthesis.getVoices();
      if (list && list.length > 0) {
        cachedVoices = list;
      }
    } catch {
      // Ignore browser quirks
    }
  };
  load();
  if (typeof window.speechSynthesis.addEventListener === 'function') {
    window.speechSynthesis.addEventListener('voiceschanged', load);
  } else {
    window.speechSynthesis.onvoiceschanged = load;
  }
}

initVoiceCache();

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;
  if (!activeAudioCtx) {
    activeAudioCtx = new AudioCtx();
  }
  if (activeAudioCtx.state === 'suspended') {
    activeAudioCtx.resume().catch(() => {});
  }
  return activeAudioCtx;
}

export function getChineseVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const live = window.speechSynthesis.getVoices();
  const list = live.length > 0 ? live : cachedVoices;
  return list.filter((v) => v.lang.toLowerCase().startsWith('zh'));
}

export function pickBestChineseVoice(): SpeechSynthesisVoice | undefined {
  const zhVoices = getChineseVoices();
  if (zhVoices.length === 0) return undefined;
  return (
    zhVoices.find((v) => v.lang.toLowerCase() === 'zh-cn') ||
    zhVoices.find((v) => v.lang.toLowerCase().startsWith('zh-cn')) ||
    zhVoices.find((v) => v.lang.toLowerCase().startsWith('zh_cn')) ||
    zhVoices[0]
  );
}

/**
 * Synthesizes a clean Mandarin pitch contour (55, 35, 214, 51, neutral)
 * using Web Audio API.
 */
export function playTonePitchSynth(
  tone: 1 | 2 | 3 | 4 | 5,
  delaySec = 0,
  durationScale = 1
): number {
  const ctx = getAudioContext();
  if (!ctx) return 0;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';

  const duration = (tone === 5 ? 0.2 : 0.38) * durationScale;
  gain.gain.setValueAtTime(0.001, start);
  gain.gain.exponentialRampToValueAtTime(0.16, start + 0.035);
  gain.gain.setValueAtTime(0.14, start + Math.max(0.05, duration - 0.06));
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

  if (tone === 1) {
    osc.frequency.setValueAtTime(300, start);
    osc.frequency.linearRampToValueAtTime(300, start + duration);
  } else if (tone === 2) {
    osc.frequency.setValueAtTime(220, start);
    osc.frequency.exponentialRampToValueAtTime(315, start + duration);
  } else if (tone === 3) {
    osc.frequency.setValueAtTime(205, start);
    osc.frequency.exponentialRampToValueAtTime(160, start + duration * 0.48);
    osc.frequency.exponentialRampToValueAtTime(265, start + duration);
  } else if (tone === 4) {
    osc.frequency.setValueAtTime(325, start);
    osc.frequency.exponentialRampToValueAtTime(160, start + duration);
  } else {
    osc.frequency.setValueAtTime(235, start);
    osc.frequency.linearRampToValueAtTime(215, start + duration);
  }

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
  return duration;
}

function extractTonesFromPinyin(pinyin: string): (1 | 2 | 3 | 4 | 5)[] {
  const cleaned = pinyin
    .toLowerCase()
    .replace(/[.,!?;:"""'()—\-]/g, ' ')
    .trim();
  if (!cleaned) return [1];

  const tokens = cleaned.split(/\s+/).filter(Boolean);
  const t1 = /[āōēīūǖ]/;
  const t2 = /[áóéíúǘ]/;
  const t3 = /[ǎǒěǐǔǚ]/;
  const t4 = /[àòèìùǜ]/;

  return tokens.map((tok) => {
    if (t1.test(tok)) return 1;
    if (t2.test(tok)) return 2;
    if (t3.test(tok)) return 3;
    if (t4.test(tok)) return 4;
    return 5;
  });
}

function clearSynthTimers(): void {
  synthStopTimers.forEach((t) => window.clearTimeout(t));
  synthStopTimers = [];
}

export function playToneSequenceForPinyin(
  pinyin: string,
  speed: 'slow' | 'normal' = 'normal',
  onEnd?: () => void
): void {
  clearSynthTimers();
  const tones = extractTonesFromPinyin(pinyin);
  const scale = speed === 'slow' ? 1.25 : 0.95;
  let offset = 0;

  tones.slice(0, 12).forEach((tone) => {
    const dur = playTonePitchSynth(tone, offset, scale);
    offset += dur + 0.09;
  });

  const totalMs = Math.max(250, Math.round(offset * 1000));
  const timer = window.setTimeout(() => {
    onEnd?.();
  }, totalMs);
  synthStopTimers.push(timer);
}

function speakWithBrowserTts(
  sessionId: number,
  text: string,
  speed: 'slow' | 'normal',
  onEnd?: () => void,
  options?: {
    fallbackPinyin?: string;
    onModeDetected?: (result: SpeakResult) => void;
  }
): void {
  const hasSpeechApi =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  if (!hasSpeechApi) {
    options?.onModeDetected?.({ mode: 'synth-fallback', hasChineseVoice: false });
    playToneSequenceForPinyin(options?.fallbackPinyin || text, speed, onEnd);
    return;
  }

  const synth = window.speechSynthesis;
  const zhVoice = pickBestChineseVoice();
  const allVoices = synth.getVoices().length > 0 ? synth.getVoices() : cachedVoices;
  const voicesLoadedAndNoChinese = allVoices.length > 0 && !zhVoice;

  if (voicesLoadedAndNoChinese) {
    options?.onModeDetected?.({ mode: 'synth-fallback', hasChineseVoice: false });
    playToneSequenceForPinyin(options?.fallbackPinyin || text, speed, onEnd);
    return;
  }

  const triggerSpeak = () => {
    if (sessionId !== currentSpeakSessionId) return;
    try {
      if (synth.paused) {
        synth.resume();
      }

      const utterance = new SpeechSynthesisUtterance(text);
      activeUtterance = utterance;
      utterance.lang = zhVoice?.lang || 'zh-CN';
      if (zhVoice) {
        utterance.voice = zhVoice;
      }
      utterance.rate = speed === 'slow' ? 0.68 : 0.94;
      utterance.pitch = 1.0;
      utterance.volume = 1.0;

      let started = false;
      let finished = false;

      const finishOnce = () => {
        if (finished) return;
        finished = true;
        if (fallbackStartTimer !== null) {
          window.clearTimeout(fallbackStartTimer);
          fallbackStartTimer = null;
        }
        activeUtterance = null;
        if (sessionId === currentSpeakSessionId) {
          onEnd?.();
        }
      };

      utterance.onstart = () => {
        started = true;
        if (fallbackStartTimer !== null) {
          window.clearTimeout(fallbackStartTimer);
          fallbackStartTimer = null;
        }
        options?.onModeDetected?.({
          mode: 'browser-tts',
          hasChineseVoice: Boolean(zhVoice),
        });
      };

      utterance.onend = finishOnce;
      utterance.onerror = () => {
        if (finished || sessionId !== currentSpeakSessionId) return;
        if (fallbackStartTimer !== null) {
          window.clearTimeout(fallbackStartTimer);
          fallbackStartTimer = null;
        }
        finished = true;
        activeUtterance = null;
        options?.onModeDetected?.({
          mode: 'synth-fallback',
          hasChineseVoice: Boolean(zhVoice),
        });
        playToneSequenceForPinyin(options?.fallbackPinyin || text, speed, onEnd);
      };

      synth.speak(utterance);

      fallbackStartTimer = window.setTimeout(() => {
        if (sessionId !== currentSpeakSessionId) return;
        if (!started && !finished && !synth.speaking) {
          finished = true;
          try {
            synth.cancel();
          } catch {
            // ignore
          }
          activeUtterance = null;
          options?.onModeDetected?.({
            mode: 'synth-fallback',
            hasChineseVoice: Boolean(zhVoice),
          });
          playToneSequenceForPinyin(options?.fallbackPinyin || text, speed, onEnd);
        }
      }, 450);
    } catch {
      options?.onModeDetected?.({
        mode: 'synth-fallback',
        hasChineseVoice: Boolean(zhVoice),
      });
      playToneSequenceForPinyin(options?.fallbackPinyin || text, speed, onEnd);
    }
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    cancelDelayTimer = window.setTimeout(triggerSpeak, 65);
  } else {
    triggerSpeak();
  }
}

/**
 * Speaks Mandarin Chinese using the server `/api/tts` MP3 stream as primary
 * (works reliably across all browsers & iframes without needing OS voice packs),
 * with automatic fallback to browser Web Speech API and Web Audio tonal synth.
 */
export function speakChinese(
  text: string,
  speed: 'slow' | 'normal' = 'normal',
  onEnd?: () => void,
  options?: {
    fallbackPinyin?: string;
    onModeDetected?: (result: SpeakResult) => void;
  }
): void {
  if (typeof window === 'undefined') {
    onEnd?.();
    return;
  }

  stopSpeaking();
  const sessionId = ++currentSpeakSessionId;

  // Unlock AudioContext synchronously during user gesture in case fallback is needed
  getAudioContext();

  const ttsUrl = `/api/tts?text=${encodeURIComponent(text)}&speed=${speed}`;
  const audio = new Audio(ttsUrl);
  activeHtmlAudio = audio;
  audio.playbackRate = speed === 'slow' ? 0.85 : 1.0;

  let settled = false;

  const fallback = () => {
    if (settled || sessionId !== currentSpeakSessionId) return;
    settled = true;
    activeHtmlAudio = null;
    speakWithBrowserTts(sessionId, text, speed, onEnd, options);
  };

  audio.onended = () => {
    if (settled) return;
    settled = true;
    activeHtmlAudio = null;
    if (sessionId === currentSpeakSessionId) {
      onEnd?.();
    }
  };

  audio.onerror = () => {
    fallback();
  };

  const playPromise = audio.play();
  if (playPromise && typeof playPromise.then === 'function') {
    playPromise
      .then(() => {
        if (sessionId === currentSpeakSessionId) {
          options?.onModeDetected?.({
            mode: 'server-tts',
            hasChineseVoice: true,
          });
        }
      })
      .catch(() => {
        fallback();
      });
  }
}

export function stopSpeaking(): void {
  currentSpeakSessionId += 1;
  if (cancelDelayTimer !== null) {
    window.clearTimeout(cancelDelayTimer);
    cancelDelayTimer = null;
  }
  if (fallbackStartTimer !== null) {
    window.clearTimeout(fallbackStartTimer);
    fallbackStartTimer = null;
  }
  clearSynthTimers();

  if (activeHtmlAudio) {
    try {
      activeHtmlAudio.pause();
      activeHtmlAudio.src = '';
    } catch {
      // ignore
    }
    activeHtmlAudio = null;
  }

  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore
    }
  }
}

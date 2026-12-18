const TONE_MAP: Record<string, [string, string, string, string]> = {
  a: ['ā', 'á', 'ǎ', 'à'],
  e: ['ē', 'é', 'ě', 'è'],
  i: ['ī', 'í', 'ǐ', 'ì'],
  o: ['ō', 'ó', 'ǒ', 'ò'],
  u: ['ū', 'ú', 'ǔ', 'ù'],
  v: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
  ü: ['ǖ', 'ǘ', 'ǚ', 'ǜ'],
};

/**
 * Apply tone (1..4) to a single Pinyin syllable following standard rules:
 * - 'a' or 'e' always takes the tone mark
 * - 'ou' takes the tone mark on 'o'
 * - otherwise the last vowel takes the tone mark
 * - 'v' becomes 'ü'
 */
export function applyToneToSyllable(syllable: string, tone: 1 | 2 | 3 | 4 | 5): string {
  const clean = syllable.replace(/v/g, 'ü').replace(/V/g, 'Ü');
  if (tone === 5) return clean;

  const lower = clean.toLowerCase();
  let targetIdx = -1;

  if (lower.includes('a')) {
    targetIdx = lower.indexOf('a');
  } else if (lower.includes('e')) {
    targetIdx = lower.indexOf('e');
  } else if (lower.includes('ou')) {
    targetIdx = lower.indexOf('o');
  } else {
    for (let i = lower.length - 1; i >= 0; i--) {
      if ('iouü'.includes(lower[i])) {
        targetIdx = i;
        break;
      }
    }
  }

  if (targetIdx === -1) return clean;

  const baseChar = lower[targetIdx];
  const tonedChar = TONE_MAP[baseChar]?.[tone - 1];
  if (!tonedChar) return clean;

  const originalChar = clean[targetIdx];
  const finalChar =
    originalChar === originalChar.toUpperCase() ? tonedChar.toUpperCase() : tonedChar;

  return clean.slice(0, targetIdx) + finalChar + clean.slice(targetIdx + 1);
}

/**
 * Convert trailing tone numbers inside Pinyin text (e.g. "ni3 hao3" -> "nǐ hǎo", "lv4" -> "lǜ").
 * Also converts standalone 'v' after l/n into 'ü' when followed by tone or space.
 */
export function convertToneNumbersInPinyin(input: string): string {
  return input.replace(/([a-zA-ZüÜvV]+)([1-5])/g, (_match, syl: string, toneStr: string) => {
    const tone = Number(toneStr) as 1 | 2 | 3 | 4 | 5;
    return applyToneToSyllable(syl, tone);
  });
}

export function stripToneMarks(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[āáǎà]/g, 'a')
    .replace(/[ēéěè]/g, 'e')
    .replace(/[īíǐì]/g, 'i')
    .replace(/[ōóǒò]/g, 'o')
    .replace(/[ūúǔù]/g, 'u')
    .replace(/[ǖǘǚǜü]/g, 'v')
    .replace(/([jqxy])v/g, '$1u');
}

export function normalizePinyinForCompare(raw: string, checkTones: boolean): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"“”‘’()—–\-/\\]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (checkTones) {
    return cleaned.replace(/v/g, 'ü');
  }
  return stripToneMarks(cleaned).replace(/\s+/g, '');
}

export function tokenizePinyinWords(raw: string): string[] {
  return raw
    .trim()
    .replace(/[.,!?;:'"“”‘’()—–\-/\\]+/g, ' ')
    .split(/\s+/)
    .filter(Boolean);
}

export const TONE_VOWEL_GROUPS: Array<{ base: string; tones: string[] }> = [
  { base: 'a', tones: ['ā', 'á', 'ǎ', 'à'] },
  { base: 'e', tones: ['ē', 'é', 'ě', 'è'] },
  { base: 'i', tones: ['ī', 'í', 'ǐ', 'ì'] },
  { base: 'o', tones: ['ō', 'ó', 'ǒ', 'ò'] },
  { base: 'u', tones: ['ū', 'ú', 'ǔ', 'ù'] },
  { base: 'ü', tones: ['ǖ', 'ǘ', 'ǚ', 'ǜ'] },
];

import { LearningProgress } from '../types/learning';

const STORAGE_KEY = 'vanhan_beginner_progress_v1';

export const DEFAULT_PROGRESS: LearningProgress = {
  masteredVocabIds: [],
  practicedChars: [],
  completedUnits: [],
  quizBestScore: null,
  quizTotalTaken: 0,
  speechSpeed: 'normal',
  unitVideoUrls: {},
  unitReviewBestScores: {},
};

export function loadProgress(): LearningProgress {
  if (typeof window === 'undefined') return DEFAULT_PROGRESS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PROGRESS;
    const parsed = JSON.parse(raw) as Partial<LearningProgress>;
    const rawUrls =
      parsed.unitVideoUrls && typeof parsed.unitVideoUrls === 'object'
        ? { ...parsed.unitVideoUrls }
        : {};
    if (rawUrls[1] === 'https://www.youtube.com/watch?v=EpSs4cdSML0') {
      delete rawUrls[1];
    }
    return {
      masteredVocabIds: Array.isArray(parsed.masteredVocabIds) ? parsed.masteredVocabIds : [],
      practicedChars: Array.isArray(parsed.practicedChars) ? parsed.practicedChars : [],
      completedUnits: Array.isArray(parsed.completedUnits) ? parsed.completedUnits : [],
      quizBestScore: typeof parsed.quizBestScore === 'number' ? parsed.quizBestScore : null,
      quizTotalTaken: typeof parsed.quizTotalTaken === 'number' ? parsed.quizTotalTaken : 0,
      speechSpeed: parsed.speechSpeed === 'slow' ? 'slow' : 'normal',
      unitVideoUrls: rawUrls,
      unitReviewBestScores:
        parsed.unitReviewBestScores && typeof parsed.unitReviewBestScores === 'object'
          ? parsed.unitReviewBestScores
          : {},
    };
  } catch {
    return DEFAULT_PROGRESS;
  }
}

export function saveProgress(progress: LearningProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // Ignore storage quota issues silently
  }
}

export type NavSection = 'path' | 'tones' | 'vocab' | 'pinyinOnly' | 'writing' | 'dialogue';

export interface VocabItem {
  id: string;
  unitId: number;
  hanzi: string;
  pinyin: string;
  hanViet: string;
  meaning: string;
  partOfSpeech: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
}

export interface UnitInfo {
  id: number;
  title: string;
  hanziTitle: string;
  pinyinTitle: string;
  subtitle: string;
  focusPoint: string;
  estimatedMinutes: number;
}

export interface ToneInfo {
  tone: 1 | 2 | 3 | 4 | 5;
  name: string;
  markLabel: string;
  pitchCode: string;
  description: string;
  vietnameseTip: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleMeaning: string;
  points: { x: number; y: number }[];
}

export interface PinyinInitial {
  symbol: string;
  group: string;
  tip: string;
}

export interface PinyinFinal {
  symbol: string;
  tip: string;
}

export interface WritingChar {
  char: string;
  pinyin: string;
  hanViet: string;
  meaning: string;
  radical: string;
  radicalMeaning: string;
  strokeCount: number;
  strokeSequence: string[];
  /** SVG paths in 0..100 coordinate space ordered by standard stroke order */
  paths: string[];
}

export interface DialogueLine {
  speaker: string;
  hanzi: string;
  pinyin: string;
  vietnamese: string;
}

export interface DialogueUnit {
  unitId: number;
  title: string;
  scenario: string;
  culturalNote: string;
  lines: DialogueLine[];
}

export interface LearningProgress {
  masteredVocabIds: string[];
  practicedChars: string[];
  completedUnits: number[];
  quizBestScore: number | null;
  quizTotalTaken: number;
  speechSpeed: 'slow' | 'normal';
  unitVideoUrls: Record<number, string>;
  unitReviewBestScores: Record<number, number>;
}

export interface LessonVocabItem {
  id: string;
  hanzi: string;
  pinyin: string;
  hanViet: string;
  meaning: string;
  exampleHanzi: string;
  examplePinyin: string;
  exampleVi: string;
}

export interface LessonSentenceQuestion {
  prompt: string;
  correctAnswer: string;
  distractors: [string, string, string];
  explanation: string;
}

export interface LessonChapter {
  time: string;
  seconds: number;
  label: string;
}

export interface CourseLesson {
  id: number;
  videoId: string;
  duration: string;
  volume: 1 | 2 | 3 | 4 | 5;
  hskLevel: 'HSK 1' | 'HSK 2' | 'HSK 3' | 'HSK 4' | 'HSK 5';
  hanziTitle: string;
  pinyinTitle: string;
  viTitle: string;
  summary: string;
  grammarPoints: string[];
  chapters?: LessonChapter[];
  vocab: LessonVocabItem[];
  sentenceQuiz: LessonSentenceQuestion;
}


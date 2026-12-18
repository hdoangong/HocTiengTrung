import { CourseLesson, VocabItem } from '../types/learning';
import { COURSE_LESSONS_PART_1 } from './course51Part1';
import { COURSE_LESSONS_PART_2 } from './course51Part2';

export const PLAYLIST_ID = 'PLi-lu5TdBpspiJqKmKvTgfBEYO9rAoa_C';

export const COURSE_51_LESSONS: CourseLesson[] = [
  ...COURSE_LESSONS_PART_1,
  ...COURSE_LESSONS_PART_2,
];

export const COURSE_VOLUMES: {
  volume: 1 | 2 | 3 | 4 | 5;
  label: string;
  range: string;
  hsk: string;
}[] = [
  { volume: 1, label: 'Quyển 1 · HSK 1', range: 'Bài 1–15', hsk: 'HSK 1' },
  { volume: 2, label: 'Quyển 2 · HSK 2', range: 'Bài 16–30', hsk: 'HSK 2' },
  { volume: 3, label: 'Quyển 3 · HSK 3', range: 'Bài 31–40', hsk: 'HSK 3' },
  { volume: 4, label: 'Quyển 4 · HSK 4', range: 'Bài 41–50', hsk: 'HSK 4' },
  { volume: 5, label: 'Quyển 5 · HSK 5', range: 'Bài 51', hsk: 'HSK 5' },
];

export const ALL_COURSE_VOCABULARY: VocabItem[] = COURSE_51_LESSONS.flatMap((lesson) =>
  (lesson.vocab || []).map((v, idx) => ({
    id: v.id || `l${lesson.id}_v${idx + 1}`,
    unitId: lesson.id,
    hanzi: v.hanzi,
    pinyin: v.pinyin,
    hanViet: v.hanViet,
    meaning: v.meaning,
    partOfSpeech: `Bài ${lesson.id} · ${lesson.hskLevel}`,
    exampleHanzi: v.exampleHanzi || '',
    examplePinyin: v.examplePinyin || '',
    exampleVi: v.exampleVi || '',
  }))
);


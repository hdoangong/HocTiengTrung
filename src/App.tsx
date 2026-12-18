import { useEffect, useState } from 'react';
import { DialoguePractice } from './components/DialoguePractice';
import { Header } from './components/Header';
import { PathOverview } from './components/PathOverview';
import { PinyinOnlyStudio } from './components/PinyinOnlyStudio';
import { QuickQuizModal } from './components/QuickQuizModal';
import { TonePinyinLab } from './components/TonePinyinLab';
import { VocabStudio } from './components/VocabStudio';
import { WritingStudio } from './components/WritingStudio';
import { LearningProgress, NavSection } from './types/learning';
import { loadProgress, saveProgress } from './utils/storage';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('path');
  const [vocabUnitFilter, setVocabUnitFilter] = useState<number | 'all'>('all');
  const [dialogueUnitId, setDialogueUnitId] = useState<number>(1);
  const [isQuizOpen, setIsQuizOpen] = useState(false);
  const [progress, setProgress] = useState<LearningProgress>(() => loadProgress());

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartUnitVocab = (unitId: number) => {
    setVocabUnitFilter(unitId);
    setActiveSection('vocab');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartUnitDialogue = (unitId: number) => {
    setDialogueUnitId(unitId);
    setActiveSection('dialogue');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleMastered = (vocabId: string) => {
    setProgress((prev) => {
      const exists = prev.masteredVocabIds.includes(vocabId);
      const next = exists
        ? prev.masteredVocabIds.filter((id) => id !== vocabId)
        : [...prev.masteredVocabIds, vocabId];
      return { ...prev, masteredVocabIds: next };
    });
  };

  const handleTogglePracticedChar = (char: string) => {
    setProgress((prev) => {
      const exists = prev.practicedChars.includes(char);
      const next = exists
        ? prev.practicedChars.filter((c) => c !== char)
        : [...prev.practicedChars, char];
      return { ...prev, practicedChars: next };
    });
  };

  const handleToggleUnitComplete = (unitId: number) => {
    setProgress((prev) => {
      const exists = prev.completedUnits.includes(unitId);
      const next = exists
        ? prev.completedUnits.filter((id) => id !== unitId)
        : [...prev.completedUnits, unitId];
      return { ...prev, completedUnits: next };
    });
  };

  const handleChangeSpeed = (speed: 'slow' | 'normal') => {
    setProgress((prev) => ({ ...prev, speechSpeed: speed }));
  };

  const handleQuizComplete = (score: number) => {
    setProgress((prev) => ({
      ...prev,
      quizBestScore: prev.quizBestScore === null ? score : Math.max(prev.quizBestScore, score),
      quizTotalTaken: prev.quizTotalTaken + 1,
    }));
  };

  const handleSaveUnitVideoUrl = (unitId: number, url: string) => {
    setProgress((prev) => ({
      ...prev,
      unitVideoUrls: {
        ...prev.unitVideoUrls,
        [unitId]: url,
      },
    }));
  };

  const handleSaveUnitReviewScore = (unitId: number, score: number) => {
    setProgress((prev) => {
      const existing = prev.unitReviewBestScores[unitId];
      return {
        ...prev,
        unitReviewBestScores: {
          ...prev.unitReviewBestScores,
          [unitId]: typeof existing === 'number' ? Math.max(existing, score) : score,
        },
      };
    });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-slate-900">
      <Header
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenQuiz={() => setIsQuizOpen(true)}
      />

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeSection === 'path' && (
          <PathOverview
            progress={progress}
            onStartUnitVocab={handleStartUnitVocab}
            onStartUnitDialogue={handleStartUnitDialogue}
            onToggleUnitComplete={handleToggleUnitComplete}
            onTogglePracticedChar={handleTogglePracticedChar}
            onSaveUnitVideoUrl={handleSaveUnitVideoUrl}
            onSaveUnitReviewScore={handleSaveUnitReviewScore}
            onNavigate={handleNavigate}
          />
        )}

        {activeSection === 'tones' && (
          <TonePinyinLab
            speechSpeed={progress.speechSpeed}
            onChangeSpeed={handleChangeSpeed}
          />
        )}

        {activeSection === 'vocab' && (
          <VocabStudio
            initialUnitFilter={vocabUnitFilter}
            masteredIds={progress.masteredVocabIds}
            practicedChars={progress.practicedChars}
            speechSpeed={progress.speechSpeed}
            onChangeSpeed={handleChangeSpeed}
            onToggleMastered={handleToggleMastered}
            onTogglePracticedChar={handleTogglePracticedChar}
          />
        )}

        {activeSection === 'pinyinOnly' && (
          <PinyinOnlyStudio
            speechSpeed={progress.speechSpeed}
            onChangeSpeed={handleChangeSpeed}
          />
        )}

        {activeSection === 'writing' && (
          <WritingStudio
            practicedChars={progress.practicedChars}
            speechSpeed={progress.speechSpeed}
            onTogglePracticed={handleTogglePracticedChar}
          />
        )}

        {activeSection === 'dialogue' && (
          <DialoguePractice
            initialUnitId={dialogueUnitId}
            practicedChars={progress.practicedChars}
            speechSpeed={progress.speechSpeed}
            onChangeSpeed={handleChangeSpeed}
            onTogglePracticedChar={handleTogglePracticedChar}
          />
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>Vân Hán · Lộ trình 51 bài học tiếng Trung HSK 1–5</span>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => handleNavigate('tones')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Thanh điệu
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('vocab')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Từ vựng
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('pinyinOnly')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Chỉ Pinyin
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('writing')}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Luyện viết
            </button>
            <button
              type="button"
              onClick={() => setIsQuizOpen(true)}
              className="hover:text-slate-900 transition-colors cursor-pointer"
            >
              Kiểm tra nhanh
            </button>
          </div>
        </div>
      </footer>

      <QuickQuizModal
        isOpen={isQuizOpen}
        speechSpeed={progress.speechSpeed}
        onClose={() => setIsQuizOpen(false)}
        onComplete={handleQuizComplete}
      />
    </div>
  );
}

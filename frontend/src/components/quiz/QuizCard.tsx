'use client';
import React, { useState, useCallback, useRef } from 'react';
import { Question, AnswerResult } from '@/types';
import { api } from '@/lib/api';
import { ChoiceButton } from '@/components/quiz/ChoiceButton';
import { FeedbackOverlay } from '@/components/quiz/FeedbackOverlay';
import { DifficultyBar } from '@/components/ui/DifficultyBar';
import { Badge } from '@/components/ui/Badge';

const LABELS = ['A', 'B', 'C', 'D'];

interface QuizCardProps {
  userId: string;
  sessionId: string;
  stateVersion: number;
  onAnswered: (result: AnswerResult, nextQ: Question) => void;
  onScoreUpdate: (score: number, streak: number, maxStreak: number, difficulty: number) => void;
}

export const QuizCard = React.memo(({
  userId, sessionId, stateVersion, onAnswered, onScoreUpdate
}: QuizCardProps) => {
  const [question, setQuestion] = useState<Question | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [result, setResult] = useState<AnswerResult | null>(null);
  const [loadingQ, setLoadingQ] = useState(false);
  const [loadingA, setLoadingA] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [questionCount, setQuestionCount] = useState(0);
  const sessionRef = useRef(sessionId);
  const versionRef = useRef(stateVersion);

  // Load initial question
  React.useEffect(() => {
    if (!userId) return;
    loadQuestion();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const loadQuestion = useCallback(async (sid?: string) => {
    if (!userId) return;
    setLoadingQ(true);
    setError(null);
    try {
      const q = await api.getNextQuestion(userId, sid || sessionRef.current || undefined);
      sessionRef.current = q.sessionId;
      versionRef.current = q.stateVersion;
      setQuestion(q);
      setSelected(null);
      setResult(null);
      setQuestionCount(c => c + 1);
      onScoreUpdate(q.currentScore, q.currentStreak, q.maxStreak, q.currentDifficulty);
    } catch (e: unknown) {
      setError((e as Error).message || 'Failed to load question');
    } finally {
      setLoadingQ(false);
    }
  }, [userId, onScoreUpdate]);

  const handleSelect = useCallback((choice: string) => {
    if (selected || result || !question) return;
    setSelected(choice);
  }, [selected, result, question]);

  const handleSubmit = useCallback(async () => {
    if (!question || !selected || loadingA) return;
    setLoadingA(true);
    setError(null);
    try {
      const ans = await api.submitAnswer({
        userId,
        sessionId: sessionRef.current,
        questionId: question.questionId,
        answer: selected,
        stateVersion: versionRef.current,
      });
      versionRef.current = ans.stateVersion;
      setResult(ans);
      onScoreUpdate(ans.totalScore, ans.newStreak, ans.maxStreak, ans.newDifficulty);
    } catch (e: unknown) {
      setError((e as Error).message || 'Failed to submit answer');
    } finally {
      setLoadingA(false);
    }
  }, [question, selected, loadingA, userId, onScoreUpdate]);

  const handleNext = useCallback(async () => {
    if (!result) return;
    await loadQuestion(sessionRef.current);
  }, [result, loadQuestion]);

  // Auto-submit when selection made
  React.useEffect(() => {
    if (selected && !result) {
      handleSubmit();
    }
  }, [selected, result, handleSubmit]);

  if (loadingQ && !question) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 300, gap: 12, color: 'var(--clr-text-2)' }}>
        <span style={{ width: 24, height: 24, border: '3px solid var(--clr-accent)', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
        Loading question...
      </div>
    );
  }

  if (error) {
    return (
      <div style={{ textAlign: 'center', padding: 'var(--sp-8)', color: 'var(--clr-wrong)' }}>
        <div style={{ fontSize: 40, marginBottom: 'var(--sp-4)' }}>⚠️</div>
        <p style={{ marginBottom: 'var(--sp-4)' }}>{error}</p>
        <button onClick={() => loadQuestion()} style={{ padding: 'var(--sp-3) var(--sp-6)', background: 'var(--clr-accent)', border: 'none', borderRadius: 'var(--radius-md)', color: '#000', fontWeight: 700, cursor: 'pointer', fontFamily: 'var(--font-display)' }}>
          Try Again
        </button>
      </div>
    );
  }

  if (!question) return null;

  // Map correctness of each choice
  const getChoiceState = (choice: string): boolean | null => {
    if (!result) return null;
    if (choice === result.correctAnswer) return true;
    if (choice === selected && !result.correct) return false;
    return null;
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
      {/* Question meta */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 'var(--sp-3)' }}>
        <div style={{ display: 'flex', gap: 'var(--sp-2)', flexWrap: 'wrap' }}>
          {question.tags?.map(t => (
            <Badge key={t} variant="neutral" size="sm">{t}</Badge>
          ))}
        </div>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', color: 'var(--clr-text-3)' }}>
          Q#{questionCount}
        </span>
      </div>

      {/* Difficulty */}
      <DifficultyBar difficulty={question.difficulty} />

      {/* Question prompt */}
      <div style={{
        padding: 'var(--sp-6)',
        background: 'var(--clr-bg-2)',
        border: '1px solid var(--clr-border)',
        borderRadius: 'var(--radius-lg)',
        animation: 'slide-up 0.35s ease both',
      }}>
        <p style={{
          fontSize: 'var(--fs-xl)',
          fontWeight: 600,
          lineHeight: 1.45,
          color: 'var(--clr-text)',
          letterSpacing: '-0.01em',
        }}>
          {question.prompt}
        </p>
      </div>

      {/* Choices */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-3)' }}>
        {question.choices.map((choice, i) => (
          <ChoiceButton
            key={choice}
            label={LABELS[i]}
            text={choice}
            selected={selected === choice}
            correct={getChoiceState(choice)}
            disabled={!!selected || !!result || loadingA}
            onClick={() => handleSelect(choice)}
          />
        ))}
      </div>

      {/* Loading answer */}
      {loadingA && !result && (
        <div style={{ textAlign: 'center', color: 'var(--clr-text-3)', fontSize: 'var(--fs-sm)', fontFamily: 'var(--font-mono)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <span style={{ width: 14, height: 14, border: '2px solid var(--clr-accent)', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
          Checking...
        </div>
      )}

      {/* Feedback */}
      {result && (
        <FeedbackOverlay result={result} onNext={handleNext} loading={loadingQ} />
      )}
    </div>
  );
});
QuizCard.displayName = 'QuizCard';

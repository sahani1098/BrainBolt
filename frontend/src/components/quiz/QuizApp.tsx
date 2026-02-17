'use client';
import React, { useState, useCallback } from 'react';
import { useUserId } from '@/hooks/useUserId';
import { useLeaderboard } from '@/hooks/useLeaderboard';
import { QuizCard } from '@/components/quiz/QuizCard';
import { LeaderboardPanel } from '@/components/leaderboard/LeaderboardPanel';
import { MetricsPanel } from '@/components/quiz/MetricsPanel';
import { ScoreDisplay } from '@/components/ui/ScoreDisplay';
import { StreakDisplay } from '@/components/ui/StreakDisplay';
import { DifficultyBar } from '@/components/ui/DifficultyBar';
import { LeaderboardEntry } from '@/types';

interface QuizAppProps {
  initialLeaderboard: {
    scoreBoard: LeaderboardEntry[];
    streakBoard: LeaderboardEntry[];
  };
}

interface PlayerStats {
  score: number;
  streak: number;
  maxStreak: number;
  difficulty: number;
  lastDelta: number | null;
  multiplier: number;
}

export function QuizApp({ initialLeaderboard }: QuizAppProps) {
  const { userId, resetUser } = useUserId();
  const [started, setStarted] = useState(false);
  const [sessionId, setSessionId] = useState<string>('');
  const [stateVersion, setStateVersion] = useState(0);
  const [stats, setStats] = useState<PlayerStats>({
    score: 0, streak: 0, maxStreak: 0, difficulty: 3, lastDelta: null, multiplier: 1,
  });

  const { scoreBoard, streakBoard, userScoreRank, userStreakRank, loading: lbLoading, refresh: refreshLB } =
    useLeaderboard(userId, 4000);

  const handleScoreUpdate = useCallback((score: number, streak: number, maxStreak: number, difficulty: number) => {
    setStats(prev => ({
      ...prev,
      lastDelta: score - prev.score,
      score, streak, maxStreak, difficulty,
    }));
  }, []);

  const handleAnswered = useCallback(() => {
    refreshLB();
  }, [refreshLB]);

  // Use server-rendered initial data until live data arrives
  const displayScoreBoard = scoreBoard.length > 0 ? scoreBoard : initialLeaderboard.scoreBoard;
  const displayStreakBoard = streakBoard.length > 0 ? streakBoard : initialLeaderboard.streakBoard;

  if (!userId) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ width: 24, height: 24, border: '3px solid var(--clr-accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.7s linear infinite' }} />
      </div>
    );
  }

  return (
    <div style={{ position: 'relative', zIndex: 1, minHeight: '100vh' }}>
      {/* Top Nav */}
      <nav style={{
        position: 'sticky', top: 0, zIndex: 100,
        background: 'rgba(8,11,20,0.9)',
        backdropFilter: 'blur(12px)',
        borderBottom: '1px solid var(--clr-border)',
        padding: '0 var(--sp-6)',
        height: 60,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
          <span style={{ fontSize: 24 }}>⚡</span>
          <span style={{
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            fontSize: 'var(--fs-xl)',
            background: 'linear-gradient(135deg, var(--clr-accent), #7C3AED)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            letterSpacing: '-0.03em',
          }}>
            BrainBolt
          </span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-3)' }}>
          <span style={{ fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-xs)', color: 'var(--clr-text-3)' }}>
            {userId}
          </span>
          {started && (
            <button
              onClick={() => { resetUser(); setStarted(false); setStats({ score:0,streak:0,maxStreak:0,difficulty:3,lastDelta:null,multiplier:1 }); }}
              style={{ padding: '6px 14px', background: 'transparent', border: '1px solid var(--clr-border)', borderRadius: 'var(--radius-md)', color: 'var(--clr-text-2)', fontSize: 'var(--fs-xs)', fontFamily: 'var(--font-display)', fontWeight: 600, cursor: 'pointer' }}
            >
              New Session
            </button>
          )}
        </div>
      </nav>

      {!started ? (
        /* ── Landing Page ── */
        <LandingPage onStart={() => setStarted(true)} scoreBoard={displayScoreBoard} streakBoard={displayStreakBoard} userId={userId} />
      ) : (
        /* ── Game Layout ── */
        <main style={{ maxWidth: 1280, margin: '0 auto', padding: 'var(--sp-6)', display: 'grid', gridTemplateColumns: '1fr 360px', gap: 'var(--sp-6)', alignItems: 'start' }}
          className="quiz-layout">
          {/* Left: Quiz */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--sp-5)' }}>
            {/* Stats bar */}
            <div style={{ display: 'flex', gap: 'var(--sp-4)', flexWrap: 'wrap' }}>
              <ScoreDisplay
                score={stats.score}
                delta={stats.lastDelta}
                rank={userScoreRank}
              />
              <StreakDisplay
                streak={stats.streak}
                maxStreak={stats.maxStreak}
                multiplier={stats.multiplier}
              />
              <div style={{ flex: 1, minWidth: 200, padding: 'var(--sp-4)', background: 'var(--clr-surface)', border: '1px solid var(--clr-border)', borderRadius: 'var(--radius-lg)' }}>
                <DifficultyBar difficulty={stats.difficulty} />
              </div>
            </div>

            {/* Quiz card */}
            <div style={{
              background: 'var(--clr-bg-2)',
              border: '1px solid var(--clr-border)',
              borderRadius: 'var(--radius-xl)',
              padding: 'var(--sp-8)',
              boxShadow: 'var(--shadow-lg)',
            }}>
              <QuizCard
                userId={userId}
                sessionId={sessionId}
                stateVersion={stateVersion}
                onAnswered={handleAnswered}
                onScoreUpdate={(score, streak, maxStreak, difficulty) => {
                  handleScoreUpdate(score, streak, maxStreak, difficulty);
                }}
              />
            </div>

            {/* Metrics */}
            <MetricsPanel userId={userId} totalScore={stats.score} streak={stats.streak} />
          </div>

          {/* Right: Leaderboard */}
          <div style={{ position: 'sticky', top: 80 }}>
            <LeaderboardPanel
              scoreBoard={displayScoreBoard}
              streakBoard={displayStreakBoard}
              userId={userId}
              userScoreRank={userScoreRank}
              userStreakRank={userStreakRank}
              loading={lbLoading}
            />
          </div>
        </main>
      )}

      <style>{`
        @media (max-width: 900px) {
          .quiz-layout {
            grid-template-columns: 1fr !important;
          }
        }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slide-up {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes bounce-in {
          0% { opacity: 0; transform: scale(0.6); }
          60% { opacity: 1; transform: scale(1.1); }
          100% { transform: scale(1); }
        }
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          20% { transform: translateX(-8px); }
          40% { transform: translateX(8px); }
          60% { transform: translateX(-5px); }
          80% { transform: translateX(5px); }
        }
        @keyframes pulse-glow {
          0%, 100% { box-shadow: 0 0 16px rgba(0,229,255,0.2); }
          50% { box-shadow: 0 0 32px rgba(0,229,255,0.5); }
        }
        @keyframes number-count {
          from { opacity: 0.5; transform: scale(0.8); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes float {
          0%, 100% { transform: translateY(0); }
          50% { transform: translateY(-8px); }
        }
      `}</style>
    </div>
  );
}

// ── Landing Page ─────────────────────────────────────────────
function LandingPage({
  onStart,
  scoreBoard,
  streakBoard,
  userId,
}: {
  onStart: () => void;
  scoreBoard: LeaderboardEntry[];
  streakBoard: LeaderboardEntry[];
  userId: string;
}) {
  return (
    <main style={{ maxWidth: 1200, margin: '0 auto', padding: 'var(--sp-10) var(--sp-6)' }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', marginBottom: 'var(--sp-16)' }}>
        <div style={{ fontSize: 80, marginBottom: 'var(--sp-5)', animation: 'float 3s ease-in-out infinite' }}>⚡</div>
        <h1 style={{
          fontSize: 'clamp(48px, 8vw, 96px)',
          fontWeight: 800,
          letterSpacing: '-0.04em',
          lineHeight: 0.95,
          marginBottom: 'var(--sp-5)',
          background: 'linear-gradient(135deg, #fff 30%, var(--clr-accent) 60%, #7C3AED)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          BrainBolt
        </h1>
        <p style={{
          fontSize: 'var(--fs-xl)',
          color: 'var(--clr-text-2)',
          maxWidth: 520,
          margin: '0 auto var(--sp-8)',
          lineHeight: 1.6,
        }}>
          The adaptive infinite quiz that matches your intelligence. Every answer shapes the next question.
        </p>

        <button
          onClick={onStart}
          style={{
            padding: 'var(--sp-5) var(--sp-12)',
            fontSize: 'var(--fs-xl)',
            fontFamily: 'var(--font-display)',
            fontWeight: 800,
            background: 'var(--clr-accent)',
            border: 'none',
            borderRadius: 'var(--radius-lg)',
            color: '#000',
            cursor: 'pointer',
            boxShadow: '0 0 48px rgba(0,229,255,0.35)',
            transition: 'all 0.2s ease',
            letterSpacing: '-0.02em',
          }}
          onMouseEnter={e => { (e.target as HTMLElement).style.transform = 'scale(1.05)'; (e.target as HTMLElement).style.boxShadow = '0 0 64px rgba(0,229,255,0.5)'; }}
          onMouseLeave={e => { (e.target as HTMLElement).style.transform = 'scale(1)'; (e.target as HTMLElement).style.boxShadow = '0 0 48px rgba(0,229,255,0.35)'; }}
        >
          Start Quiz →
        </button>
      </div>

      {/* Features */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 'var(--sp-5)', marginBottom: 'var(--sp-16)' }}>
        {[
          { icon: '🧠', title: 'Adaptive Difficulty', desc: 'Difficulty tracks your performance using momentum-based algorithm to prevent ping-pong instability.' },
          { icon: '🔥', title: 'Streak Multiplier', desc: 'Build streaks to earn up to 5× score multiplier. Break your streak and watch difficulty fall.' },
          { icon: '🏆', title: 'Live Leaderboards', desc: 'Compete globally with live-updating score and streak leaderboards refreshing every 4 seconds.' },
          { icon: '📊', title: 'Real-Time Metrics', desc: 'Track accuracy, difficulty histogram, and recent performance window as you play.' },
        ].map(f => (
          <div key={f.title} style={{
            padding: 'var(--sp-6)',
            background: 'var(--clr-surface)',
            border: '1px solid var(--clr-border)',
            borderRadius: 'var(--radius-xl)',
            transition: 'all 0.2s ease',
          }}
            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'rgba(0,229,255,0.4)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(-4px)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--clr-border)'; (e.currentTarget as HTMLElement).style.transform = 'translateY(0)'; }}
          >
            <div style={{ fontSize: 36, marginBottom: 'var(--sp-4)' }}>{f.icon}</div>
            <h3 style={{ fontSize: 'var(--fs-md)', fontWeight: 700, marginBottom: 'var(--sp-2)' }}>{f.title}</h3>
            <p style={{ fontSize: 'var(--fs-sm)', color: 'var(--clr-text-2)', lineHeight: 1.6 }}>{f.desc}</p>
          </div>
        ))}
      </div>

      {/* Preview leaderboards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 'var(--sp-6)' }}>
        <MiniLeaderboard title="🎯 Top Scores" entries={scoreBoard} valueKey="score" />
        <MiniLeaderboard title="🔥 Top Streaks" entries={streakBoard} valueKey="maxStreak" />
      </div>
    </main>
  );
}

function MiniLeaderboard({ title, entries, valueKey }: { title: string; entries: LeaderboardEntry[]; valueKey: 'score' | 'maxStreak' }) {
  const RANK_ICONS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };
  return (
    <div style={{ background: 'var(--clr-surface)', border: '1px solid var(--clr-border)', borderRadius: 'var(--radius-xl)', overflow: 'hidden' }}>
      <div style={{ padding: 'var(--sp-5) var(--sp-6)', borderBottom: '1px solid var(--clr-border)', fontWeight: 700, fontSize: 'var(--fs-md)' }}>
        {title}
      </div>
      {entries.length === 0 ? (
        <div style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--clr-text-3)', fontSize: 'var(--fs-sm)' }}>
          Be the first to play!
        </div>
      ) : (
        entries.slice(0, 5).map((e, i) => (
          <div key={e.userId} style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-4)', padding: 'var(--sp-3) var(--sp-6)', borderBottom: '1px solid var(--clr-bg-3)', animation: `slide-up 0.3s ease ${i * 0.05}s both` }}>
            <span style={{ fontFamily: 'var(--font-mono)', minWidth: 28, textAlign: 'center' }}>{RANK_ICONS[e.rank] || `#${e.rank}`}</span>
            <span style={{ flex: 1, fontFamily: 'var(--font-mono)', fontSize: 'var(--fs-sm)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', color: 'var(--clr-text-2)' }}>{e.userId}</span>
            <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: valueKey === 'score' ? 'var(--clr-accent)' : 'var(--clr-warn)' }}>
              {valueKey === 'score' ? (e.score || 0).toLocaleString() : `${e.maxStreak} 🔥`}
            </span>
          </div>
        ))
      )}
    </div>
  );
}

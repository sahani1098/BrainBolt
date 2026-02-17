'use client';
import React, { useState } from 'react';
import { LeaderboardEntry } from '@/types';

interface LeaderboardPanelProps {
  scoreBoard: LeaderboardEntry[];
  streakBoard: LeaderboardEntry[];
  userId: string;
  userScoreRank: number | null;
  userStreakRank: number | null;
  loading: boolean;
}

const RANK_COLORS: Record<number, string> = {
  1: 'var(--clr-gold)',
  2: 'var(--clr-silver)',
  3: 'var(--clr-bronze)',
};

const RANK_ICONS: Record<number, string> = { 1: '🥇', 2: '🥈', 3: '🥉' };

export const LeaderboardPanel = React.memo(({
  scoreBoard, streakBoard, userId, userScoreRank, userStreakRank, loading
}: LeaderboardPanelProps) => {
  const [tab, setTab] = useState<'score' | 'streak'>('score');
  const board = tab === 'score' ? scoreBoard : streakBoard;
  const userRank = tab === 'score' ? userScoreRank : userStreakRank;

  return (
    <div style={{
      background: 'var(--clr-surface)',
      border: '1px solid var(--clr-border)',
      borderRadius: 'var(--radius-xl)',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: 'var(--sp-5) var(--sp-6)',
        borderBottom: '1px solid var(--clr-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 'var(--sp-3)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
          <span style={{ fontSize: 20 }}>🏆</span>
          <span style={{ fontWeight: 700, fontSize: 'var(--fs-md)', letterSpacing: '-0.01em' }}>
            Leaderboard
          </span>
          {loading && (
            <span style={{ width: 12, height: 12, border: '2px solid var(--clr-accent)', borderTopColor: 'transparent', borderRadius: '50%', display: 'inline-block', animation: 'spin 0.7s linear infinite' }} />
          )}
        </div>
        {/* Tab switcher */}
        <div style={{ display: 'flex', background: 'var(--clr-bg-2)', borderRadius: 'var(--radius-md)', padding: 3, gap: 3 }}>
          {(['score', 'streak'] as const).map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              padding: '4px 12px',
              borderRadius: 'var(--radius-sm)',
              border: 'none',
              background: tab === t ? 'var(--clr-accent)' : 'transparent',
              color: tab === t ? '#000' : 'var(--clr-text-2)',
              fontSize: 'var(--fs-xs)',
              fontFamily: 'var(--font-display)',
              fontWeight: 700,
              cursor: 'pointer',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              transition: 'all 0.15s ease',
            }}>
              {t === 'score' ? '🎯 Score' : '🔥 Streak'}
            </button>
          ))}
        </div>
      </div>

      {/* Your rank */}
      {userRank && (
        <div style={{
          padding: 'var(--sp-3) var(--sp-6)',
          background: 'rgba(0,229,255,0.06)',
          borderBottom: '1px solid var(--clr-border)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <span style={{ fontSize: 'var(--fs-xs)', color: 'var(--clr-text-2)', fontFamily: 'var(--font-mono)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
            Your rank
          </span>
          <span style={{
            fontFamily: 'var(--font-mono)',
            fontWeight: 800,
            fontSize: 'var(--fs-md)',
            color: userRank <= 3 ? RANK_COLORS[userRank] : 'var(--clr-accent)',
          }}>
            #{userRank}
          </span>
        </div>
      )}

      {/* Board rows */}
      <div style={{ maxHeight: 360, overflowY: 'auto' }}>
        {board.length === 0 && !loading && (
          <div style={{ padding: 'var(--sp-8)', textAlign: 'center', color: 'var(--clr-text-3)', fontSize: 'var(--fs-sm)' }}>
            No players yet. Start playing!
          </div>
        )}
        {board.map((entry, i) => {
          const isMe = entry.userId === userId;
          const rankColor = RANK_COLORS[entry.rank] || 'var(--clr-text-3)';
          return (
            <div key={entry.userId} style={{
              display: 'flex',
              alignItems: 'center',
              gap: 'var(--sp-4)',
              padding: 'var(--sp-3) var(--sp-6)',
              borderBottom: '1px solid var(--clr-bg-3)',
              background: isMe ? 'rgba(0,229,255,0.05)' : 'transparent',
              transition: 'background 0.15s ease',
              animation: `slide-up 0.3s ease ${i * 0.04}s both`,
            }}>
              {/* Rank */}
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                fontSize: 'var(--fs-sm)',
                color: rankColor,
                minWidth: 28,
                textAlign: 'center',
              }}>
                {RANK_ICONS[entry.rank] || `#${entry.rank}`}
              </span>
              {/* User ID */}
              <span style={{
                flex: 1,
                fontFamily: 'var(--font-mono)',
                fontSize: 'var(--fs-sm)',
                color: isMe ? 'var(--clr-accent)' : 'var(--clr-text)',
                fontWeight: isMe ? 700 : 400,
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}>
                {isMe ? '👤 You' : entry.userId}
              </span>
              {/* Value */}
              <span style={{
                fontFamily: 'var(--font-mono)',
                fontWeight: 700,
                fontSize: 'var(--fs-sm)',
                color: tab === 'score' ? 'var(--clr-accent)' : 'var(--clr-warn)',
              }}>
                {tab === 'score' ? (entry.score || 0).toLocaleString() : `${entry.maxStreak} 🔥`}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
});
LeaderboardPanel.displayName = 'LeaderboardPanel';

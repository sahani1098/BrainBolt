import { useState, useEffect, useCallback, useRef } from 'react';
import { api } from '@/lib/api';
import { LeaderboardEntry } from '@/types';

interface LeaderboardState {
  scoreBoard: LeaderboardEntry[];
  streakBoard: LeaderboardEntry[];
  userScoreRank: number | null;
  userStreakRank: number | null;
  total: number;
  loading: boolean;
}

export function useLeaderboard(userId: string, pollInterval = 5000) {
  const [state, setState] = useState<LeaderboardState>({
    scoreBoard: [],
    streakBoard: [],
    userScoreRank: null,
    userStreakRank: null,
    total: 0,
    loading: true,
  });
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const fetch = useCallback(async () => {
    if (!userId) return;
    try {
      const [scoreRes, streakRes] = await Promise.all([
        api.getScoreLeaderboard(userId),
        api.getStreakLeaderboard(userId),
      ]);
      setState({
        scoreBoard: scoreRes.leaderboard,
        streakBoard: streakRes.leaderboard,
        userScoreRank: scoreRes.userRank,
        userStreakRank: streakRes.userRank,
        total: scoreRes.total,
        loading: false,
      });
    } catch { /* ignore polling errors */ }
  }, [userId]);

  useEffect(() => {
    fetch();
    timerRef.current = setInterval(fetch, pollInterval);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [fetch, pollInterval]);

  return { ...state, refresh: fetch };
}

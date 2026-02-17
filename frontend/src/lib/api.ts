import { v4 as uuidv4 } from 'uuid';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Unknown error' }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

export const api = {
  getNextQuestion: (userId: string, sessionId?: string) => {
    const params = new URLSearchParams({ userId });
    if (sessionId) params.set('sessionId', sessionId);
    return request<import('@/types').Question>(`/v1/quiz/next?${params}`);
  },

  submitAnswer: (payload: {
    userId: string;
    sessionId: string;
    questionId: string;
    answer: string;
    stateVersion: number;
  }) =>
    request<import('@/types').AnswerResult>('/v1/quiz/answer', {
      method: 'POST',
      body: JSON.stringify({
        ...payload,
        answerIdempotencyKey: uuidv4(),
      }),
    }),

  getMetrics: (userId: string) =>
    request<import('@/types').Metrics>(`/v1/quiz/metrics?userId=${userId}`),

  getScoreLeaderboard: (userId?: string) => {
    const params = userId ? `?userId=${userId}` : '';
    return request<{ leaderboard: import('@/types').LeaderboardEntry[]; userRank: number | null; total: number }>(
      `/v1/leaderboard/score${params}`
    );
  },

  getStreakLeaderboard: (userId?: string) => {
    const params = userId ? `?userId=${userId}` : '';
    return request<{ leaderboard: import('@/types').LeaderboardEntry[]; userRank: number | null; total: number }>(
      `/v1/leaderboard/streak${params}`
    );
  },
};

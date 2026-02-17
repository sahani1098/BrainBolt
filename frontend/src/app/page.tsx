import { Suspense } from 'react';
import { QuizApp } from '@/components/quiz/QuizApp';

// SSR: fetch initial leaderboard snapshot on server
async function getInitialLeaderboard() {
  const API = process.env.NEXT_PUBLIC_API_URL || 'http://backend:4000';
  try {
    const [scoreRes, streakRes] = await Promise.all([
      fetch(`${API}/v1/leaderboard/score`, { next: { revalidate: 10 } }),
      fetch(`${API}/v1/leaderboard/streak`, { next: { revalidate: 10 } }),
    ]);
    const score = await scoreRes.json();
    const streak = await streakRes.json();
    return { scoreBoard: score.leaderboard ?? [], streakBoard: streak.leaderboard ?? [] };
  } catch {
    return { scoreBoard: [], streakBoard: [] };
  }
}

export default async function HomePage() {
  const initialLeaderboard = await getInitialLeaderboard();
  return (
    <Suspense fallback={<div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--clr-text-2)' }}>Loading BrainBolt…</div>}>
      <QuizApp initialLeaderboard={initialLeaderboard} />
    </Suspense>
  );
}

export interface Question {
  questionId: string;
  difficulty: number;
  prompt: string;
  choices: string[];
  tags: string[];
  sessionId: string;
  userId: string;
  stateVersion: number;
  currentScore: number;
  currentStreak: number;
  maxStreak: number;
  currentDifficulty: number;
}

export interface AnswerResult {
  correct: boolean;
  correctAnswer: string;
  newDifficulty: number;
  newStreak: number;
  maxStreak: number;
  scoreDelta: number;
  totalScore: number;
  accuracy: number;
  stateVersion: number;
  leaderboardRankScore: number;
  leaderboardRankStreak: number;
  streakMultiplier: number;
}

export interface Metrics {
  currentDifficulty: number;
  streak: number;
  maxStreak: number;
  totalScore: number;
  accuracy: number;
  totalAnswered: number;
  totalCorrect: number;
  difficultyHistogram: Record<string, number>;
  recentPerformance: {
    last5: boolean[];
    correctInLast5: number;
  };
  streakMultiplier: number;
}

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  score?: number;
  maxStreak?: number;
  streak?: number;
}

export interface GameState {
  userId: string;
  sessionId: string | null;
  stateVersion: number;
  currentScore: number;
  currentStreak: number;
  maxStreak: number;
  currentDifficulty: number;
  accuracy: number;
  totalAnswered: number;
  phase: 'landing' | 'playing' | 'result';
}

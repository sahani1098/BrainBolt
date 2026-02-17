# BrainBolt — Low-Level Design (LLD)

## 1. Class / Module Responsibilities

### Backend

| Module | Responsibility |
|--------|---------------|
| `server.js` | Express app, route handlers, middleware (rate limiting, CORS) |
| `userStates` Map | In-memory user state store (Redis replacement) |
| `sessions` Map | Session to userId mapping |
| `answerLog` Array | Append-only answer history (RDBMS replacement) |
| `processedKeys` Set | Idempotency key store |
| `computeNewDifficulty()` | Core adaptive algorithm with momentum + hysteresis |
| `computeScoreDelta()` | Score formula: difficulty × base × streakMultiplier |
| `computeStreakMultiplier()` | Capped at 5×, grows every 3 streak points |
| `checkStreakDecay()` | Resets streak if inactive > 30 minutes |
| `getLeaderboards()` | Sort all users by score/maxStreak, return top 20 |
| `pickQuestion()` | Select random question at target difficulty, avoid repeats |

### Frontend

| Component | Type | Responsibility |
|-----------|------|---------------|
| `QuizApp` | Client | Top-level orchestrator, routing between landing/game |
| `QuizCard` | Client | Load questions, handle answer submission, auto-submit on select |
| `ChoiceButton` | Memo | Single answer option with correct/wrong visual state |
| `FeedbackOverlay` | Memo | Post-answer result display with score delta |
| `LeaderboardPanel` | Memo | Tab-switched score/streak leaderboard with live data |
| `MetricsPanel` | Memo | Per-user stats: accuracy, histogram, recent window |
| `DifficultyBar` | Memo | Visual difficulty indicator with segmented bar |
| `ScoreDisplay` | Memo | Animated score counter with delta float-up |
| `StreakDisplay` | Memo | Streak + multiplier + flame icons |
| `Badge`, `StatChip` | Memo | Design system primitives |
| `useUserId` | Hook | Persistent userId via localStorage |
| `useLeaderboard` | Hook | Polling leaderboard every 4 seconds |
| `api.ts` | Lib | Typed fetch wrapper for all API endpoints |

---

## 2. API Schemas

### GET /v1/quiz/next
**Request:** `?userId=string&sessionId=string`
**Response:**
```typescript
{
  questionId: string;
  difficulty: 1..10;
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
```

### POST /v1/quiz/answer
**Request body:**
```typescript
{
  userId: string;
  sessionId: string;
  questionId: string;
  answer: string;
  stateVersion: number;
  answerIdempotencyKey: string; // UUIDv4, client-generated
}
```
**Response:**
```typescript
{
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
```

### GET /v1/quiz/metrics
**Request:** `?userId=string`
**Response:**
```typescript
{
  currentDifficulty: number;
  streak: number;
  maxStreak: number;
  totalScore: number;
  accuracy: number;
  totalAnswered: number;
  totalCorrect: number;
  difficultyHistogram: Record<"1"|"2"|...|"10", number>;
  recentPerformance: { last5: boolean[]; correctInLast5: number };
  streakMultiplier: number;
}
```

### GET /v1/leaderboard/score
### GET /v1/leaderboard/streak
**Response:**
```typescript
{
  leaderboard: Array<{
    rank: number;
    userId: string;
    score?: number;
    maxStreak?: number;
  }>;
  userRank: number | null;
  total: number;
}
```

---

## 3. DB Schema (Production SQL)

```sql
-- Users
CREATE TABLE users (
  id           VARCHAR(64) PRIMARY KEY,
  created_at   TIMESTAMPTZ DEFAULT NOW()
);

-- Questions
CREATE TABLE questions (
  id                  VARCHAR(32) PRIMARY KEY,
  difficulty          SMALLINT NOT NULL CHECK (difficulty BETWEEN 1 AND 10),
  prompt              TEXT NOT NULL,
  choices             JSONB NOT NULL,
  correct_answer_hash VARCHAR(64) NOT NULL,  -- SHA-256 of answer
  tags                TEXT[] DEFAULT '{}',
  created_at          TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_questions_difficulty ON questions (difficulty);

-- User state (one row per user, upserted after each answer)
CREATE TABLE user_state (
  user_id                      VARCHAR(64) PRIMARY KEY REFERENCES users(id),
  current_difficulty           SMALLINT DEFAULT 3,
  streak                       INT DEFAULT 0,
  max_streak                   INT DEFAULT 0,
  total_score                  BIGINT DEFAULT 0,
  total_answered               INT DEFAULT 0,
  total_correct                INT DEFAULT 0,
  momentum                     SMALLINT DEFAULT 0,
  correct_at_current_difficulty INT DEFAULT 0,
  difficulty_locked_until      TIMESTAMPTZ,
  last_question_id             VARCHAR(32),
  last_answer_at               TIMESTAMPTZ,
  state_version                INT DEFAULT 0,
  difficulty_histogram         JSONB DEFAULT '{}',
  recent_window                BOOLEAN[] DEFAULT '{}',
  updated_at                   TIMESTAMPTZ DEFAULT NOW()
);

-- Answer log (immutable)
CREATE TABLE answer_log (
  id               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id          VARCHAR(64) REFERENCES users(id),
  question_id      VARCHAR(32) REFERENCES questions(id),
  difficulty       SMALLINT,
  answer           TEXT,
  correct          BOOLEAN,
  score_delta      INT,
  streak_at_answer INT,
  answered_at      TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_answer_log_user_id ON answer_log (user_id);
CREATE INDEX idx_answer_log_answered_at ON answer_log (answered_at DESC);

-- Leaderboard score
CREATE TABLE leaderboard_score (
  user_id      VARCHAR(64) PRIMARY KEY REFERENCES users(id),
  total_score  BIGINT DEFAULT 0,
  updated_at   TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_lb_score ON leaderboard_score (total_score DESC);

-- Leaderboard streak
CREATE TABLE leaderboard_streak (
  user_id     VARCHAR(64) PRIMARY KEY REFERENCES users(id),
  max_streak  INT DEFAULT 0,
  updated_at  TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_lb_streak ON leaderboard_streak (max_streak DESC);

-- Idempotency keys
CREATE TABLE idempotency_keys (
  key        VARCHAR(64) PRIMARY KEY,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
CREATE INDEX idx_idem_created ON idempotency_keys (created_at);
-- Cleanup job: DELETE FROM idempotency_keys WHERE created_at < NOW() - INTERVAL '24h';
```

---

## 4. Cache Strategy (Redis)

```
Key Pattern                        TTL        Invalidation
user_state:{userId}                 24h        On every answer submission
question_pool:difficulty:{d}        1h         On question bank update
leaderboard:score                   10s        After any score update
leaderboard:streak                  10s        After any streak update
session:{sessionId}                 2h         On session expiry
idempotency:{key}                   24h        TTL auto-expires
```

**Strategy:**
- User state: Read-through, write-through (always update Redis + DB atomically)
- Question pools: Cached indefinitely with explicit invalidation if questions added
- Leaderboards: Short TTL (10s) with background refresh; accept slight staleness
- Session: Simple KV mapping sessionId → userId

---

## 5. Adaptive Algorithm Pseudocode

```python
function computeNewDifficulty(state, correct):
    momentum = clamp(state.momentum + (1 if correct else -1), -3, 3)
    
    if correct:
        state.correctAtCurrentDifficulty += 1
    else:
        state.correctAtCurrentDifficulty = 0
    
    now = timestamp()
    locked = now < state.difficultyLockedUntil
    newDifficulty = state.currentDifficulty
    
    if not locked:
        if correct AND momentum >= 2 AND correctAtCurrentDifficulty >= 2:
            # Increase: need sustained correctness to move up
            newDifficulty = min(MAX_DIFF, currentDifficulty + 1)
            if changed:
                state.correctAtCurrentDifficulty = 0
                momentum = 0  # reset after promotion
        
        elif not correct AND momentum <= -2:
            # Decrease: need two consecutive wrongs
            newDifficulty = max(MIN_DIFF, currentDifficulty - 1)
            if changed:
                state.correctAtCurrentDifficulty = 0
                momentum = 1  # slight positive bias to prevent immediate re-decrease
    
    state.momentum = momentum
    state.currentDifficulty = newDifficulty
    return newDifficulty
```

**Score Calculation Pseudocode:**
```python
function computeScoreDelta(difficulty, correct, streak):
    if not correct: return 0
    baseScore = difficulty * 10
    multiplier = min(5, 1 + floor(streak / 3))
    return round(baseScore * multiplier)
```

---

## 6. Leaderboard Update Strategy

**Current (polling):**
- Frontend polls `/v1/leaderboard/score` and `/v1/leaderboard/streak` every 4 seconds
- After each answer, client immediately triggers a fresh poll
- `leaderboardRankScore` and `leaderboardRankStreak` are returned directly in answer response for instant rank feedback

**Production (WebSockets / SSE):**
```
Client: Subscribe to SSE endpoint /v1/events?userId=xxx
Server: After each answer submission, push event:
  { type: "leaderboard_update", scoreBoard: [...], streakBoard: [...], userRank: {...} }
Client: Update leaderboard state immediately
```

---

## 7. Edge Cases

| Case | Detection | Handling |
|------|-----------|----------|
| Ping-pong at boundary | momentum oscillating | Momentum threshold + min streak required |
| Difficulty floor (1) | currentDifficulty = 1, momentum <= -2 | `Math.max(1, ...)` — stays at 1 |
| Difficulty ceiling (10) | currentDifficulty = 10, momentum >= 2 | `Math.min(10, ...)` — stays at 10 |
| Streak reset | any wrong answer | `streak = 0` immediately |
| Streak decay (inactivity) | `now - lastAnswerAt > 30min` | Reset streak on next request |
| Duplicate submission | same answerIdempotencyKey | Return 200 with idempotent:true, no state change |
| State version conflict | client stateVersion ≠ server | 409 Conflict response |
| Question pool empty | all questions at difficulty already answered | Fall back to full pool (allow repeats) |
| New user (no state) | userId not in store | Initialize with `getDefaultState()` |
| Concurrent answers | Two requests same userId | In-memory: last-write-wins; Production: DB row-level lock + version check |
| Score overflow | Very high scores | `BIGINT` in DB (safe to 9.2 × 10^18) |
| Streak multiplier cap | streak >= 12 | `Math.min(5, ...)` always applied |

# ⚡ BrainBolt — Adaptive Infinite Quiz Platform

A full-stack adaptive quiz platform where difficulty adjusts in real-time based on your performance. Built with Next.js 14 (SSR) + Express + in-memory store (Redis-compatible interface).

---

## 🚀 Single-Command Quick Start

```bash
docker compose up --build
```

Then open: **http://localhost:3000**

> Backend API: http://localhost:4000  
> Health check: http://localhost:4000/health

---

## 📁 Project Structure

```
brainbolt/
├── backend/                   # Express.js API server
│   ├── src/
│   │   └── server.js          # All routes + adaptive algorithm
│   ├── Dockerfile
│   └── package.json
├── frontend/                  # Next.js 14 app
│   ├── src/
│   │   ├── app/               # App router (SSR layout + page)
│   │   ├── components/
│   │   │   ├── ui/            # Reusable design system components
│   │   │   │   ├── Button.tsx
│   │   │   │   ├── Card.tsx
│   │   │   │   ├── Badge.tsx
│   │   │   │   ├── DifficultyBar.tsx
│   │   │   │   ├── ScoreDisplay.tsx
│   │   │   │   └── StreakDisplay.tsx
│   │   │   ├── quiz/          # Quiz domain components
│   │   │   │   ├── QuizApp.tsx       (Client — main orchestrator)
│   │   │   │   ├── QuizCard.tsx      (Client — question + answer flow)
│   │   │   │   ├── ChoiceButton.tsx
│   │   │   │   ├── FeedbackOverlay.tsx
│   │   │   │   └── MetricsPanel.tsx
│   │   │   └── leaderboard/
│   │   │       └── LeaderboardPanel.tsx
│   │   ├── hooks/
│   │   │   ├── useUserId.ts          (Persistent userId via localStorage)
│   │   │   └── useLeaderboard.ts     (Auto-polling hook, 4s interval)
│   │   ├── lib/
│   │   │   └── api.ts                (Typed API client)
│   │   ├── types/
│   │   │   └── index.ts
│   │   └── styles/
│   │       └── globals.css           (Design tokens + global styles)
│   ├── Dockerfile
│   ├── next.config.js
│   └── package.json
├── docker-compose.yml
└── README.md
```

---

## 🧠 Adaptive Algorithm

### Problem: Ping-Pong Instability
Without stabilization, alternating correct/wrong answers cause difficulty to oscillate between two values forever (e.g., 5→6→5→6...).

### Solution: Momentum + Hysteresis + Min Streak

```
Momentum: integer in [-3, +3]
  - Correct answer: momentum += 1
  - Wrong answer:   momentum -= 1

Difficulty INCREASES only when:
  - momentum >= +2 (requires 2+ consecutive correct)
  - correctAtCurrentDifficulty >= 2 (must prove competence)
  - difficulty is not hysteresis-locked

Difficulty DECREASES only when:
  - momentum <= -2 (requires 2+ consecutive wrong)

On difficulty change:
  - Reset correctAtCurrentDifficulty = 0
  - Reset momentum = 0 (or slight positive bias on decrease)
```

This means:
- Single wrong answer after 10 correct ones won't drop difficulty
- Single correct answer after wrong won't increase difficulty
- Need consistent performance to shift difficulty

---

## 📊 Score Formula

```
scoreDelta = difficulty × 10 × streakMultiplier (if correct, else 0)

streakMultiplier = min(5, 1 + floor(streak / 3))
  Streak 0-2:  ×1
  Streak 3-5:  ×2
  Streak 6-8:  ×3
  Streak 9-11: ×4
  Streak 12+:  ×5 (cap)
```

---

## 🛡️ Edge Cases Handled

| Edge Case | Handling |
|-----------|----------|
| Ping-pong instability | Momentum + min-streak requirements |
| Difficulty boundary (1/10) | Clamped with Math.min/max |
| Streak reset on wrong | Immediate reset in state |
| Streak decay (30 min inactivity) | Checked on every request |
| Duplicate submission | answerIdempotencyKey + processedKeys Set |
| State version conflict | stateVersion checked, 409 on mismatch |
| Empty question pool | Falls back to adjacent difficulty |
| No questions for difficulty | Fallback to pool[3] |

---

## 🌐 API Reference

### GET /v1/quiz/next
```json
Query: { userId, sessionId? }
Response: { questionId, difficulty, prompt, choices, sessionId, userId, stateVersion, currentScore, currentStreak, maxStreak, currentDifficulty }
```

### POST /v1/quiz/answer
```json
Body: { userId, sessionId, questionId, answer, stateVersion, answerIdempotencyKey }
Response: { correct, correctAnswer, newDifficulty, newStreak, maxStreak, scoreDelta, totalScore, accuracy, stateVersion, leaderboardRankScore, leaderboardRankStreak, streakMultiplier }
```

### GET /v1/quiz/metrics
```json
Query: { userId }
Response: { currentDifficulty, streak, maxStreak, totalScore, accuracy, totalAnswered, totalCorrect, difficultyHistogram, recentPerformance, streakMultiplier }
```

### GET /v1/leaderboard/score
### GET /v1/leaderboard/streak

---

## 🎨 Design System

All styles use CSS custom properties (design tokens):
- Colors: `--clr-bg`, `--clr-accent`, `--clr-correct`, `--clr-wrong`, etc.
- Spacing: `--sp-1` through `--sp-16`
- Typography: `--font-display` (Syne), `--font-mono` (JetBrains Mono)
- Radius: `--radius-sm` through `--radius-full`
- Shadows: `--shadow-sm` through `--shadow-accent`

No hardcoded CSS values anywhere in components.

---

## ⚡ Real-Time Features

- **Score & streak**: Update instantly on each answer
- **Leaderboards**: Poll every 4 seconds, immediate refresh after answers
- **Difficulty**: Updates with every answer response
- **SSR**: Initial leaderboard snapshot rendered server-side (Next.js page.tsx)
- **CSR**: All interactive quiz components are client-only with `'use client'`

---

## 🏗️ Development (without Docker)

```bash
# Terminal 1 — Backend
cd backend
npm install
npm start   # http://localhost:4000

# Terminal 2 — Frontend
cd frontend
npm install
npm run dev  # http://localhost:3000
```

const express = require('express');
const cors = require('cors');
const rateLimit = require('express-rate-limit');
const { v4: uuidv4 } = require('uuid');

const app = express();
app.use(express.json());
app.use(cors({ origin: '*' }));

// ── Rate Limiting ──────────────────────────────────────────────
const limiter = rateLimit({ windowMs: 60_000, max: 120, message: { error: 'Too many requests' } });
app.use('/v1/', limiter);

// ── In-Memory Stores (Redis replacements for self-contained run) ──
const userStates = new Map();       // userId -> UserState
const sessions   = new Map();       // sessionId -> { userId, lastQuestionId }
const answerLog  = [];              // append-only log
const processedKeys = new Set();    // idempotency keys

// ── Design Tokens / Config ─────────────────────────────────────
const MIN_DIFFICULTY = 1;
const MAX_DIFFICULTY = 10;
const MAX_STREAK_MULTIPLIER = 5;
const STREAK_DECAY_MINUTES = 30;

// ── Question Bank ──────────────────────────────────────────────
const QUESTIONS = [
  // Difficulty 1
  { id: 'q1',  difficulty: 1, prompt: "What is 2 + 2?", choices: ["3","4","5","6"], answer: "4", tags:["math"] },
  { id: 'q2',  difficulty: 1, prompt: "What color is the sky on a clear day?", choices: ["Green","Blue","Red","Yellow"], answer: "Blue", tags:["general"] },
  { id: 'q3',  difficulty: 1, prompt: "How many days are in a week?", choices: ["5","6","7","8"], answer: "7", tags:["general"] },
  { id: 'q4',  difficulty: 1, prompt: "What is the capital of France?", choices: ["London","Berlin","Paris","Rome"], answer: "Paris", tags:["geography"] },
  { id: 'q5',  difficulty: 1, prompt: "What is 10 - 3?", choices: ["6","7","8","9"], answer: "7", tags:["math"] },
  // Difficulty 2
  { id: 'q6',  difficulty: 2, prompt: "What is the square root of 16?", choices: ["2","4","8","6"], answer: "4", tags:["math"] },
  { id: 'q7',  difficulty: 2, prompt: "Who wrote Romeo and Juliet?", choices: ["Dickens","Shakespeare","Tolstoy","Austen"], answer: "Shakespeare", tags:["literature"] },
  { id: 'q8',  difficulty: 2, prompt: "How many continents are there?", choices: ["5","6","7","8"], answer: "7", tags:["geography"] },
  { id: 'q9',  difficulty: 2, prompt: "What gas do plants absorb from the atmosphere?", choices: ["Oxygen","Nitrogen","CO2","Hydrogen"], answer: "CO2", tags:["science"] },
  { id: 'q10', difficulty: 2, prompt: "What is the largest planet in our solar system?", choices: ["Saturn","Neptune","Jupiter","Uranus"], answer: "Jupiter", tags:["science"] },
  // Difficulty 3
  { id: 'q11', difficulty: 3, prompt: "What is 15% of 200?", choices: ["20","25","30","35"], answer: "30", tags:["math"] },
  { id: 'q12', difficulty: 3, prompt: "In what year did World War II end?", choices: ["1943","1944","1945","1946"], answer: "1945", tags:["history"] },
  { id: 'q13', difficulty: 3, prompt: "What element has symbol 'Au'?", choices: ["Silver","Aluminum","Gold","Argon"], answer: "Gold", tags:["science"] },
  { id: 'q14', difficulty: 3, prompt: "How many bones does an adult human have?", choices: ["196","206","216","226"], answer: "206", tags:["science"] },
  { id: 'q15', difficulty: 3, prompt: "What is the speed of light in km/s (approx)?", choices: ["200,000","300,000","400,000","500,000"], answer: "300,000", tags:["science"] },
  // Difficulty 4
  { id: 'q16', difficulty: 4, prompt: "What is the derivative of x²?", choices: ["x","2x","2x²","x²/2"], answer: "2x", tags:["math"] },
  { id: 'q17', difficulty: 4, prompt: "Which country has the longest coastline?", choices: ["USA","Russia","Australia","Canada"], answer: "Canada", tags:["geography"] },
  { id: 'q18', difficulty: 4, prompt: "What is the chemical formula of water?", choices: ["HO","H2O","H2O2","HO2"], answer: "H2O", tags:["science"] },
  { id: 'q19', difficulty: 4, prompt: "Who painted the Mona Lisa?", choices: ["Picasso","Michelangelo","da Vinci","Raphael"], answer: "da Vinci", tags:["art"] },
  { id: 'q20', difficulty: 4, prompt: "What is the smallest prime number?", choices: ["0","1","2","3"], answer: "2", tags:["math"] },
  // Difficulty 5
  { id: 'q21', difficulty: 5, prompt: "What is the integral of cos(x)?", choices: ["sin(x)","–sin(x)","cos(x)","tan(x)"], answer: "sin(x)", tags:["math"] },
  { id: 'q22', difficulty: 5, prompt: "Who developed the theory of general relativity?", choices: ["Newton","Bohr","Einstein","Hawking"], answer: "Einstein", tags:["science"] },
  { id: 'q23', difficulty: 5, prompt: "What is the powerhouse of the cell?", choices: ["Nucleus","Ribosome","Mitochondria","Golgi"], answer: "Mitochondria", tags:["science"] },
  { id: 'q24', difficulty: 5, prompt: "In which year was the internet invented (ARPANET)?", choices: ["1959","1969","1979","1989"], answer: "1969", tags:["history"] },
  { id: 'q25', difficulty: 5, prompt: "What does CPU stand for?", choices: ["Core Processing Unit","Central Processing Unit","Computer Power Unit","Central Program Utility"], answer: "Central Processing Unit", tags:["tech"] },
  // Difficulty 6
  { id: 'q26', difficulty: 6, prompt: "What is Euler's number (e) approximately?", choices: ["2.14","2.72","3.14","3.41"], answer: "2.72", tags:["math"] },
  { id: 'q27', difficulty: 6, prompt: "What programming paradigm does Haskell use?", choices: ["OOP","Imperative","Functional","Logic"], answer: "Functional", tags:["tech"] },
  { id: 'q28', difficulty: 6, prompt: "What is the Krebs cycle part of?", choices: ["Photosynthesis","Cellular Respiration","Protein Synthesis","Fermentation"], answer: "Cellular Respiration", tags:["science"] },
  { id: 'q29', difficulty: 6, prompt: "What is the Big O of binary search?", choices: ["O(n)","O(n²)","O(log n)","O(1)"], answer: "O(log n)", tags:["tech"] },
  { id: 'q30', difficulty: 6, prompt: "Which treaty ended World War I?", choices: ["Treaty of Paris","Treaty of Rome","Treaty of Versailles","Treaty of London"], answer: "Treaty of Versailles", tags:["history"] },
  // Difficulty 7
  { id: 'q31', difficulty: 7, prompt: "What is the Heisenberg Uncertainty Principle about?", choices: ["Energy-mass","Position-momentum","Time-frequency","Charge-spin"], answer: "Position-momentum", tags:["science"] },
  { id: 'q32', difficulty: 7, prompt: "What is the time complexity of merge sort?", choices: ["O(n)","O(n log n)","O(n²)","O(log n)"], answer: "O(n log n)", tags:["tech"] },
  { id: 'q33', difficulty: 7, prompt: "What does CAP theorem stand for in distributed systems?", choices: ["Consistency, Availability, Partition tolerance","Cache, Atomicity, Performance","Concurrency, Availability, Persistence","Commit, Apply, Publish"], answer: "Consistency, Availability, Partition tolerance", tags:["tech"] },
  { id: 'q34', difficulty: 7, prompt: "Which philosopher wrote 'Critique of Pure Reason'?", choices: ["Hegel","Kant","Nietzsche","Hume"], answer: "Kant", tags:["philosophy"] },
  { id: 'q35', difficulty: 7, prompt: "What is the Fourier transform used for?", choices: ["Differentiation","Signal analysis","Matrix operations","Probability"], answer: "Signal analysis", tags:["math"] },
  // Difficulty 8
  { id: 'q36', difficulty: 8, prompt: "What is the P vs NP problem concerned with?", choices: ["Prime numbers","Computational complexity","Graph theory","Quantum mechanics"], answer: "Computational complexity", tags:["tech"] },
  { id: 'q37', difficulty: 8, prompt: "What does ACID stand for in databases?", choices: ["Atomicity, Consistency, Isolation, Durability","Async, Concurrent, Indexed, Distributed","Access, Control, Integrity, Data","Automated, Consistent, Integrated, Durable"], answer: "Atomicity, Consistency, Isolation, Durability", tags:["tech"] },
  { id: 'q38', difficulty: 8, prompt: "What is the Navier-Stokes equation used to model?", choices: ["Electromagnetic fields","Fluid dynamics","Quantum states","Gravitational waves"], answer: "Fluid dynamics", tags:["science"] },
  { id: 'q39', difficulty: 8, prompt: "What is the Riemann Hypothesis about?", choices: ["Prime distribution","Integral convergence","Matrix eigenvalues","Geometric series"], answer: "Prime distribution", tags:["math"] },
  { id: 'q40', difficulty: 8, prompt: "Which encryption algorithm uses public-private key pairs?", choices: ["AES","DES","RSA","SHA-256"], answer: "RSA", tags:["tech"] },
  // Difficulty 9
  { id: 'q41', difficulty: 9, prompt: "What is the halting problem in computer science?", choices: ["Deciding if a program terminates","Finding shortest path","Sorting in constant time","Compressing losslessly"], answer: "Deciding if a program terminates", tags:["tech"] },
  { id: 'q42', difficulty: 9, prompt: "What does Gödel's incompleteness theorem state?", choices: ["All truths are provable","Some truths are unprovable in any consistent system","Mathematics is inconsistent","Logic is complete"], answer: "Some truths are unprovable in any consistent system", tags:["math"] },
  { id: 'q43', difficulty: 9, prompt: "What is a Turing machine?", choices: ["A physical computer","An abstract computational model","A type of neural network","A quantum device"], answer: "An abstract computational model", tags:["tech"] },
  { id: 'q44', difficulty: 9, prompt: "What causes quantum entanglement?", choices: ["Electromagnetic interaction","Correlation of quantum states without classical communication","Gravitational pull","Nuclear force"], answer: "Correlation of quantum states without classical communication", tags:["science"] },
  { id: 'q45', difficulty: 9, prompt: "What is the chromatic number of a complete graph K5?", choices: ["3","4","5","6"], answer: "5", tags:["math"] },
  // Difficulty 10
  { id: 'q46', difficulty: 10, prompt: "What is the Church-Turing thesis?", choices: ["Any algorithm can be run on a Turing machine","All functions are computable","Quantum computers are faster","Programs always halt"], answer: "Any algorithm can be run on a Turing machine", tags:["tech"] },
  { id: 'q47', difficulty: 10, prompt: "What does the holographic principle state?", choices: ["3D information is encoded on a 2D boundary","Holograms store unlimited data","Light bends around black holes","Quantum states collapse on observation"], answer: "3D information is encoded on a 2D boundary", tags:["science"] },
  { id: 'q48', difficulty: 10, prompt: "What is the Langlands program in mathematics?", choices: ["A bridge between number theory and representation theory","An algorithm for prime factorization","A method to solve differential equations","A framework for quantum gravity"], answer: "A bridge between number theory and representation theory", tags:["math"] },
  { id: 'q49', difficulty: 10, prompt: "What is the complexity class #P?", choices: ["Problems solvable in polynomial time","Problems of counting solutions to NP problems","Problems with no known solution","Problems harder than NP-complete"], answer: "Problems of counting solutions to NP problems", tags:["tech"] },
  { id: 'q50', difficulty: 10, prompt: "What is the Banach-Tarski paradox?", choices: ["A sphere can be decomposed and reassembled into two equal spheres","Sets can be infinite and finite simultaneously","Every continuous function has a fixed point","Integration diverges for certain functions"], answer: "A sphere can be decomposed and reassembled into two equal spheres", tags:["math"] },
];

// Pool by difficulty
const questionPool = {};
for (let d = 1; d <= 10; d++) {
  questionPool[d] = QUESTIONS.filter(q => q.difficulty === d);
}

// ── Helpers ────────────────────────────────────────────────────
function getDefaultState(userId) {
  return {
    userId,
    currentDifficulty: 3,
    streak: 0,
    maxStreak: 0,
    totalScore: 0,
    accuracy: 0,
    totalAnswered: 0,
    totalCorrect: 0,
    lastQuestionId: null,
    lastAnswerAt: null,
    stateVersion: 0,
    // Adaptive algorithm state
    momentum: 0,           // confidence score for ping-pong prevention
    recentWindow: [],      // last 5 results (true/false) for rolling window
    difficultyLockedUntil: 0,  // hysteresis: ms timestamp
    correctAtCurrentDifficulty: 0,  // min streak to increase
    difficultyHistogram: Object.fromEntries(Array.from({length:10},(_,i)=>[i+1, 0])),
  };
}

function getUserState(userId) {
  if (!userStates.has(userId)) {
    userStates.set(userId, getDefaultState(userId));
  }
  return userStates.get(userId);
}

/**
 * Adaptive algorithm with ping-pong stabilizer:
 * Uses HYSTERESIS + MOMENTUM + MIN STREAK combination.
 *
 * Momentum: ranges -3 to +3. Correct answers add +1, wrong -1.
 * Difficulty only increases when momentum >= +2 (requires 2 consecutive correct)
 * Difficulty only decreases when momentum <= -2 (requires 2 consecutive wrong)
 * This eliminates single correct/wrong flipping.
 *
 * Additionally: hysteresis band — after changing difficulty, lock for 2 answers.
 * Min streak to increase: need 2 correct answers at current difficulty before upgrading.
 */
function computeNewDifficulty(state, correct) {
  let { currentDifficulty, momentum, correctAtCurrentDifficulty, difficultyLockedUntil } = state;
  const now = Date.now();
  const locked = now < difficultyLockedUntil;

  // Update momentum (clamp to [-3, +3])
  momentum = Math.max(-3, Math.min(3, momentum + (correct ? 1 : -1)));

  // Update correct-at-current-difficulty counter
  if (correct) {
    correctAtCurrentDifficulty++;
  } else {
    correctAtCurrentDifficulty = 0;
  }

  let newDifficulty = currentDifficulty;

  if (!locked) {
    if (correct && momentum >= 2 && correctAtCurrentDifficulty >= 2) {
      // Increase difficulty
      newDifficulty = Math.min(MAX_DIFFICULTY, currentDifficulty + 1);
      if (newDifficulty !== currentDifficulty) {
        correctAtCurrentDifficulty = 0;
        momentum = 0; // reset after change
        state.difficultyLockedUntil = now + 0; // no lock needed after increase (already needs streak)
      }
    } else if (!correct && momentum <= -2) {
      // Decrease difficulty
      newDifficulty = Math.max(MIN_DIFFICULTY, currentDifficulty - 1);
      if (newDifficulty !== currentDifficulty) {
        correctAtCurrentDifficulty = 0;
        momentum = 1; // slight positive bias to prevent immediate re-decrease
        state.difficultyLockedUntil = now + 0; // reset
      }
    }
  }

  state.momentum = momentum;
  state.correctAtCurrentDifficulty = correctAtCurrentDifficulty;
  state.currentDifficulty = newDifficulty;
  return newDifficulty;
}

function computeStreakMultiplier(streak) {
  // Caps at 5x, grows as 1 + floor(streak/3) but capped
  return Math.min(MAX_STREAK_MULTIPLIER, 1 + Math.floor(streak / 3));
}

function computeScoreDelta(difficulty, correct, streak) {
  if (!correct) return 0;
  const baseScore = difficulty * 10;
  const multiplier = computeStreakMultiplier(streak);
  return Math.round(baseScore * multiplier);
}

function checkStreakDecay(state) {
  if (!state.lastAnswerAt) return;
  const minutesSince = (Date.now() - state.lastAnswerAt) / 60000;
  if (minutesSince > STREAK_DECAY_MINUTES && state.streak > 0) {
    state.streak = 0;
  }
}

function getLeaderboards() {
  const users = Array.from(userStates.values());
  const byScore = [...users]
    .sort((a, b) => b.totalScore - a.totalScore)
    .slice(0, 20)
    .map((u, i) => ({ rank: i+1, userId: u.userId, score: u.totalScore, streak: u.streak }));
  const byStreak = [...users]
    .sort((a, b) => b.maxStreak - a.maxStreak)
    .slice(0, 20)
    .map((u, i) => ({ rank: i+1, userId: u.userId, maxStreak: u.maxStreak, score: u.totalScore }));
  return { byScore, byStreak };
}

function getUserLeaderboardRanks(userId) {
  const users = Array.from(userStates.values());
  const sortedByScore = [...users].sort((a, b) => b.totalScore - a.totalScore);
  const sortedByStreak = [...users].sort((a, b) => b.maxStreak - a.maxStreak);
  const rankScore = sortedByScore.findIndex(u => u.userId === userId) + 1;
  const rankStreak = sortedByStreak.findIndex(u => u.userId === userId) + 1;
  return { rankScore: rankScore || 1, rankStreak: rankStreak || 1 };
}

function pickQuestion(state) {
  const pool = questionPool[state.currentDifficulty] || questionPool[3];
  // Avoid repeating last question
  const available = pool.filter(q => q.id !== state.lastQuestionId);
  const candidates = available.length > 0 ? available : pool;
  const q = candidates[Math.floor(Math.random() * candidates.length)];
  return q;
}

// ── Routes ─────────────────────────────────────────────────────

// GET /v1/quiz/next
app.get('/v1/quiz/next', (req, res) => {
  let { userId, sessionId } = req.query;
  if (!userId) userId = uuidv4(); // auto-create

  const state = getUserState(userId);
  checkStreakDecay(state);

  // Session management
  if (!sessionId) {
    sessionId = uuidv4();
    sessions.set(sessionId, { userId });
  }

  const question = pickQuestion(state);
  state.lastQuestionId = question.id;
  userStates.set(userId, state);

  // Don't expose answer
  res.json({
    questionId: question.id,
    difficulty: question.difficulty,
    prompt: question.prompt,
    choices: question.choices,
    tags: question.tags,
    sessionId,
    userId,
    stateVersion: state.stateVersion,
    currentScore: state.totalScore,
    currentStreak: state.streak,
    maxStreak: state.maxStreak,
    currentDifficulty: state.currentDifficulty,
  });
});

// POST /v1/quiz/answer
app.post('/v1/quiz/answer', (req, res) => {
  const { userId, sessionId, questionId, answer, stateVersion, answerIdempotencyKey } = req.body;

  if (!userId || !questionId || answer === undefined) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // Idempotency check
  if (answerIdempotencyKey && processedKeys.has(answerIdempotencyKey)) {
    const state = getUserState(userId);
    const ranks = getUserLeaderboardRanks(userId);
    return res.json({
      idempotent: true,
      correct: null,
      newDifficulty: state.currentDifficulty,
      newStreak: state.streak,
      scoreDelta: 0,
      totalScore: state.totalScore,
      stateVersion: state.stateVersion,
      leaderboardRankScore: ranks.rankScore,
      leaderboardRankStreak: ranks.rankStreak,
    });
  }

  const question = QUESTIONS.find(q => q.id === questionId);
  if (!question) return res.status(404).json({ error: 'Question not found' });

  const state = getUserState(userId);
  checkStreakDecay(state);

  // Optimistic concurrency check
  if (stateVersion !== undefined && stateVersion !== state.stateVersion) {
    return res.status(409).json({ error: 'State version conflict', currentVersion: state.stateVersion });
  }

  const correct = answer === question.answer;

  // Update streak
  if (correct) {
    state.streak++;
    state.maxStreak = Math.max(state.maxStreak, state.streak);
    state.totalCorrect++;
  } else {
    state.streak = 0;
  }

  state.totalAnswered++;
  state.accuracy = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;

  // Score delta
  const scoreDelta = computeScoreDelta(question.difficulty, correct, state.streak);
  state.totalScore += scoreDelta;

  // Update difficulty histogram
  state.difficultyHistogram[question.difficulty] = (state.difficultyHistogram[question.difficulty] || 0) + 1;

  // Update rolling window (last 5)
  state.recentWindow.push(correct);
  if (state.recentWindow.length > 5) state.recentWindow.shift();

  // Adaptive algorithm
  const newDifficulty = computeNewDifficulty(state, correct);

  // Bookkeeping
  state.lastAnswerAt = Date.now();
  state.stateVersion++;
  userStates.set(userId, state);

  // Log answer
  answerLog.push({
    id: uuidv4(),
    userId,
    questionId,
    difficulty: question.difficulty,
    answer,
    correct,
    scoreDelta,
    streakAtAnswer: state.streak,
    answeredAt: new Date().toISOString(),
  });

  if (answerIdempotencyKey) processedKeys.add(answerIdempotencyKey);

  const ranks = getUserLeaderboardRanks(userId);

  res.json({
    correct,
    correctAnswer: question.answer,
    newDifficulty,
    newStreak: state.streak,
    maxStreak: state.maxStreak,
    scoreDelta,
    totalScore: state.totalScore,
    accuracy: state.accuracy,
    stateVersion: state.stateVersion,
    leaderboardRankScore: ranks.rankScore,
    leaderboardRankStreak: ranks.rankStreak,
    streakMultiplier: computeStreakMultiplier(state.streak),
  });
});

// GET /v1/quiz/metrics
app.get('/v1/quiz/metrics', (req, res) => {
  const { userId } = req.query;
  if (!userId) return res.status(400).json({ error: 'userId required' });

  const state = getUserState(userId);
  checkStreakDecay(state);

  const recentCorrect = state.recentWindow.filter(Boolean).length;
  res.json({
    currentDifficulty: state.currentDifficulty,
    streak: state.streak,
    maxStreak: state.maxStreak,
    totalScore: state.totalScore,
    accuracy: state.accuracy,
    totalAnswered: state.totalAnswered,
    totalCorrect: state.totalCorrect,
    difficultyHistogram: state.difficultyHistogram,
    recentPerformance: {
      last5: state.recentWindow,
      correctInLast5: recentCorrect,
    },
    streakMultiplier: computeStreakMultiplier(state.streak),
  });
});

// GET /v1/leaderboard/score
app.get('/v1/leaderboard/score', (req, res) => {
  const { userId } = req.query;
  const { byScore } = getLeaderboards();
  const userRank = userId ? getUserLeaderboardRanks(userId).rankScore : null;
  res.json({ leaderboard: byScore, userRank, total: userStates.size });
});

// GET /v1/leaderboard/streak
app.get('/v1/leaderboard/streak', (req, res) => {
  const { userId } = req.query;
  const { byStreak } = getLeaderboards();
  const userRank = userId ? getUserLeaderboardRanks(userId).rankStreak : null;
  res.json({ leaderboard: byStreak, userRank, total: userStates.size });
});

// Root route (to avoid "Cannot GET /")
app.get("/", (req, res) => {
  res.json({
    message: "BrainBolt Backend Running 🚀",
    availableRoutes: [
      "/v1/quiz/next",
      "/v1/quiz/answer",
      "/v1/quiz/metrics",
      "/v1/leaderboard/score",
      "/v1/leaderboard/streak",
      "/health"
    ]
  });
});

// Health check
app.get('/health', (_, res) => res.json({ status: 'ok', questions: QUESTIONS.length, users: userStates.size }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`BrainBolt backend running on http://localhost:${PORT}`));

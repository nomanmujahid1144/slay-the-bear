// src/types/education/education.types.ts
// Matches the responses of /api/education/* (wrapped in ApiResponse<T>)

export type LessonStatus = 'complete' | 'in_progress' | 'locked';
export type LessonLanguage = 'en' | 'es';

// ── Levels / Modules / Lessons ────────────────────────────

// GET /api/education/levels
export interface EducationLevel {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    order: number;
    xpRequired: number;
    isActive: boolean;
    isUnlocked: boolean;
    isCurrent: boolean;
}

// GET /api/education/levels/:slug/modules
export interface EducationModule {
    id: string;
    slug: string;
    title: string;
    description: string | null;
    order: number;
    xpReward: number;
    estimatedMinutes: number;
    isCompleted: boolean;
    completionPercent: number;
    totalLessons: number;
    completedLessons: number;
}

// GET /api/education/modules/:slug/lessons
export interface EducationLessonSummary {
    id: string;
    slug: string;
    title: string;
    order: number;
    xpReward: number;
    estimatedMinutes: number;
    isCompleted: boolean;
    isUnlocked: boolean;
    status: LessonStatus;
}

// GET /api/education/lessons/:slug?language=en|es
export interface EducationLesson {
    id: string;
    slug: string;
    title: string;
    content: string;
    order: number;
    xpReward: number;
    estimatedMinutes: number;
    isCompleted: boolean;
    language: LessonLanguage;
}

// POST /api/education/lessons/:slug/complete
// When the lesson was already completed the server only returns
// { message, xpAwarded: 0, alreadyCompleted: true }
export interface CompleteLessonResponse {
    message: string;
    xpAwarded: number;
    alreadyCompleted: boolean;
    newStreak?: number;
    newBadges?: string[];
    nextLesson?: { slug: string; title: string } | null;
}

// ── Quizzes ───────────────────────────────────────────────

export interface QuizOption {
    label: string;
    value: string;
}

export interface QuizQuestion {
    id: string;
    question: string;
    options: QuizOption[];
}

// GET /api/education/modules/:slug/quiz  and  /levels/:slug/quiz
// correctAnswer is stripped by the server
export interface Quiz {
    id: string;
    title: string;
    questionCount: number;
    passThreshold: number;
    xpReward: number;
    questions: QuizQuestion[];
}

export interface QuizAnswer {
    questionId: string;
    selectedAnswer: string;
}

// POST /api/education/modules/:slug/quiz/submit  and  /levels/:slug/quiz/submit
export interface SubmitQuizRequest {
    answers: QuizAnswer[];
}

export interface GradedAnswer {
    questionId: string;
    selectedAnswer: string;
    correctAnswer: string;
    isCorrect: boolean;
}

export interface QuizResult {
    score: number;
    correctCount: number;
    totalCount: number;
    passed: boolean;
    passThreshold: number;
    xpAwarded: number;
    gradedAnswers: GradedAnswer[];
    message: string;
}

// Level quiz result — same as QuizResult plus the unlock info
export interface LevelQuizResult extends QuizResult {
    nextLevelUnlocked: boolean;
    nextLevelSlug: string | null;
}

// ── Progress / Leaderboard / Badges / Daily challenge ─────

export interface EarnedBadge {
    slug: string;
    name: string;
    description: string;
    earnedAt: string;
}

// GET /api/education/progress
export interface EducationProgress {
    totalXp: number;
    currentLevelSlug: string;
    streak: number;
    lastActiveDate: string | null;
    completedLessonsCount: number;
    completedModulesCount: number;
    unlockedLevels: string[];
    continueLearning: ContinueLearning | null;
    badges: EarnedBadge[];
}

// Where the user should continue — decided by the server (same for web and mobile)
export interface ContinueLearning {
    mode: 'resume' | 'review';
    levelSlug: string;
    levelTitle: string;
    module: {
        slug: string;
        title: string;
        description: string | null;
        xpReward: number;
        estimatedMinutes: number;
        totalLessons: number;
        completedLessons: number;
    };
    nextLessonSlug: string;
    nextLessonTitle: string;
    nextLessonNumber: number;
}

export interface LeaderboardEntry {
    rank: number;
    userId: string;
    firstName: string;
    lastName: string;
    picture: string | null;
    totalXp: number;
    currentLevelSlug: string;
    isCurrentUser: boolean;
}

// GET /api/education/leaderboard?limit=10
export interface Leaderboard {
    leaderboard: LeaderboardEntry[];
    userRank: number | null;
}

// GET /api/education/badges
export interface EducationBadge {
    slug: string;
    name: string;
    description: string;
    isEarned: boolean;
    earnedAt: string | null;
}

// GET /api/education/daily-challenge
// xpReward is what the card shows: the next attempt's XP, or the XP earned once passed
export interface DailyChallenge {
    id: string;
    userId: string;
    challengeDate: string;
    title: string;
    description: string;
    xpReward: number;
    completed: boolean;
    completedAt: string | null;
    createdAt: string;
    updatedAt: string;
    maxAttempts: number;
    attemptsUsed: number;
    attemptsRemaining: number;
    nextAttemptXp: number;
    xpEarned: number;
    hasInProgressAttempt: boolean;
    questionCount: number;
    passThreshold: number;
}

// GET /api/education/daily-challenge/quiz
// Starts the next attempt, or resumes the unfinished one (same questions).
// correctAnswer is stripped by the server
export interface DailyChallengeAttempt {
    attemptId: string;
    attemptNumber: number;
    maxAttempts: number;
    xpIfPassed: number;
    passThreshold: number;
    levelSlug: string;
    title: string;
    description: string | null;
    totalQuestions: number;
    questions: QuizQuestion[];
}

// POST /api/education/daily-challenge/submit
export interface SubmitDailyChallengeRequest {
    attemptId: string;
    answers: QuizAnswer[];
}

// Graded answer with everything the results screen needs to review it
export interface DailyChallengeGradedAnswer {
    questionId: string;
    question: string;
    options: QuizOption[];
    selectedAnswer: string | null;
    correctAnswer: string;
    isCorrect: boolean;
    explanation: string;
}

export interface DailyChallengeResult {
    score: number;
    correctCount: number;
    totalCount: number;
    passed: boolean;
    passThreshold: number;
    xpAwarded: number;
    attemptNumber: number;
    attemptsUsed: number;
    attemptsRemaining: number;
    maxAttempts: number;
    nextAttemptXp: number;
    challengeCompleted: boolean;
    gradedAnswers: DailyChallengeGradedAnswer[];
    message: string;
}
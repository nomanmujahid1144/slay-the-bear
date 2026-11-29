// src/app/utils/quiz.ts

import type { Quiz, DailyChallengeAttempt } from '@/types/education';

// "Money Management Quiz" → "Money Management"
// "Beginner Level Final Quiz" → "Beginner"
export const shortQuizTitle = (title: string): string =>
    title.replace(/\s+(Level\s+Final\s+)?Quiz$/i, '').trim();

// Daily challenge attempt → the Quiz shape the quiz store and pages already use
// (quiz.id holds the attemptId, which the submit request needs)
export const dailyAttemptToQuiz = (attempt: DailyChallengeAttempt): Quiz => ({
    id: attempt.attemptId,
    title: attempt.title,
    questionCount: attempt.totalQuestions,
    passThreshold: attempt.passThreshold,
    xpReward: attempt.xpIfPassed,
    questions: attempt.questions,
});
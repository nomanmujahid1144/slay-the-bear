// src/app/utils/quiz.ts

// "Money Management Quiz" → "Money Management"
// "Beginner Level Final Quiz" → "Beginner"
export const shortQuizTitle = (title: string): string =>
    title.replace(/\s+(Level\s+Final\s+)?Quiz$/i, '').trim();
// src/stores/useQuizStore.ts
// Holds the quiz in progress while the user moves between the three quiz routes
// (start → question → result). In-memory only: a page refresh sends the user
// back to the quiz start page.

import { create } from 'zustand';
import { educationService } from '@/services/education.service';
import type { Quiz, QuizResult, LevelQuizResult } from '@/types/education';

export type QuizType = 'module' | 'level';

interface QuizState {
    slug: string | null;              // module slug or level slug
    type: QuizType | null;
    quiz: Quiz | null;
    currentIndex: number;
    answers: Record<string, string>;  // questionId → selected option label (e.g. 'B')
    result: QuizResult | LevelQuizResult | null;
    isSubmitting: boolean;

    startQuiz: (slug: string, type: QuizType, quiz: Quiz) => void;
    answerQuestion: (questionId: string, selectedAnswer: string) => void;
    nextQuestion: () => void;
    submitQuiz: () => Promise<void>;
    restartQuiz: () => void;
    resetQuiz: () => void;
}

const INITIAL_STATE = {
    slug: null,
    type: null,
    quiz: null,
    currentIndex: 0,
    answers: {} as Record<string, string>,
    result: null,
    isSubmitting: false,
};

export const useQuizStore = create<QuizState>((set, get) => ({
    ...INITIAL_STATE,

    startQuiz: (slug, type, quiz) =>
        set({ slug, type, quiz, currentIndex: 0, answers: {}, result: null, isSubmitting: false }),

    answerQuestion: (questionId, selectedAnswer) =>
        set((state) => ({ answers: { ...state.answers, [questionId]: selectedAnswer } })),

    nextQuestion: () =>
        set((state) => ({ currentIndex: state.currentIndex + 1 })),

    // Sends every answer in one request. Throws on failure (errorHandler already toasted).
    submitQuiz: async () => {
        const { slug, type, quiz, answers } = get();
        if (!slug || !type || !quiz) return;

        set({ isSubmitting: true });
        try {
            const payload = {
                answers: quiz.questions.map((q) => ({
                    questionId: q.id,
                    selectedAnswer: answers[q.id],
                })),
            };
            const { data } = type === 'level'
                ? await educationService.submitLevelQuiz(slug, payload)
                : await educationService.submitModuleQuiz(slug, payload);

            set({ result: data.data ?? null });
        } finally {
            set({ isSubmitting: false });
        }
    },

    // "Try Again" — same quiz, fresh answers
    restartQuiz: () =>
        set({ currentIndex: 0, answers: {}, result: null, isSubmitting: false }),

    resetQuiz: () => set({ ...INITIAL_STATE }),
}));
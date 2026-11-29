// src/services/education.service.ts

import axiosInstance from '@/utils/axiosInstance';
import { API_CONFIG } from '@/config/api.config';
import type { ApiResponse } from '@/types';
import type {
    EducationLevel,
    EducationModule,
    EducationLessonSummary,
    EducationLesson,
    LessonLanguage,
    CompleteLessonResponse,
    Quiz,
    SubmitQuizRequest,
    QuizResult,
    LevelQuizResult,
    EducationProgress,
    Leaderboard,
    EducationBadge,
    DailyChallenge,
    DailyChallengeAttempt,
    SubmitDailyChallengeRequest,
    DailyChallengeResult,
} from '@/types/education';

const { EDUCATION } = API_CONFIG.ENDPOINTS;

export const educationService = {

    // ── Levels / Modules / Lessons ────────────────────────────────────────────

    // GET /api/education/levels
    getLevels: () =>
        axiosInstance.get<ApiResponse<EducationLevel[]>>(
            EDUCATION.LEVELS
        ),

    // GET /api/education/levels/:slug/modules  (403 if the level is locked)
    getModules: (levelSlug: string) =>
        axiosInstance.get<ApiResponse<EducationModule[]>>(
            `${EDUCATION.LEVELS}/${levelSlug}/modules`
        ),

    // GET /api/education/modules/:slug/lessons
    getLessons: (moduleSlug: string) =>
        axiosInstance.get<ApiResponse<EducationLessonSummary[]>>(
            `${EDUCATION.MODULES}/${moduleSlug}/lessons`
        ),

    // GET /api/education/lessons/:slug?language=en  (403 if previous lesson not complete)
    getLesson: (lessonSlug: string, language: LessonLanguage = 'en') =>
        axiosInstance.get<ApiResponse<EducationLesson>>(
            `${EDUCATION.LESSONS}/${lessonSlug}?language=${language}`
        ),

    // POST /api/education/lessons/:slug/complete  (idempotent)
    completeLesson: (lessonSlug: string) =>
        axiosInstance.post<ApiResponse<CompleteLessonResponse>>(
            `${EDUCATION.LESSONS}/${lessonSlug}/complete`
        ),

    // ── Quizzes ───────────────────────────────────────────────────────────────

    // GET /api/education/modules/:slug/quiz
    getModuleQuiz: (moduleSlug: string) =>
        axiosInstance.get<ApiResponse<Quiz>>(
            `${EDUCATION.MODULES}/${moduleSlug}/quiz`
        ),

    // POST /api/education/modules/:slug/quiz/submit
    submitModuleQuiz: (moduleSlug: string, data: SubmitQuizRequest) =>
        axiosInstance.post<ApiResponse<QuizResult>>(
            `${EDUCATION.MODULES}/${moduleSlug}/quiz/submit`,
            data
        ),

    // GET /api/education/levels/:slug/quiz
    getLevelQuiz: (levelSlug: string) =>
        axiosInstance.get<ApiResponse<Quiz>>(
            `${EDUCATION.LEVELS}/${levelSlug}/quiz`
        ),

    // POST /api/education/levels/:slug/quiz/submit
    submitLevelQuiz: (levelSlug: string, data: SubmitQuizRequest) =>
        axiosInstance.post<ApiResponse<LevelQuizResult>>(
            `${EDUCATION.LEVELS}/${levelSlug}/quiz/submit`,
            data
        ),

    // ── Progress / Leaderboard / Badges ───────────────────────────────────────

    // GET /api/education/progress
    getProgress: () =>
        axiosInstance.get<ApiResponse<EducationProgress>>(
            EDUCATION.PROGRESS
        ),

    // GET /api/education/leaderboard?limit=10
    getLeaderboard: (limit: number = 10) =>
        axiosInstance.get<ApiResponse<Leaderboard>>(
            `${EDUCATION.LEADERBOARD}?limit=${limit}`
        ),

    // GET /api/education/badges
    getBadges: () =>
        axiosInstance.get<ApiResponse<EducationBadge[]>>(
            EDUCATION.BADGES
        ),

    // ── Daily challenge ───────────────────────────────────────────────────────

    // GET /api/education/daily-challenge
    getDailyChallenge: () =>
        axiosInstance.get<ApiResponse<DailyChallenge>>(
            EDUCATION.DAILY_CHALLENGE
        ),

    // GET /api/education/daily-challenge/quiz  (starts the next attempt, or resumes the unfinished one)
    startDailyChallengeAttempt: () =>
        axiosInstance.get<ApiResponse<DailyChallengeAttempt>>(
            `${EDUCATION.DAILY_CHALLENGE}/quiz`
        ),

    // POST /api/education/daily-challenge/submit
    submitDailyChallenge: (data: SubmitDailyChallengeRequest) =>
        axiosInstance.post<ApiResponse<DailyChallengeResult>>(
            `${EDUCATION.DAILY_CHALLENGE}/submit`,
            data
        ),
};
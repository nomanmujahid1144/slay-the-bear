'use client'

import { DefaultCard } from '@/app/components/cards';
import { TestIcon } from '@/app/components/icons';
// src/app/(protected)/dashboard/quiz/[id]/page.tsx
// Start Quiz Page — matches Figma design
// Shows quiz info card with questions, pass %, attempts + Start button
// [id] is the module slug or level slug ('daily' for the Daily Challenge). Query: ?type=module|level|daily

import { Suspense, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { QuizStartSkeleton } from '@/app/components/skeletons';
import { dailyAttemptToQuiz } from '@/app/utils/quiz';
import { educationService } from '@/services/education.service';
import { useQuizStore, type QuizType } from '@/stores/useQuizStore';
import type { Quiz } from '@/types/education';

// ── Component ─────────────────────────────────────────────────────────────────
function StartQuizContent() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const searchParams = useSearchParams();
    const startQuiz = useQuizStore((state) => state.startQuiz);

    const slug = params.id;
    const typeParam = searchParams.get('type');
    const type: QuizType = typeParam === 'level' || typeParam === 'daily' ? typeParam : 'module';
    const isDaily = type === 'daily';
    const backHref = isDaily ? '/dashboard' : '/dashboard/learn';
    const backLabel = isDaily ? 'Back to Dashboard' : 'Back to Learn';

    const [quiz, setQuiz] = useState<Quiz | null>(null);
    const [loading, setLoading] = useState(true);
    // Daily challenge only — e.g. "2/3" (resuming an unfinished attempt keeps its number)
    const [attemptLabel, setAttemptLabel] = useState<string | null>(null);

    // ── Data fetching ─────────────────────────────────────────────────────────

    useEffect(() => {
        const fetchQuiz = async () => {
            try {
                if (isDaily) {
                    // Starts the next attempt — or resumes the unfinished one with the same questions
                    const { data } = await educationService.startDailyChallengeAttempt();
                    const attempt = data.data;
                    if (attempt) {
                        setQuiz(dailyAttemptToQuiz(attempt));
                        setAttemptLabel(`${attempt.attemptNumber}/${attempt.maxAttempts}`);
                    }
                    return;
                }
                const { data } = type === 'level'
                    ? await educationService.getLevelQuiz(slug)
                    : await educationService.getModuleQuiz(slug);
                setQuiz(data.data ?? null);
            } catch {
                // 404 (no quiz for this slug/type) / challenge already completed — message already toasted
                router.replace(backHref);
            } finally {
                setLoading(false);
            }
        };
        fetchQuiz();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [slug, type]);

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleStart = () => {
        if (!quiz) return;
        startQuiz(slug, type, quiz);
        router.push(`/dashboard/quiz/${slug}/question?type=${type}`);
    };

    // ── Render ────────────────────────────────────────────────────────────────

    if (loading || !quiz) {
        return (
            <div className="quiz-start-wrap">
                <Link href={backHref} className="lesson-back">
                    <FontAwesomeIcon icon={['fas', 'chevron-left']} style={{ fontSize: '12px' }} />
                    {backLabel}
                </Link>
                <div className="quiz-start-center">
                    <QuizStartSkeleton />
                </div>
            </div>
        );
    }

    return (
        <div className="quiz-start-wrap">

            {/* ── Back link ─────────────────────────────────────────── */}
            <Link href={backHref} className="lesson-back">
                <FontAwesomeIcon icon={['fas', 'chevron-left']} style={{ fontSize: '12px' }} />
                {backLabel}
            </Link>

            {/* ── Centered card ─────────────────────────────────────── */}
            <div className="quiz-start-center">
                <DefaultCard className="quiz-start-card p-8 max-sm:!p-5">

                    {/* Quiz icon */}
                    <div className="quiz-start-icon">
                        <TestIcon size={26} />
                    </div>

                    {/* Title */}
                    <h1 className="quiz-start-title max-sm:!text-xl">{quiz.title}</h1>

                    {/* Stats row */}
                    <div className="quiz-start-stats pt-2 pb-12">
                        <div className="quiz-start-stat max-sm:!p-2">
                            <span className="quiz-start-stat-value">{quiz.questions.length}</span>
                            <span className="quiz-start-stat-label">Questions</span>
                        </div>
                        <div className="quiz-start-stat max-sm:!p-2">
                            <span className="quiz-start-stat-value">{quiz.passThreshold}%</span>
                            <span className="quiz-start-stat-label">To Pass</span>
                        </div>
                        <div className="quiz-start-stat max-sm:!p-2">
                            <span className="quiz-start-stat-value">{attemptLabel ?? '∞'}</span>
                            <span className="quiz-start-stat-label">{attemptLabel ? 'Attempt' : 'Attempts'}</span>
                        </div>
                    </div>

                    {/* Start button */}
                    <button
                        className="quiz-start-btn"
                        onClick={handleStart}
                        disabled={quiz.questions.length === 0}
                    >
                        Start Quiz
                        <FontAwesomeIcon icon={['fas', 'arrow-right']} style={{ fontSize: '14px' }} />
                    </button>

                </DefaultCard>
            </div>

        </div>
    );
}

export default function StartQuizPage() {
    return (
        <Suspense fallback={null}>
            <StartQuizContent />
        </Suspense>
    );
}
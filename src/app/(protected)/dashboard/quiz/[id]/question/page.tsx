'use client'

// src/app/(protected)/dashboard/quiz/[id]/question/page.tsx
// Quiz Question Page — matches Figma design
// Shows question, 4 answer options A-D, confirm button
// Quiz data comes from useQuizStore (loaded on the start page)

import { Suspense, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { DefaultCard } from '@/app/components/cards';
import { shortQuizTitle } from '@/app/utils/quiz';
import { useQuizStore } from '@/stores/useQuizStore';

// ── Component ─────────────────────────────────────────────────────────────────
function QuizQuestionContent() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const searchParams = useSearchParams();

    const slug = params.id;
    const typeParam = searchParams.get('type');
    const type = typeParam === 'level' || typeParam === 'daily' ? typeParam : 'module';
    const isDaily = type === 'daily';

    const {
        slug: quizSlug, quiz, currentIndex, isSubmitting,
        answerQuestion, nextQuestion, submitQuiz,
    } = useQuizStore();

    // Option label ('A'–'D') — this is what the API grades
    const [selected, setSelected] = useState<string | null>(null);

    // No quiz in memory (page refresh / direct URL) → back to the start page
    const hasQuiz = !!quiz && quizSlug === slug;
    useEffect(() => {
        if (!hasQuiz) router.replace(`/dashboard/quiz/${slug}?type=${type}`);
    }, [hasQuiz, router, slug, type]);

    if (!hasQuiz) return null;

    const question = quiz.questions[currentIndex];
    const total = quiz.questions.length;
    const current = currentIndex + 1;
    const isLast = current === total;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleConfirm = async () => {
        if (!selected || isSubmitting) return;
        answerQuestion(question.id, selected);

        if (!isLast) {
            nextQuestion();
            setSelected(null);
            return;
        }

        // Last question — grade everything in one request
        try {
            await submitQuiz();
            if (useQuizStore.getState().result) {
                router.push(`/dashboard/quiz/${slug}/result?type=${type}`);
            }
        } catch {
            // handled by errorHandler — the user can press Confirm again
        }
    };

    return (
        <div className="quiz-q-wrap">

            {/* ── Back link ─────────────────────────────────────────── */}
            <Link href={isDaily ? '/dashboard' : '/dashboard/learn'} className="lesson-back">
                <FontAwesomeIcon icon={['fas', 'chevron-left']} style={{ fontSize: '12px' }} />
                Exit Quiz
            </Link>

            {/* ── Question card ─────────────────────────────────────── */}
            <div className="quiz-q-center">
                <DefaultCard className="quiz-q-card p-8 max-sm:!p-5 max-sm:!gap-5">

                    {/* Header row: question count + level badge */}
                    <div className="quiz-q-header max-sm:gap-2">
                        <span className="quiz-q-count">
                            Question {current} of {total}
                        </span>
                        <span className="quiz-q-level-badge">{isDaily ? 'Daily Challenge' : shortQuizTitle(quiz.title)}</span>
                    </div>

                    {/* Progress bar */}
                    <progress
                        className="quiz-q-progress"
                        value={Math.round((current / total) * 100)}
                        max={100}
                    />

                    {/* Question text */}
                    <h2 className="quiz-q-text max-sm:!text-lg">{question.question}</h2>

                    {/* Answer options */}
                    <div className="quiz-q-options">
                        {question.options.map((option) => (
                            <button
                                key={option.label}
                                type="button"
                                onClick={() => setSelected(option.label)}
                                className={`quiz-q-option ${selected === option.label ? 'quiz-q-option--selected' : ''} max-sm:!px-4`}
                            >
                                <span className={`quiz-q-option-letter ${selected === option.label ? 'quiz-q-option-letter--selected' : ''}`}>
                                    {option.label}.
                                </span>
                                <span className="quiz-q-option-text">{option.value}</span>
                            </button>
                        ))}
                    </div>

                    {/* Confirm button */}
                    <button
                        className="quiz-q-confirm-btn"
                        disabled={!selected || isSubmitting}
                        onClick={handleConfirm}
                    >
                        Confirm Answer
                    </button>

                </DefaultCard>
            </div>

        </div>
    );
}

export default function QuizQuestionPage() {
    return (
        <Suspense fallback={null}>
            <QuizQuestionContent />
        </Suspense>
    );
}
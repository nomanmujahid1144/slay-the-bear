'use client'

import { DefaultCard } from '@/app/components/cards';
import { CongratulationCapIcon } from '@/app/components/icons';
// src/app/(protected)/dashboard/quiz/[id]/result/page.tsx
// Quiz Result Page — Pass state (matches Figma) + Fail state
// Result comes from useQuizStore (set when the answers were submitted)

import { Suspense, useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { dailyAttemptToQuiz, shortQuizTitle } from '@/app/utils/quiz';
import { educationService } from '@/services/education.service';
import { useQuizStore } from '@/stores/useQuizStore';
import { toast } from '@/utils/toast';
import type { LevelQuizResult, DailyChallengeResult } from '@/types/education';

// ── Component ─────────────────────────────────────────────────────────────────
function QuizResultContent() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const searchParams = useSearchParams();

    const slug = params.id;
    const typeParam = searchParams.get('type');
    const type = typeParam === 'level' || typeParam === 'daily' ? typeParam : 'module';
    const isDaily = type === 'daily';

    const { slug: quizSlug, quiz, result, restartQuiz, startQuiz } = useQuizStore();

    // Daily challenge "Try Again" fetches a new attempt (new questions) before leaving
    const [retrying, setRetrying] = useState(false);

    // Set while "Try Again" is navigating away, so clearing the result does not
    // trigger the redirect below
    const leaving = useRef(false);

    // No result in memory (page refresh / direct URL) → back to the start page
    const hasResult = !!quiz && !!result && quizSlug === slug;
    useEffect(() => {
        if (!hasResult && !leaving.current) router.replace(`/dashboard/quiz/${slug}?type=${type}`);
    }, [hasResult, router, slug, type]);

    // XP / unlock toasts — once per result (ref guards React strict-mode double effects)
    const toasted = useRef(false);
    useEffect(() => {
        if (!hasResult || toasted.current) return;
        toasted.current = true;
        if (result.passed && result.xpAwarded > 0) {
            toast.success(isDaily
                ? `Daily challenge complete! +${result.xpAwarded} XP`
                : `Quiz passed! +${result.xpAwarded} XP`);
        }
        if ((result as LevelQuizResult).nextLevelUnlocked) {
            toast.success('New level unlocked!');
        }
    }, [hasResult, result, isDaily]);

    if (!hasResult) return null;

    const passed = result.passed;
    const score = result.score;
    const correct = result.correctCount;
    const total = result.totalCount;
    const passmark = result.passThreshold;
    const isLevelQuiz = type === 'level';
    const quizTitle = shortQuizTitle(quiz.title);
    const dailyResult = isDaily ? (result as DailyChallengeResult) : null;
    const backHref = isDaily ? '/dashboard' : '/dashboard/learn';

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handleTryAgain = async () => {
        if (isDaily) {
            if (retrying) return;
            setRetrying(true);
            try {
                const { data } = await educationService.startDailyChallengeAttempt();
                if (!data.data) return;
                leaving.current = true;
                startQuiz(slug, 'daily', dailyAttemptToQuiz(data.data));
                router.push(`/dashboard/quiz/${slug}/question?type=${type}`);
            } catch {
                // handled by errorHandler
            } finally {
                setRetrying(false);
            }
            return;
        }
        leaving.current = true;
        restartQuiz();
        router.push(`/dashboard/quiz/${slug}/question?type=${type}`);
    };

    return (
        <div className="quiz-result-wrap">

            {/* ── Back link ─────────────────────────────────────────── */}
            <Link href={backHref} className="lesson-back">
                <FontAwesomeIcon icon={['fas', 'chevron-left']} style={{ fontSize: '12px' }} />
                {isDaily ? 'Back to Dashboard' : 'Back to Learn'}
            </Link>

            {/* ── Centered card ─────────────────────────────────────── */}
            <div className="quiz-result-center">

                <DefaultCard className="quiz-result-card p-8 max-sm:!p-5">
                    {/* Emoji */}
                    <span className="quiz-result-emoji">
                        {passed ? <CongratulationCapIcon size={60} /> : '❌'}
                    </span>

                    {/* Title + subtitle */}
                    <div className="quiz-result-header">
                        <h1 className="quiz-result-title max-sm:!text-xl">
                            {passed ? 'Congratulations!' : 'Not Quite There'}
                        </h1>
                        <p className="quiz-result-subtitle max-sm:!text-sm">
                            {dailyResult
                                ? dailyResult.message
                                : passed
                                    ? `You passed the ${quizTitle} quiz!${isLevelQuiz ? ' Next level unlocked' : ''}`
                                    : `You scored ${score}%. You need ${passmark}% to pass. Try again!`
                            }
                        </p>
                    </div>

                    {/* Score box */}
                    <div className="quiz-result-score-box mt-16 max-sm:!p-5 max-sm:!mt-8">

                        {/* Score percentage */}
                        <p className="quiz-result-score">{score}%</p>
                        <p className="quiz-result-correct">{correct} / {total} correct</p>

                        {/* Progress bar */}
                        <div className="quiz-result-bar-wrap">
                            <progress
                                className={`quiz-result-bar ${passed ? 'quiz-result-bar--pass' : 'quiz-result-bar--fail'}`}
                                value={score}
                                max={100}
                            />
                            {/* Pass marker line */}
                            <div
                                className="quiz-result-bar-marker"
                                style={{ left: `${passmark}%` }}
                            />
                        </div>

                        {/* Bar labels */}
                        <div className="quiz-result-bar-labels">
                            <span>0%</span>
                            <span>Pass:{passmark}%</span>
                            <span>100%</span>
                        </div>

                    </div>

                    {/* Review answers — Daily Challenge only: correct answers + explanations */}
                    {dailyResult && (
                        <div className="quiz-result-review">
                            <h2 className="quiz-result-review-title">Review Answers</h2>
                            {dailyResult.gradedAnswers.map((answer, index) => {
                                const optionText = (label: string | null) =>
                                    answer.options.find((option) => option.label === label)?.value;
                                return (
                                    <div
                                        key={answer.questionId}
                                        className={`quiz-result-review-item ${answer.isCorrect ? 'quiz-result-review-item--correct' : 'quiz-result-review-item--wrong'}`}
                                    >
                                        <p className="quiz-result-review-q">{index + 1}. {answer.question}</p>
                                        <p className={`quiz-result-review-answer ${answer.isCorrect ? 'quiz-result-review-answer--correct' : 'quiz-result-review-answer--wrong'}`}>
                                            Your answer: {answer.selectedAnswer ? `${answer.selectedAnswer}. ${optionText(answer.selectedAnswer)}` : 'No answer'}
                                        </p>
                                        {!answer.isCorrect && (
                                            <p className="quiz-result-review-answer quiz-result-review-answer--correct">
                                                Correct answer: {answer.correctAnswer}. {optionText(answer.correctAnswer)}
                                            </p>
                                        )}
                                        <p className="quiz-result-review-explain">{answer.explanation}</p>
                                    </div>
                                );
                            })}
                        </div>
                    )}

                    {/* CTA button */}
                    {passed ? (
                        <Link href={backHref} className="quiz-result-btn quiz-result-btn--pass">
                            {isDaily ? 'Back to Dashboard' : isLevelQuiz ? 'Continue Next Level' : 'Continue Learning'}
                        </Link>
                    ) : (
                        <div className="quiz-result-actions">
                            <Link href={backHref} className="quiz-result-btn quiz-result-btn--back">
                                {isDaily ? 'Back to Dashboard' : 'Back to Lessons'}
                            </Link>
                            {/* Daily challenge: Try Again only while attempts are left */}
                            {(!dailyResult || dailyResult.attemptsRemaining > 0) && (
                                <button className="quiz-result-btn quiz-result-btn--retry" onClick={handleTryAgain} disabled={retrying}>
                                    Try Again
                                </button>
                            )}
                        </div>
                    )}

                </DefaultCard>
            </div>

        </div>
    );
}

export default function QuizResultPage() {
    return (
        <Suspense fallback={null}>
            <QuizResultContent />
        </Suspense>
    );
}
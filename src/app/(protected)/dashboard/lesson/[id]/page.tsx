'use client'

import { DefaultCard } from '@/app/components/cards';
// src/app/(protected)/dashboard/lesson/[id]/page.tsx
// Lesson Reader Page — matches Figma design
// Shows lesson content with progress bar, prev/next navigation
// [id] is the lesson slug. Query: ?module=<module-slug>&level=<level-slug>

import { Suspense, useEffect, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { CardSkeleton } from '@/app/components/skeletons';
import { parseLessonContent } from '@/app/utils/lessonContent';
import { educationService } from '@/services/education.service';
import { toast } from '@/utils/toast';
import type { EducationLesson, EducationLessonSummary, EducationLevel, EducationModule } from '@/types/education';

// ── Lesson context (module / level) ───────────────────────────────────────────
// The URL only carries hints (?module=&level=) — never trust them. The module and
// level this lesson belongs to are always verified against the API, and if the
// hints are wrong or missing the real module is looked up.

interface LessonContext {
    moduleSlug: string;
    levelSlug: string;
    levelTitle: string;
    lessons: EducationLessonSummary[];
}

function byOrder<T extends { order: number }>(items: T[] | undefined): T[] {
    return [...(items ?? [])].sort((a, b) => a.order - b.order);
}

async function resolveLessonContext(
    lessonSlug: string,
    hintModule: string | null,
    hintLevel: string | null
): Promise<LessonContext | null> {
    const levelsRes = await educationService.getLevels().catch(() => null);
    // Locked levels are skipped — their modules return 403
    const openLevels = byOrder<EducationLevel>(levelsRes?.data.data).filter((l) => l.isUnlocked && l.isActive);

    const lessonsIfContains = async (moduleSlug: string) => {
        const res = await educationService.getLessons(moduleSlug).catch(() => null);
        const lessons = byOrder<EducationLessonSummary>(res?.data.data);
        return lessons.some((l) => l.slug === lessonSlug) ? lessons : null;
    };

    // 1. Cheap path: verify the hints from the URL
    if (hintModule && hintLevel) {
        const level = openLevels.find((l) => l.slug === hintLevel);
        if (level) {
            const modulesRes = await educationService.getModules(level.slug).catch(() => null);
            const hintedModule = modulesRes?.data.data?.find((m) => m.slug === hintModule);
            if (hintedModule) {
                const lessons = await lessonsIfContains(hintedModule.slug);
                if (lessons) {
                    return { moduleSlug: hintedModule.slug, levelSlug: level.slug, levelTitle: level.title, lessons };
                }
            }
        }
    }

    // 2. Hints missing or wrong — find the module that really contains this lesson
    for (const level of openLevels) {
        const modulesRes = await educationService.getModules(level.slug).catch(() => null);
        for (const mod of byOrder<EducationModule>(modulesRes?.data.data)) {
            if (mod.totalLessons === 0) continue;
            const lessons = await lessonsIfContains(mod.slug);
            if (lessons) {
                return { moduleSlug: mod.slug, levelSlug: level.slug, levelTitle: level.title, lessons };
            }
        }
    }

    return null;
}

// ── Component ─────────────────────────────────────────────────────────────────
function LessonContent() {
    const router = useRouter();
    const params = useParams<{ id: string }>();
    const searchParams = useSearchParams();

    const lessonSlug = params.id;
    const hintModule = searchParams.get('module');
    const hintLevel = searchParams.get('level');

    const [loading, setLoading] = useState(true);
    const [completing, setCompleting] = useState(false);
    const [lesson, setLesson] = useState<EducationLesson | null>(null);
    const [context, setContext] = useState<LessonContext | null>(null);

    // ── Data fetching ─────────────────────────────────────────────────────────

    useEffect(() => {
        const fetchLesson = async () => {
            setLoading(true);
            try {
                // Title, content and XP always come from the API for this lesson slug
                const [lessonRes, resolved] = await Promise.all([
                    educationService.getLesson(lessonSlug),
                    resolveLessonContext(lessonSlug, hintModule, hintLevel),
                ]);

                setLesson(lessonRes.data.data ?? null);
                setContext(resolved);
            } catch {
                // 403 (previous lesson not complete) / 404 — message already toasted
                router.replace('/dashboard/learn');
            } finally {
                setLoading(false);
            }
        };
        fetchLesson();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [lessonSlug]);

    // ── Derived values (from the verified context, never from the URL) ────────

    const moduleLessons = context?.lessons ?? [];
    const moduleSlug = context?.moduleSlug ?? null;
    const levelSlug = context?.levelSlug ?? null;
    const levelTitle = context?.levelTitle ?? '';

    const lessonIndex = moduleLessons.findIndex((l) => l.slug === lessonSlug);
    const totalLessons = moduleLessons.length;
    const previousLesson = lessonIndex > 0 ? moduleLessons[lessonIndex - 1] : null;
    const nextLesson = lessonIndex >= 0 ? moduleLessons[lessonIndex + 1] ?? null : null;
    const isLastLesson = lessonIndex >= 0 && lessonIndex === totalLessons - 1;

    const completedCount = moduleLessons.filter((l) => l.isCompleted).length;
    const progress = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

    const lessonHref = (slug: string) =>
        `/dashboard/lesson/${slug}${moduleSlug ? `?module=${moduleSlug}` : ''}${levelSlug ? `${moduleSlug ? '&' : '?'}level=${levelSlug}` : ''}`;

    // ── Handlers ──────────────────────────────────────────────────────────────

    const handlePrevious = () => {
        if (previousLesson) router.push(lessonHref(previousLesson.slug));
    };

    // Next = complete this lesson (XP, streak, badges) then move on.
    // Last lesson of the module → module quiz.
    const handleNext = async () => {
        if (!lesson) return;
        setCompleting(true);
        try {
            let nextSlug = nextLesson?.slug ?? null;

            if (!lesson.isCompleted) {
                const { data } = await educationService.completeLesson(lesson.slug);
                const result = data.data;

                if (result && !result.alreadyCompleted) {
                    toast.success(`Lesson complete! +${result.xpAwarded} XP`);

                    if (result.newBadges && result.newBadges.length > 0) {
                        // Resolve readable badge names (rare — only when a badge was just earned)
                        const badgeNames = await educationService
                            .getBadges()
                            .then(({ data: badgesData }) => badgesData.data ?? [])
                            .catch(() => []);
                        result.newBadges.forEach((slug) => {
                            const name = badgeNames.find((b) => b.slug === slug)?.name ?? slug;
                            toast.success(`Badge unlocked: ${name}`);
                        });
                    }
                }
                nextSlug = nextSlug ?? result?.nextLesson?.slug ?? null;
            }

            if (nextSlug) {
                router.push(lessonHref(nextSlug));
            } else if (moduleSlug) {
                router.push(`/dashboard/quiz/${moduleSlug}?type=module`);
            } else {
                router.push('/dashboard/learn');
            }
        } catch {
            // handled by errorHandler
        } finally {
            setCompleting(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────

    if (loading || !lesson) {
        return (
            <div className="lesson-wrap">
                <Link href="/dashboard/learn" className="lesson-back">
                    <FontAwesomeIcon icon={['fas', 'chevron-left']} style={{ fontSize: '12px' }} />
                    Back to Learn
                </Link>
                <DefaultCard className="lesson-card p-0">
                    <div className='!p-5'>
                        <CardSkeleton lines={8} />
                    </div>
                </DefaultCard>
            </div>
        );
    }

    const content = parseLessonContent(lesson.content);

    return (
        <div className="lesson-wrap">

            {/* ── Back link ─────────────────────────────────────────── */}
            <Link href="/dashboard/learn" className="lesson-back">
                <FontAwesomeIcon icon={['fas', 'chevron-left']} style={{ fontSize: '12px' }} />
                Back to Learn
            </Link>

            {/* ── Lesson card ───────────────────────────────────────── */}
            <DefaultCard className="lesson-card p-0">

                <div className='!p-5'>
                    {/* Header */}
                    <div className="lesson-card-header !pb-5">
                        <div>
                            <h1 className="lesson-title">{lesson.title}</h1>
                            <p className="lesson-meta pt-2">
                                {levelTitle && (
                                    <>
                                        <span>Level: {levelTitle}</span>
                                        <span className="lesson-meta-dot">·</span>
                                    </>
                                )}
                                {lessonIndex >= 0 && (
                                    <>
                                        <span>Lesson {lessonIndex + 1} of {totalLessons}</span>
                                        <span className="lesson-meta-dot">·</span>
                                    </>
                                )}
                                <span>{lesson.estimatedMinutes} min read</span>
                            </p>
                        </div>
                    </div>

                    {/* Progress bar row */}
                    <div className="lesson-progress-row">
                        <div className='flex justify-between items-center'>
                            <span className="lesson-progress-label">{progress}% complete</span>
                            <span className="lesson-xp">+{lesson.xpReward} XP</span>
                        </div>
                        <progress
                            className="lesson-progress-bar"
                            value={progress}
                            max={100}
                        />
                    </div>
                </div>

                {/* Divider */}
                <hr className="lesson-divider" />

                {/* Content */}
                <div className="lesson-content !p-5">
                    {content.map((block, i) => {
                        if (block.type === 'heading') {
                            return (
                                <h2 key={i} className="lesson-content-heading">
                                    {block.text}
                                </h2>
                            );
                        }else if (block.type === 'sub-heading'){
                            return (
                                <h3 key={i} className="lesson-content-sub-heading">
                                    {block.text}
                                </h3>
                            );
                        }
                        return (
                            <p key={i} className="lesson-content-para">
                                {block.text}
                            </p>
                        );
                    })}
                </div>

                {/* Divider */}
                <hr className="lesson-divider" />

                {/* Navigation buttons */}
                <div className="lesson-nav !p-5">
                    <button
                        className="lesson-nav-btn lesson-nav-btn--prev"
                        onClick={handlePrevious}
                        disabled={!previousLesson || completing}
                        style={!previousLesson ? { visibility: 'hidden' } : undefined}
                    >
                        Previous Lesson
                    </button>
                    <button
                        className="lesson-nav-btn lesson-nav-btn--next"
                        onClick={handleNext}
                        disabled={completing}
                    >
                        {isLastLesson ? 'Take Quiz' : 'Next Lesson'}
                    </button>
                </div>

            </DefaultCard>

        </div>
    );
}

export default function LessonPage() {
    return (
        <Suspense fallback={null}>
            <LessonContent />
        </Suspense>
    );
}
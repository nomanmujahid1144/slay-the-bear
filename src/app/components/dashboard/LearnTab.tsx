'use client'

// src/app/components/dashboard/LearnTab.tsx
// Learn Tab — matches Figma design pixel-perfect
// Sections: Header, Path to Mastery stepper, Level sections

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { DefaultCard } from '../cards';
import { ClockIcon, LearnIcon, LockIcon, TestIcon, XPIcon } from '../icons';
import { LearnSkeleton } from '../skeletons';
import { educationService } from '@/services/education.service';
import { toast } from '@/utils/toast';
import type { EducationLevel, EducationModule } from '@/types/education';

// ── Types ──────────────────────────────────────────────────────────────────────

type LessonStatus = 'completed' | 'in-progress' | 'locked';
type LevelStatus = 'unlocked' | 'locked';

interface Lesson {
    id: string;
    slug: string;
    title: string;
    subtitle?: string;
    status: LessonStatus;
    progress?: number;
    xp: number;
    readTime: string;
}

interface Level {
    id: string;
    slug: string;
    number: number;
    title: string;
    status: LevelStatus;
    totalLessons: number;
    completedLessons: number;
    progress: number;
    lessons?: Lesson[];
    previewTopics?: string[];
    unlockRequirement?: string;
    nextLevelTitle?: string;
}

interface PathStep {
    id: string;
    label: string;
    active: boolean;
    progress?: string;
    percent?: number;
}

// ── Static data ────────────────────────────────────────────────────────────────
// Locked levels cannot be fetched (the API returns 403), so their preview list stays static

const PREVIEW_TOPICS = [
    'Market Analysis Fundamentals',
    'Dividend Investing',
    'Options Basics',
    'Technical vs Fundamental Analysis',
    'Rebalancing Portfolios',
    'Sector Investing',
];

// ── API → UI mappers ───────────────────────────────────────────────────────────

// The server never fills `isCompleted` on modules, so a module counts as finished
// when the flag is set OR every one of its lessons is complete
const isModuleDone = (m: EducationModule) =>
    m.isCompleted || (m.totalLessons > 0 && m.completedLessons >= m.totalLessons);

// A module row is "completed" once finished, "in-progress" if it is the first
// unfinished one, and "locked" (display only) when it comes after that one
function mapModules(modules: EducationModule[]): Lesson[] {
    // Modules without lessons yet (content not published) never count as "open"
    const firstOpen = modules.findIndex((m) => !isModuleDone(m) && m.totalLessons > 0);

    return modules.map((m, index) => {
        const hasContent = m.totalLessons > 0;
        const status: LessonStatus = isModuleDone(m)
            ? 'completed'
            : hasContent && index === firstOpen
                ? 'in-progress'
                : 'locked';

        return {
            id: m.id,
            slug: m.slug,
            title: m.title,
            subtitle: status === 'locked'
                ? hasContent ? 'Complete previous lesson first' : 'Coming soon'
                : undefined,
            status,
            progress: status === 'in-progress' ? m.completionPercent : undefined,
            xp: m.xpReward,
            readTime: `${m.estimatedMinutes} min read`,
        };
    });
}

function buildLevels(levels: EducationLevel[], modulesByLevel: EducationModule[][]): Level[] {
    return levels.map((level, index) => {
        const unlocked = level.isUnlocked && level.isActive;
        const modules = modulesByLevel[index] ?? [];
        // Counted per row (module), the same units the user sees in the list below.
        // Modules without lessons yet are not counted.
        const contentModules = modules.filter((m) => m.totalLessons > 0);
        const totalLessons = contentModules.length;
        const completedLessons = contentModules.filter(isModuleDone).length;
        const previous = levels[index - 1];
        const next = levels[index + 1];

        return {
            id: level.id,
            slug: level.slug,
            number: level.order,
            title: level.title,
            status: unlocked ? 'unlocked' : 'locked',
            totalLessons,
            completedLessons,
            progress: totalLessons > 0 ? Math.round((completedLessons / totalLessons) * 100) : 0,
            lessons: unlocked ? mapModules(modules) : undefined,
            previewTopics: unlocked ? undefined : PREVIEW_TOPICS,
            unlockRequirement: !level.isActive
                ? 'Coming soon'
                : `Pass ${previous ? previous.title : 'previous level'} Quiz (score 80% or higher)`,
            nextLevelTitle: next && next.isActive && totalLessons > 0 ? next.title : undefined,
        };
    });
}

// ── Lesson status icon ─────────────────────────────────────────────────────────
function LessonIcon({ status }: { status: LessonStatus }) {
    if (status === 'completed') {
        return (
            <div className="learn-lesson-icon learn-lesson-icon--completed">
                <FontAwesomeIcon icon={['fas', 'check']} size='1x' />
            </div>
        );
    }
    if (status === 'in-progress') {
        return (
            <div className="learn-lesson-icon learn-lesson-icon--progress">
                {/* <div className="learn-lesson-icon-inner" /> */}
            </div>
        );
    }
    return (
        <div className="learn-lesson-icon learn-lesson-icon--locked">
            <LockIcon size={16} />
        </div>
    );
}

// ── Component ──────────────────────────────────────────────────────────────────
export const LearnTab = () => {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [levels, setLevels] = useState<Level[]>([]);
    const [currentLevelNumber, setCurrentLevelNumber] = useState(1);
    const [openingSlug, setOpeningSlug] = useState<string | null>(null);

    // ── Data fetching ─────────────────────────────────────────────────────────

    useEffect(() => {
        const fetchLearnData = async () => {
            try {
                const { data } = await educationService.getLevels();
                const apiLevels = [...(data.data ?? [])].sort((a, b) => a.order - b.order);

                // Locked levels return 403, so only unlocked + active levels are fetched
                const modulesByLevel = await Promise.all(
                    apiLevels.map(async (level) => {
                        if (!level.isUnlocked || !level.isActive) return [];
                        try {
                            const { data: modulesData } = await educationService.getModules(level.slug);
                            return [...(modulesData.data ?? [])].sort((a, b) => a.order - b.order);
                        } catch {
                            return [];
                        }
                    })
                );

                const current = apiLevels.find((l) => l.isCurrent) ?? apiLevels.find((l) => l.isUnlocked);
                setCurrentLevelNumber(current?.order ?? 1);
                setLevels(buildLevels(apiLevels, modulesByLevel));
            } catch {
                setLevels([]);
            } finally {
                setLoading(false);
            }
        };
        fetchLearnData();
    }, []);

    // ── Handlers ──────────────────────────────────────────────────────────────

    // Continue → first unfinished lesson of the module, Review → first lesson
    const handleOpenModule = async (levelSlug: string, moduleSlug: string, mode: 'continue' | 'review') => {
        setOpeningSlug(moduleSlug);
        try {
            const { data } = await educationService.getLessons(moduleSlug);
            const lessons = [...(data.data ?? [])].sort((a, b) => a.order - b.order);
            const target = mode === 'continue'
                ? lessons.find((l) => !l.isCompleted) ?? lessons[0]
                : lessons[0];

            if (!target) {
                toast.info('No lessons available in this module yet.');
                return;
            }
            router.push(`/dashboard/lesson/${target.slug}?module=${moduleSlug}&level=${levelSlug}`);
        } catch {
            // handled by errorHandler
        } finally {
            setOpeningSlug(null);
        }
    };

    const handleTakeLevelQuiz = (levelSlug: string) => {
        router.push(`/dashboard/quiz/${levelSlug}?type=level`);
    };

    // ── Path to Mastery steps (derived from levels) ───────────────────────────

    const pathSteps: PathStep[] = levels.map((level) => {
        const { totalLessons, completedLessons } = level;

        return {
            id: level.id,
            label: level.title,
            active: level.status === 'unlocked',
            progress: level.status === 'unlocked'
                ? totalLessons === 0
                    ? 'Coming soon'
                    : completedLessons >= totalLessons
                        ? 'Completed'
                        : `Lesson ${completedLessons + 1} of ${totalLessons}`
                : undefined,
            percent: level.progress,
        };
    });

    // ── Loading ───────────────────────────────────────────────────────────────

    if (loading) {
        return <LearnSkeleton />;
    }

    return (
        <div className="learn-wrap">

            {/* ── Page Header ───────────────────────────────────────── */}
            <div className="learn-header">
                <h1 className="learn-title max-sm:!text-xl">Learn — Your Path to Mastery</h1>
                <p className="learn-subtitle max-sm:!text-sm">Complete lessons, pass quizzes, and unlock the next level.</p>
            </div>

            {/* ── Path to Mastery Stepper ───────────────────────────── */}
            <DefaultCard className='rounded-2xl'>
                <div className="learn-path-header pb-6 max-sm:flex-col max-sm:!items-start max-sm:gap-1">
                    <span className="learn-path-label">Your Path to Mastery</span>
                    <span className="learn-path-progress-text">Level {currentLevelNumber} of {levels.length} in progress</span>
                </div>
                <div className="learn-path-steps max-xl:!grid-cols-3 max-xl:!gap-4 max-sm:!grid-cols-1 max-sm:!gap-3">
                    {pathSteps.map((step, index) => (
                        <div
                            key={step.id}
                            className={`learn-path-step ${step.active ? 'learn-path-step--active' : 'learn-path-step--locked'}`}
                        >
                            <div className="learn-path-step-top pb-3">
                                <div className="learn-path-step-num">
                                    {step.active
                                        ? <span>{index + 1}</span>
                                        : <LockIcon size={16} />
                                    }
                                </div>
                                <span className="learn-path-step-label">{step.label}</span>
                            </div>
                            {step.active && step.progress && (
                                <>
                                    <div className="learn-path-step-bar">
                                        <div className="learn-path-step-bar-fill" style={{ width: `${step.percent ?? 0}%` }} />
                                    </div>
                                    <span className="learn-path-step-sub">{step.progress}</span>
                                </>
                            )}
                            {!step.active && (
                                <span className="learn-path-step-sub">locked</span>
                            )}
                        </div>
                    ))}
                </div>
            </DefaultCard>

            {/* ── Level Sections ────────────────────────────────────── */}
            {levels.map((level) => (
                <DefaultCard key={level.id} className='p-0'>
                    <div className={`learn-level ${level.status === 'locked' ? 'learn-level--locked' : ''}`}>
                        {/* Level header row */}
                        <div className="learn-level-header max-md:!flex-col max-md:!items-stretch max-md:!gap-4 max-sm:!p-4">
                            <div className="learn-level-header-left max-sm:!gap-3">
                                <div className={`learn-level-avatar ${level.status === 'unlocked' ? 'learn-level-avatar--unlocked' : 'learn-level-avatar--locked'}`}>
                                    {level.status === 'unlocked'
                                        ? <LearnIcon size={18} />
                                        : <LockIcon size={16} />
                                    }
                                </div>
                                <div className="learn-level-info min-w-0">
                                    <div className="learn-level-title-row max-sm:flex-wrap max-sm:!gap-2">
                                        <h3 className="learn-level-title max-sm:!text-lg">
                                            Level {level.number}: {level.title}
                                        </h3>
                                        <span className={`learn-level-badge ${level.status === 'unlocked' ? 'learn-level-badge--unlocked' : 'learn-level-badge--locked'}`}>
                                            {level.status === 'unlocked' ? 'Unlocked' : 'Locked'}
                                        </span>
                                    </div>
                                    <p className="learn-level-sub max-sm:!text-sm">
                                        {level.status === 'unlocked'
                                            ? level.totalLessons > 0
                                                ? `${level.completedLessons}/${level.totalLessons} lessons completed`
                                                : 'Lessons coming soon'
                                            : level.unlockRequirement
                                        }
                                    </p>
                                </div>
                            </div>
                            {level.status === 'unlocked' && (
                                <div className="learn-level-progress-wrap max-md:!w-full">
                                    <progress
                                        className="learn-level-progress max-md:!w-full max-md:flex-1"
                                        value={level.progress}
                                        max={100}
                                    />
                                    <span className="learn-level-pct">{level.progress}%</span>
                                </div>
                            )}
                        </div>

                        {/* Unlocked — lesson list */}
                        {level.status === 'unlocked' && level.lessons && (
                            <div className="learn-lessons p-6 max-sm:!p-3">
                                {level.lessons.map((lesson) => (
                                    <DefaultCard key={lesson.id} className='p-0 mb-3 rounded-lg'>
                                        <div
                                            className={`learn-lesson ${lesson.status === 'locked' ? 'learn-lesson--locked' : ''} max-md:!flex-col max-md:!items-stretch max-md:!gap-3 max-sm:!p-4`}
                                        >
                                            <div className="learn-lesson-left">
                                                <LessonIcon status={lesson.status} />
                                                <div className="learn-lesson-info">
                                                    <p className="learn-lesson-title">{lesson.title}</p>
                                                    {lesson.subtitle && (
                                                        <p className="learn-lesson-sub">{lesson.subtitle}</p>
                                                    )}
                                                    {lesson.status === 'in-progress' && lesson.progress !== undefined && (
                                                        <div className="learn-lesson-bar-wrap">
                                                            <progress
                                                                className="learn-lesson-bar"
                                                                value={lesson.progress}
                                                                max={100}
                                                            />
                                                            <span className="learn-lesson-bar-pct">{lesson.progress}%</span>
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                            <div className="learn-lesson-right max-md:!justify-between max-md:!gap-3 max-sm:flex-wrap">
                                                <span className="learn-lesson-xp">
                                                    <XPIcon size={20} />
                                                    +{lesson.xp} XP
                                                </span>
                                                <span className="learn-lesson-time">
                                                    <ClockIcon size={12} />
                                                    {lesson.readTime}
                                                </span>
                                                {lesson.status === 'completed' && (
                                                    <button
                                                        className="learn-lesson-btn learn-lesson-btn--review"
                                                        disabled={openingSlug === lesson.slug}
                                                        onClick={() => handleOpenModule(level.slug, lesson.slug, 'review')}
                                                    >
                                                        Review
                                                    </button>
                                                )}
                                                {lesson.status === 'in-progress' && (
                                                    <button
                                                        className="learn-lesson-btn learn-lesson-btn--continue"
                                                        disabled={openingSlug === lesson.slug}
                                                        onClick={() => handleOpenModule(level.slug, lesson.slug, 'continue')}
                                                    >
                                                        Continue
                                                    </button>
                                                )}
                                                {lesson.status === 'locked' && <span className="learn-lesson-dash" />}
                                            </div>
                                        </div>
                                    </DefaultCard>
                                ))}

                                {/* Test Out Banner */}
                                {level.nextLevelTitle && (
                                <div className="learn-testout rounded-lg max-md:!flex-col max-md:!items-stretch max-md:!gap-3">
                                    <div className="learn-testout-left">
                                        <div className="learn-testout-icon">
                                            <TestIcon size={16} />
                                        </div>
                                        <div>
                                            <p className="learn-testout-title">Test Out of {level.title} Level</p>
                                            <p className="learn-testout-sub">Already know this material? Take the test and skip to {level.nextLevelTitle}. You won't earn XP from lessons.</p>
                                        </div>
                                    </div>
                                    <button className="learn-testout-btn max-md:!w-full" onClick={() => handleTakeLevelQuiz(level.slug)}>Take Quiz</button>
                                </div>
                                )}
                            </div>
                        )}

                        {/* Locked — preview topics */}
                        {level.status === 'locked' && level.previewTopics && (
                            <div className="learn-preview max-sm:!p-4">
                                <p className="learn-preview-label">Preview Topics</p>
                                <div className="learn-preview-grid max-sm:!grid-cols-1">
                                    {level.previewTopics.map((topic, i) => (
                                        <div key={i} className="learn-preview-topic">
                                            <LockIcon size={16} />
                                            <span>{topic}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                    </div>
                </DefaultCard>
            ))}

        </div>
    );
};
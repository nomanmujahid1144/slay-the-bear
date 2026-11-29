// src/app/components/skeletons/education/LearnSkeleton.tsx
// Loading state for the Learn tab.
// Mirrors LearnTab (header, Path to Mastery, one open level, locked levels)
// and reuses the same learn-* classes, so spacing and breakpoints match.

import { DefaultCard } from '../../cards';
import { Bone } from './Bone';

// ── Pieces ────────────────────────────────────────────────────────────────────

// Level header row: avatar + title/badge/sub (+ progress on the right)
function LevelHeaderSkeleton({ withProgress = false }: { withProgress?: boolean }) {
    return (
        <div className="learn-level-header max-md:!flex-col max-md:!items-stretch max-md:!gap-4 max-sm:!p-4">
            <div className="learn-level-header-left max-sm:!gap-3">
                <Bone className="w-10 h-10" rounded="full" />
                <div className="learn-level-info min-w-0 gap-2">
                    <div className="learn-level-title-row max-sm:flex-wrap max-sm:!gap-2">
                        <Bone className="w-48 h-6" />
                        <Bone className="w-20 h-6" rounded="full" />
                    </div>
                    <Bone className="w-56 h-4" />
                </div>
            </div>
            {withProgress && (
                <div className="learn-level-progress-wrap max-md:!w-full">
                    <Bone className="w-40 h-2 max-md:!w-full max-md:flex-1" rounded="full" />
                    <Bone className="w-8 h-4" />
                </div>
            )}
        </div>
    );
}

// One lesson row (icon + title on the left, XP / time / button on the right)
function LessonRowSkeleton() {
    return (
        <DefaultCard className="p-0 mb-3 rounded-lg">
            <div className="learn-lesson max-md:!flex-col max-md:!items-stretch max-md:!gap-3 max-sm:!p-4">
                <div className="learn-lesson-left">
                    <Bone className="w-10 h-10" rounded="full" />
                    <div className="learn-lesson-info gap-2">
                        <Bone className="w-2/3 h-5" />
                        <Bone className="w-1/3 h-3.5" />
                    </div>
                </div>
                <div className="learn-lesson-right max-md:!justify-between max-md:!gap-3 max-sm:flex-wrap">
                    <Bone className="w-16 h-5" />
                    <Bone className="w-24 h-4" />
                    <Bone className="w-20 h-8" rounded="lg" />
                </div>
            </div>
        </DefaultCard>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────
export function LearnSkeleton() {
    return (
        <div className="learn-wrap" aria-busy="true" aria-live="polite">
            <span className="sr-only">Loading lessons</span>

            {/* ── Page Header ───────────────────────────────────────── */}
            {/* Static text — same as the real page, so only the data areas shimmer */}
            <div className="learn-header">
                <h1 className="learn-title max-sm:!text-xl">Learn — Your Path to Mastery</h1>
                <p className="learn-subtitle max-sm:!text-sm">Complete lessons, pass quizzes, and unlock the next level.</p>
            </div>

            {/* ── Path to Mastery Stepper ───────────────────────────── */}
            <DefaultCard className="rounded-2xl">
                <div className="learn-path-header pb-6 max-sm:flex-col max-sm:!items-start max-sm:gap-1">
                    <Bone className="w-44 h-5" />
                    <Bone className="w-40 h-3.5" />
                </div>
                <div className="learn-path-steps max-xl:!grid-cols-3 max-xl:!gap-4 max-sm:!grid-cols-1 max-sm:!gap-3">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <div key={i} className="learn-path-step learn-path-step--locked">
                            <div className="learn-path-step-top pb-3">
                                <Bone className="w-8 h-8" rounded="full" />
                                <Bone className="w-20 h-4" />
                            </div>
                            <Bone className="w-full h-1.5" rounded="full" />
                            <Bone className="w-24 h-3" />
                        </div>
                    ))}
                </div>
            </DefaultCard>

            {/* ── Open level: header + lesson list + test-out banner ─── */}
            <DefaultCard className="p-0">
                <div className="learn-level">
                    <LevelHeaderSkeleton withProgress />
                    <div className="learn-lessons p-6 max-sm:!p-3">
                        {Array.from({ length: 3 }).map((_, i) => (
                            <LessonRowSkeleton key={i} />
                        ))}
                        <div className="learn-testout rounded-lg max-md:!flex-col max-md:!items-stretch max-md:!gap-3">
                            <div className="learn-testout-left">
                                <Bone className="w-10 h-10 !bg-white/30" rounded="lg" />
                                <div className="flex flex-col gap-2 flex-1 min-w-0">
                                    <Bone className="w-56 max-w-full h-5 !bg-white/25" />
                                    <Bone className="w-full h-3.5 !bg-white/25" />
                                </div>
                            </div>
                            <Bone className="w-28 h-9 !bg-white/30 max-md:!w-full" rounded="lg" />
                        </div>
                    </div>
                </div>
            </DefaultCard>

            {/* ── Locked levels: header + preview topics ────────────── */}
            {Array.from({ length: 2 }).map((_, i) => (
                <DefaultCard key={i} className="p-0">
                    <div className="learn-level learn-level--locked">
                        <LevelHeaderSkeleton />
                        <div className="learn-preview max-sm:!p-4">
                            <Bone className="w-32 h-5 mb-3" />
                            <div className="learn-preview-grid max-sm:!grid-cols-1">
                                {Array.from({ length: 6 }).map((_, j) => (
                                    <div key={j} className="learn-preview-topic">
                                        <Bone className="w-4 h-4" />
                                        <Bone className="w-3/4 h-4" />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </DefaultCard>
            ))}
        </div>
    );
}
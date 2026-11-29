// src/app/components/skeletons/education/DashboardSkeleton.tsx
// Loading state for the Dashboard tab.
// Mirrors DashboardTab section by section and reuses the same db-* classes
// (and responsive classes), so spacing and breakpoints match the real page.

import { DefaultCard } from '../../cards';
import { Bone } from './Bone';

// ── Pieces ────────────────────────────────────────────────────────────────────

// Same shell as a lesson card (thumbnail + body) used in Recent Activity / Core lessons
function LessonCardSkeleton({ className = '', withActions = false }: { className?: string; withActions?: boolean }) {
    return (
        <DefaultCard className={`drop-shadow-sm p-0 ${className}`}>
            <Bone className="w-full h-40" rounded="none" />
            <div className="db-act-lesson-body">
                <Bone className="w-20 h-5" rounded="full" />
                <Bone className="w-3/4 h-5" />
                <div className="flex flex-col gap-2">
                    <Bone className="w-full h-3.5" />
                    <Bone className="w-5/6 h-3.5" />
                </div>
                {withActions ? (
                    <>
                        <div className="db-act-lesson-meta">
                            <Bone className="w-28 h-4" />
                            <Bone className="w-20 h-4" />
                        </div>
                        <Bone className="w-full h-3" rounded="full" />
                        <div className="db-act-lesson-footer">
                            <Bone className="w-24 h-3.5" />
                            <Bone className="w-14 h-4" />
                        </div>
                        <Bone className="w-full h-10" rounded="lg" />
                    </>
                ) : (
                    <div className="pt-6">
                        <div className="db-act-lesson-footer pt-2">
                            <Bone className="w-24 h-3.5" />
                            <Bone className="w-14 h-4" />
                        </div>
                    </div>
                )}
            </div>
        </DefaultCard>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────
export function DashboardSkeleton() {
    return (
        <div className="db-tab-content" aria-busy="true" aria-live="polite">
            <span className="sr-only">Loading dashboard</span>

            {/* ── XP Progress Bar ─────────────────────────────────────────── */}
            <div className="db-xp-bar-wrap max-sm:!px-4">
                <div className="db-xp-bar-header max-sm:flex-wrap max-sm:gap-1">
                    <Bone className="w-32 h-4 !bg-white/25" />
                    <Bone className="w-28 h-4 !bg-white/25" />
                </div>
                <Bone className="w-full h-3 !bg-white/25" rounded="full" />
                <Bone className="w-56 h-3.5 !bg-white/25" />
            </div>

            {/* ── Stat cards + Daily Challenge + Mr. Finley ───────────────── */}
            <div className="db-stats-row max-lg:!grid-cols-[minmax(0,1fr)]">
                <div className="db-top-grid max-lg:!grid-cols-1">
                    <div className="db-top-left min-w-0">

                        <div className="db-stats-left max-sm:!grid-cols-1">
                            {Array.from({ length: 3 }).map((_, i) => (
                                <div key={i} className="db-stat-card p-4 rounded-2xl relative overflow-hidden">
                                    <div className="flex flex-col gap-16">
                                        <div className="flex justify-start items-center gap-2">
                                            <Bone className="w-6 h-6" rounded="lg" />
                                            <Bone className="w-20 h-4" />
                                        </div>
                                        <div className="db-stat-info">
                                            <Bone className="w-24 h-10" />
                                            <Bone className="w-32 h-3.5 mt-1" />
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Daily Challenge */}
                        <div className="db-challenge max-xl:!flex-wrap max-sm:!flex-col max-sm:!items-stretch max-sm:!p-4">
                            <div className="db-challenge-left max-xl:!basis-full max-sm:!basis-auto">
                                <Bone className="w-10 h-10" rounded="lg" />
                                <div className="flex flex-col gap-2 flex-1">
                                    <Bone className="w-36 h-5" />
                                    <Bone className="w-44 h-3.5" />
                                    <Bone className="w-3/4 h-3.5" />
                                </div>
                            </div>
                            <div className="db-challenge-mid max-xl:!flex-1 max-sm:!justify-around">
                                <div className="flex flex-col items-center gap-2">
                                    <Bone className="w-16 h-3.5" />
                                    <Bone className="w-16 h-3" />
                                </div>
                                <div className="flex flex-col items-center gap-2">
                                    <Bone className="w-14 h-3.5" />
                                    <Bone className="w-14 h-3" />
                                </div>
                            </div>
                            <Bone className="w-40 h-10 max-sm:!w-full" rounded="lg" />
                        </div>
                    </div>

                    {/* Mr. Finley card */}
                    <div className="db-stat-card--finley rounded-2xl p-2 min-w-0">
                        <div className="db-finley-top">
                            <Bone className="w-10 h-10" rounded="full" />
                            <div className="db-finley-meta gap-2">
                                <Bone className="w-20 h-3.5" />
                                <Bone className="w-12 h-3" />
                            </div>
                            <Bone className="w-10 h-10" rounded="full" />
                        </div>
                        <div className="db-finley-wrap max-lg:!h-[200px] max-lg:mt-6 max-lg:mb-2">
                            <div className="db-finley-layer db-finley-layer--3" />
                            <div className="db-finley-layer db-finley-layer--2" />
                            <div className="db-finley-layer db-finley-layer--1">
                                <Bone className="w-10/12 h-6 !bg-white/25" />
                                <div className="flex flex-col gap-2">
                                    <Bone className="w-full h-3.5 !bg-white/25" />
                                    <Bone className="w-2/3 h-3.5 !bg-white/25" />
                                </div>
                                <Bone className="w-full h-9 mt-auto !bg-white/30" rounded="full" />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Recent Activity ──────────────────────────────────────────── */}
            <div className="db-activity-section">
                <div className="py-3">
                    <Bone className="w-56 h-7" />
                </div>
                <div className="db-activity-grid max-lg:!grid-cols-2 max-sm:!grid-cols-1">

                    {/* Lesson in progress */}
                    <LessonCardSkeleton withActions />

                    {/* Earned badges */}
                    <DefaultCard>
                        <div className="db-card-header">
                            <Bone className="w-28 h-5" />
                            <Bone className="w-20 h-6" rounded="full" />
                        </div>
                        <ul className="db-badges-list">
                            {Array.from({ length: 4 }).map((_, i) => (
                                <li key={i} className="db-badge-item">
                                    <Bone className="w-10 h-10" rounded="lg" />
                                    <div className="db-badge-info gap-2">
                                        <Bone className="w-3/4 h-3.5" />
                                        <Bone className="w-1/2 h-3" />
                                    </div>
                                    <Bone className="w-5 h-5" rounded="full" />
                                </li>
                            ))}
                        </ul>
                    </DefaultCard>

                    {/* Leaderboard */}
                    <DefaultCard>
                        <div className="db-card-header">
                            <Bone className="w-28 h-5" />
                            <Bone className="w-16 h-6" rounded="full" />
                        </div>
                        <ul className="db-lb-list">
                            {Array.from({ length: 5 }).map((_, i) => (
                                <li key={i} className="db-lb-item">
                                    <Bone className="w-7 h-7" rounded="full" />
                                    <Bone className="w-8 h-8" rounded="full" />
                                    <div className="db-lb-info gap-2">
                                        <Bone className="w-3/4 h-3.5" />
                                        <Bone className="w-1/2 h-3" />
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </DefaultCard>
                </div>
            </div>

            {/* ── Core Lessons ─────────────────────────────────────────────── */}
            <div className="db-activity-section">
                <div className="py-3">
                    <Bone className="w-40 h-7" />
                </div>
                <div className="db-filters">
                    {Array.from({ length: 5 }).map((_, i) => (
                        <Bone key={i} className="w-20 h-8" />
                    ))}
                </div>
            </div>
            <div className="db-act-lessons-grid max-lg:!grid-cols-2 max-sm:!grid-cols-1">
                {Array.from({ length: 6 }).map((_, i) => (
                    <LessonCardSkeleton key={i} className={i >= 3 ? 'max-sm:hidden' : ''} />
                ))}
            </div>
        </div>
    );
}
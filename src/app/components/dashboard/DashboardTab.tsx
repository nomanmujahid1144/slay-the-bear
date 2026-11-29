'use client'

// src/app/components/dashboard/DashboardTab.tsx
// Dashboard Tab — matches Figma design pixel-perfect
// Sections: XP Bar, Stats, Daily Challenge, Recent Activity, Core Lessons

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRightUpIcon, BrozeCrownIcon, CardMaskLinesIcon, CircleTickIcon, ClockIcon, DailyChallangeIcon, GlobalRankIcon, GoldCrownIcon, GoldMedalIcon, LockIcon, MrFinleyIcon, SilverCrownIcon, StreakIcon, TotalXPIcon, XPIcon } from '../icons';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import Image, { StaticImageData } from 'next/image';
import { DefaultCard } from '../cards';
import { DashboardSkeleton } from '../skeletons';
import { educationService } from '@/services/education.service';
import { toast } from '@/utils/toast';
import type {
    EducationLevel,
    EducationModule,
    EducationProgress,
    EducationBadge,
    Leaderboard,
    DailyChallenge,
} from '@/types/education';

// ICONS
import MoneyBarIcon from '../../../../public/assets/img/dashboard/money-bag.png';
import FireIcon from '../../../../public/assets/img/dashboard/fire.png';
import DirectHitIcon from '../../../../public/assets/img/dashboard/direct-hit.png';
import LockedIcon from '../../../../public/assets/img/dashboard/locked.png';

// ── Types ──────────────────────────────────────────────────────────────────────

type LessonFilter = 'all' | 'beginner' | 'intermediate' | 'advanced' | 'master';

interface Badge {
    id: string;
    label: string;
    date: string;
    earned: boolean;
    icon: StaticImageData;
}

interface LeaderboardEntry {
    rank: number;
    name: string;
    xp: number;
    picture: string | null;
    isYou?: boolean;
}

// One card in the "Core lessons" grid (a module, or a locked level placeholder)
interface Lesson {
    id: string;
    title: string;
    description: string;
    level: string;          // level slug — used by the filter tabs
    levelTitle: string;     // shown on the card tag
    progress: number;
    xp: number;
    showXp: boolean;
    locked: boolean;
    footerLabel: string;
}

// Module shown in "Your Recent Activity"
interface ResumeModule {
    levelSlug: string;
    levelTitle: string;
    module: EducationModule;
    mode: 'resume' | 'review';
}

interface DashboardData {
    progress: EducationProgress | null;
    levels: EducationLevel[];
    leaderboard: Leaderboard | null;
    badges: EducationBadge[];
    challenge: DailyChallenge | null;
    modulesByLevel: Record<string, EducationModule[]>;
}

// ── Static lookups ────────────────────────────────────────────────────────────

// Earned badge → existing icon assets
const BADGE_ICONS: Record<string, StaticImageData> = {
    first_lesson: MoneyBarIcon,
    '7_day_streak': FireIcon,
    '30_day_streak': FireIcon,
    quiz_master: DirectHitIcon,
    beginner_complete: DirectHitIcon,
    intermediate_complete: DirectHitIcon,
    xp_1000: MoneyBarIcon,
    xp_5000: MoneyBarIcon,
};

const MAX_BADGES_SHOWN = 4;
const LEADERBOARD_SIZE = 5;

// ── Helpers ───────────────────────────────────────────────────────────────────

const byOrder = <T extends { order: number }>(items: T[] | undefined): T[] =>
    [...(items ?? [])].sort((a, b) => a.order - b.order);

// The server never fills `isCompleted` on modules — finished = all lessons done
const isModuleDone = (m: EducationModule) =>
    m.isCompleted || (m.totalLessons > 0 && m.completedLessons >= m.totalLessons);

// The server only resets the streak on the next lesson, so a streak whose last
// active day is older than yesterday (UTC, same rule as the server) shows as 0
const getActiveStreak = (streak: number, lastActiveDate: string | null): number => {
    if (!lastActiveDate) return 0;
    const today = new Date().toISOString().split('T')[0];
    const diffDays = Math.floor(
        (new Date(today).getTime() - new Date(lastActiveDate).getTime()) / 86400000
    );
    return diffDays <= 1 ? streak : 0;
};

// Daily challenges are keyed by UTC date on the server → resets at 00:00 UTC
const secondsUntilUtcReset = (): number => {
    const now = new Date();
    const next = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + 1);
    return Math.max(0, Math.floor((next - now.getTime()) / 1000));
};

const formatCountdown = (total: number): string => {
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const sec = total % 60;
    return [h, m, sec].map((n) => String(n).padStart(2, '0')).join(':');
};

const formatShortDate = (iso: string | null): string =>
    iso ? new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : '';

// Earned badges first (newest first), then the locked ones
function buildBadges(apiBadges: EducationBadge[]): Badge[] {
    const earned = apiBadges
        .filter((b) => b.isEarned)
        .sort((a, b) => new Date(b.earnedAt ?? 0).getTime() - new Date(a.earnedAt ?? 0).getTime());
    const locked = apiBadges.filter((b) => !b.isEarned);

    return [...earned, ...locked].slice(0, MAX_BADGES_SHOWN).map((b) => ({
        id: b.slug,
        label: b.name,
        date: b.isEarned ? `Earned ${formatShortDate(b.earnedAt)}` : 'Locked',
        earned: b.isEarned,
        icon: b.isEarned ? (BADGE_ICONS[b.slug] ?? MoneyBarIcon) : LockedIcon,
    }));
}

function buildLeaderboard(data: Leaderboard | null): LeaderboardEntry[] {
    return (data?.leaderboard ?? []).map((e) => ({
        rank: e.rank,
        name: `${e.firstName} ${e.lastName ? `${e.lastName.charAt(0)}.` : ''}`.trim(),
        xp: e.totalXp,
        picture: e.picture,
        isYou: e.isCurrentUser,
    }));
}

// Same display rules as the Learn page: done → in progress → locked (display only)
function buildLessonCards(
    levels: EducationLevel[],
    modulesByLevel: Record<string, EducationModule[]>
): Lesson[] {
    return levels.flatMap((level): Lesson[] => {
        const modules = modulesByLevel[level.slug];
        const open = level.isUnlocked && level.isActive;

        // Locked / inactive levels cannot list their modules (API answers 403)
        if (!open) {
            return [{
                id: level.id,
                title: level.title,
                description: level.description ?? '',
                level: level.slug,
                levelTitle: level.title,
                progress: 0,
                xp: 0,
                showXp: false,
                locked: true,
                footerLabel: level.isActive ? 'Locked' : 'Coming soon',
            }];
        }
        if (!modules) return [];

        const firstOpen = modules.findIndex((m) => !isModuleDone(m) && m.totalLessons > 0);

        return modules.map((m, index) => {
            const hasContent = m.totalLessons > 0;
            const done = isModuleDone(m);
            const locked = !hasContent || (!done && index !== firstOpen);

            return {
                id: m.id,
                title: m.title,
                description: m.description ?? '',
                level: level.slug,
                levelTitle: level.title,
                progress: done ? 100 : m.completionPercent,
                xp: m.xpReward,
                showXp: true,
                locked,
                footerLabel: !hasContent
                    ? 'Coming soon'
                    : m.completionPercent > 0 || done
                        ? `${done ? 100 : m.completionPercent}% complete`
                        : `${m.totalLessons} lessons`,
            };
        });
    });
}

// First unfinished module (lowest level first); if everything is done, the first module to review
function findResumeModule(
    levels: EducationLevel[],
    modulesByLevel: Record<string, EducationModule[]>
): ResumeModule | null {
    const openLevels = levels.filter((l) => l.isUnlocked && l.isActive);

    for (const level of openLevels) {
        const module = (modulesByLevel[level.slug] ?? []).find((m) => m.totalLessons > 0 && !isModuleDone(m));
        if (module) return { levelSlug: level.slug, levelTitle: level.title, module, mode: 'resume' };
    }
    for (const level of openLevels) {
        const module = (modulesByLevel[level.slug] ?? []).find((m) => m.totalLessons > 0);
        if (module) return { levelSlug: level.slug, levelTitle: level.title, module, mode: 'review' };
    }
    return null;
}

// Server's "continue learning" result → the module object the card already renders
function pickResumeFromServer(
    progress: EducationProgress | null,
    modulesByLevel: Record<string, EducationModule[]>
): ResumeModule | null {
    const target = progress?.continueLearning;
    if (!target) return null;

    const module = (modulesByLevel[target.levelSlug] ?? []).find((m) => m.slug === target.module.slug);
    if (!module) return null;

    return { levelSlug: target.levelSlug, levelTitle: target.levelTitle, module, mode: target.mode };
}

const FILTER_TABS: { id: LessonFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'beginner', label: 'Beginner' },
    { id: 'intermediate', label: 'Intermediate' },
    { id: 'advanced', label: 'Advanced' },
    { id: 'master', label: 'Master' },
];

// ── Rank medal helper ─────────────────────────────────────────────────────────
function RankMedal({ rank }: { rank: number }) {
    if (rank === 1) return <GoldCrownIcon size={28} />;
    if (rank === 2) return <SilverCrownIcon size={28} />;
    if (rank === 3) return <BrozeCrownIcon size={28} />;
    return <span className="db-lb-rank-num">{rank}</span>;
}

// ── Level badge helper ────────────────────────────────────────────────────────
function LevelBadge({ level }: { level: Exclude<LessonFilter, 'all'> }) {
    return (
        <span className={`db-act-lesson-badge db-act-lesson-badge--${level}`}>
            {level.toUpperCase()}
        </span>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────
export const DashboardTab = () => {
    const router = useRouter();

    const [activeFilter, setActiveFilter] = useState<LessonFilter>('all');
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState<DashboardData | null>(null);
    const [resuming, setResuming] = useState(false);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const lastSeconds = useRef(0);

    // ── Data fetching ─────────────────────────────────────────────────────────

    const loadDashboard = async () => {
        try {
            // First call alone: it creates the user's progress row, so the
            // calls below (rank, levels, challenge) never race on a new user
            const progress = await educationService.getProgress().then((r) => r.data.data ?? null);

            const [levelsRes, leaderboard, badges, challenge] = await Promise.all([
                educationService.getLevels().then((r) => r.data.data ?? []).catch(() => [] as EducationLevel[]),
                educationService.getLeaderboard(LEADERBOARD_SIZE).then((r) => r.data.data ?? null).catch(() => null),
                educationService.getBadges().then((r) => r.data.data ?? []).catch(() => [] as EducationBadge[]),
                educationService.getDailyChallenge().then((r) => r.data.data ?? null).catch(() => null),
            ]);
            const levels = byOrder(levelsRes);

            // Locked levels return 403, so only unlocked + active levels are fetched
            const modulesByLevel: Record<string, EducationModule[]> = {};
            await Promise.all(
                levels
                    .filter((l) => l.isUnlocked && l.isActive)
                    .map(async (l) => {
                        try {
                            const { data: modulesData } = await educationService.getModules(l.slug);
                            modulesByLevel[l.slug] = byOrder(modulesData.data);
                        } catch {
                            // leave this level out
                        }
                    })
            );

            setData({ progress, levels, leaderboard, badges, challenge, modulesByLevel });
        } catch {
            setData(null);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadDashboard();
    }, []);

    // Countdown to the daily challenge reset (00:00 UTC) — refreshes the page data when it rolls over
    useEffect(() => {
        const tick = () => {
            const left = secondsUntilUtcReset();
            if (left > lastSeconds.current && lastSeconds.current !== 0) loadDashboard();
            lastSeconds.current = left;
            setSecondsLeft(left);
        };
        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, []);

    // ── Handlers ──────────────────────────────────────────────────────────────

    // Opens the daily quiz (starts the next attempt, or resumes the unfinished one)
    const handleStartChallenge = () => {
        if (!data?.challenge || data.challenge.completed) return;
        router.push('/dashboard/quiz/daily?type=daily');
    };

    // Resume / Review → first unfinished lesson of the module (same as the Learn page)
    const handleResume = async (target: ResumeModule) => {
        setResuming(true);
        try {
            const { data: lessonsData } = await educationService.getLessons(target.module.slug);
            const lessons = byOrder(lessonsData.data);
            const lesson = target.mode === 'resume'
                ? lessons.find((l) => !l.isCompleted) ?? lessons[0]
                : lessons[0];

            if (!lesson) {
                toast.info('No lessons available in this module yet.');
                return;
            }
            router.push(`/dashboard/lesson/${lesson.slug}?module=${target.module.slug}&level=${target.levelSlug}`);
        } catch {
            // handled by errorHandler
        } finally {
            setResuming(false);
        }
    };

    // ── Loading ───────────────────────────────────────────────────────────────

    if (loading) {
        return <DashboardSkeleton />;
    }

    // ── Derived values ────────────────────────────────────────────────────────

    const progress = data?.progress ?? null;
    const levels = data?.levels ?? [];
    const challenge = data?.challenge ?? null;
    // All 3 attempts used and none unfinished → locked until the UTC reset
    const noAttemptsLeft = !!challenge && !challenge.completed && challenge.attemptsRemaining === 0 && !challenge.hasInProgressAttempt;
    const modulesByLevel = data?.modulesByLevel ?? {};

    const totalXp = progress?.totalXp ?? 0;
    const currentLevel = levels.find((l) => l.isCurrent) ?? levels.find((l) => l.isUnlocked) ?? levels[0];
    const nextLevel = currentLevel
        ? levels.find((l) => l.order === currentLevel.order + 1 && l.isActive)
        : undefined;

    const remainingXp = nextLevel ? Math.max(0, nextLevel.xpRequired - totalXp) : 0;
    const xpPercent = nextLevel && nextLevel.xpRequired > 0
        ? Math.min(100, Math.round((totalXp / nextLevel.xpRequired) * 100))
        : 100;

    // XP thresholds are informational — a level only unlocks by passing its level quiz
    const xpSubText = !nextLevel
        ? "You've reached the highest level"
        : nextLevel.isUnlocked
            ? `Level ${nextLevel.order} unlocked`
            : remainingXp > 0
                ? `${remainingXp.toLocaleString()} XP needed to reach Level ${nextLevel.order}`
                : `Pass the ${currentLevel.title} level quiz to unlock Level ${nextLevel.order}`;

    const userRank = data?.leaderboard?.userRank;

    const stats = [
        {
            id: '1',
            icon: <StreakIcon size={24} />,
            bgClass: 'bg-streak',
            label: 'Streak',
            value: String(getActiveStreak(progress?.streak ?? 0, progress?.lastActiveDate ?? null)),
            sub: 'Day streak',
        },
        {
            id: '2',
            icon: <TotalXPIcon size={24} />,
            bgClass: 'bg-xp',
            label: 'Total XP',
            value: totalXp.toLocaleString(),
            sub: 'Experience points',
        },
        {
            id: '3',
            icon: <GlobalRankIcon size={24} />,
            bgClass: 'bg-rank',
            label: 'Global Rank',
            value: userRank ? `#${userRank}` : '—',
            sub: 'Leaderboard',
        },
    ];

    const badges = buildBadges(data?.badges ?? []);
    const earnedBadgesCount = (data?.badges ?? []).filter((b) => b.isEarned).length;
    const leaderboard = buildLeaderboard(data?.leaderboard ?? null);
    const lessonCards = buildLessonCards(levels, modulesByLevel);
    // The server decides where to continue; the local rule is only a fallback
    const resume = pickResumeFromServer(data?.progress ?? null, modulesByLevel)
        ?? findResumeModule(levels, modulesByLevel);

    const filteredLessons = activeFilter === 'all'
        ? lessonCards
        : lessonCards.filter((l) => l.level === activeFilter);

    return (
        <div className="db-tab-content">

            {/* ── XP Progress Bar ─────────────────────────────────────────── */}
            <div className="db-xp-bar-wrap max-sm:!px-4">
                <div className="db-xp-bar-header max-sm:flex-wrap max-sm:gap-1">
                    <span className="db-xp-bar-level text-md font-medium flex justify-center items-center gap-2">
                        <GoldMedalIcon size={14} />
                        Level {currentLevel?.order ?? 1}
                        {nextLevel && (
                            <>
                                {' '}<FontAwesomeIcon icon={['fas', 'arrow-right']} size='xs' /> Level {nextLevel.order}
                            </>
                        )}
                    </span>
                    <div className="db-xp-bar-count text-sm">
                        <span className='db-xp-bar-count-gold'>
                            {totalXp.toLocaleString()} {" "}
                        </span>
                        / {(nextLevel ? nextLevel.xpRequired : totalXp).toLocaleString()} XP
                    </div>
                </div>
                <progress className="db-xp-bar bg-white h-3" value={xpPercent} max={100} />
                <p className="db-xp-bar-sub text-sm font-normal">{xpSubText}</p>
            </div>

            {/* ── Stat Cards Row ───────────────────────────────────────────── */}
            <div className="db-stats-row max-lg:!grid-cols-[minmax(0,1fr)]">
                <div className="db-top-grid max-lg:!grid-cols-1">
                    <div className="db-top-left min-w-0">
                        <div className="db-stats-left max-sm:!grid-cols-1">
                            {stats.map((stat) => (
                                <div key={stat.id} className="db-stat-card p-4 rounded-2xl relative overflow-hidden">
                                    <div className='flex flex-col gap-16'>
                                        <div className='flex justify-start items-center gap-2'>
                                            <div className={`${stat.bgClass} rounded-lg`}>
                                                {stat.icon}
                                            </div>
                                            <span className="db-stat-label text-base font-semibold text-black">
                                                {stat.label}
                                            </span>
                                        </div>
                                        <div className="db-stat-info">
                                            <span className="db-stat-value lg:max-xl:!text-[28px] max-sm:!text-[32px]">{stat.value}</span>
                                            <span className="db-stat-sub">{stat.sub}</span>
                                        </div>
                                    </div>
                                    <div className='absolute -top-1 right-0 object-cover'>
                                        <CardMaskLinesIcon size={200} />
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* ── Daily Challenge ──────────────────────────────────────────── */}
                        <div className="db-challenge max-xl:!flex-wrap max-sm:!flex-col max-sm:!items-stretch max-sm:!p-4">
                            <div className="db-challenge-left max-xl:!basis-full max-sm:!basis-auto">
                                <span className="db-challenge-icon">
                                    <DailyChallangeIcon size={20} />
                                </span>
                                <div className='flex flex-col gap-1'>
                                    <p className="db-challenge-title text-xl font-semibold">Daily Challenge</p>
                                    <p className="db-challenge-name text-sm font-semibold">{challenge?.title ?? ''}</p>
                                    <p className="db-challenge-hint text-sm ">{challenge?.description ?? ''}</p>
                                </div>
                            </div>
                            <div className="db-challenge-mid max-xl:!flex-1 max-sm:!justify-around">
                                <div className='flex flex-col justify-center items-center gap-1'>
                                    <p className="db-challenge-meta-label text-sm flex justify-center items-center gap-1">
                                        <ClockIcon size={12} className='bg-primary' />
                                        Resets in
                                    </p>
                                    <p className="db-challenge-timer text-xs font-medium">{formatCountdown(secondsLeft)}</p>
                                </div>
                                <div className=' flex flex-col justify-center items-center gap-1'>
                                    <p className="db-challenge-meta-label text-sm">Reward</p>
                                    <p className="db-challenge-reward text-xs font-medium flex justify-center items-center gap-1">
                                        <XPIcon size={17} />
                                        +{challenge?.xpReward ?? 0} XP
                                    </p>
                                </div>
                            </div>
                            <button
                                className="db-challenge-btn rounded-lg text-sm font-medium max-sm:!w-full"
                                onClick={handleStartChallenge}
                                disabled={!challenge || challenge.completed || noAttemptsLeft}
                            >
                                {challenge?.completed
                                    ? 'Completed'
                                    : noAttemptsLeft
                                        ? 'No Attempts Left'
                                        : challenge?.hasInProgressAttempt ? 'Resume Challenge' : 'Start Challenge'}
                            </button>
                        </div>
                    </div>
                    <div className="db-stat-card--finley rounded-2xl p-2 min-w-0">
                        <div className="db-finley-top">
                            <div className="db-finley-avatar-wrap">
                                <Image
                                    src="/assets/img/profile_online.png"
                                    alt="Mr. Finley"
                                    className="db-finley-avatar"
                                    width={40}
                                    height={40}
                                />
                                <span className="db-finley-dot" />
                            </div>
                            <div className="db-finley-meta">
                                <span className="db-finley-name text-sm font-semibold">Mr. Finley</span>
                                <span className="db-finley-status">Online</span>
                            </div>
                            <span className="db-finley-arrow rounded-full h-10 w-10 flex justify-center items-center">
                                <ArrowRightUpIcon size={10} />
                            </span>
                        </div>
                        {/* <div className="db-finley-body">
                            <p className="db-finley-quote">
                                S&P 500 averages 10% yearly; consistency wins.
                            </p>
                            <button className="db-finley-btn">💬 Ask Mr. Finley</button>
                        </div> */}
                        {/* Mr. Finley — 3 layer card */}
                        <div className="db-finley-wrap max-lg:!h-[200px] max-lg:mt-6 max-lg:mb-2">
                            <div className="db-finley-layer db-finley-layer--3" />
                            <div className="db-finley-layer db-finley-layer--2" />
                            <div className="db-finley-layer db-finley-layer--1">
                                <h3 className="db-finley-chat-title w-10/12">Chat with Mr. Finley</h3>
                                <p className="db-finley-chat-desc">S&P 500 averages 10% yearly; consistency wins.</p>
                                <button className="db-finley-chat-btn" onClick={() => router.push('/dashboard/mrfinley')}>
                                    <MrFinleyIcon size={18} />
                                    Ask Mr. Finley
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* ── Recent Activity ──────────────────────────────────────────── */}
            <div className='db-activity-section'>
                <h2 className="db-section-title py-3 max-sm:!text-xl">Your Recent Activity</h2>

                <div className="db-activity-grid max-lg:!grid-cols-2 max-sm:!grid-cols-1">

                    {/* Lesson in progress */}
                    {resume && (
                    <DefaultCard className='drop-shadow-sm p-0'>
                        <div className="db-act-lesson-thumb">
                            {/* <div className="db-act-lesson-img" /> */}
                            <div className='relative w-full h-full'>
                                <Image
                                    src={'/assets/img/dashboard/recent-activity.png'}
                                    alt='no recent photo'
                                    fill
                                    className='object-cover'
                                />
                            </div>
                        </div>
                        <div className="db-act-lesson-body">
                            <span className="db-act-lesson-tag">{resume.levelTitle.toUpperCase()}</span>
                            <h3 className="db-act-lesson-title">{resume.module.title}</h3>
                            <p className="db-act-lesson-desc">
                                {resume.module.description ?? ''}
                            </p>
                            <div className="db-act-lesson-meta">
                                <span className="db-act-lesson-continue">Continue Learning</span>
                                <span className="db-act-lesson-num">
                                    Lesson {Math.min(resume.module.completedLessons + 1, resume.module.totalLessons)} of {resume.module.totalLessons}
                                </span>
                            </div>
                            <div className="db-act-lesson-bar">
                                <div className="db-act-lesson-bar-fill" style={{ width: `${resume.module.completionPercent}%` }} />
                            </div>
                            <div className="db-act-lesson-footer">
                                <span className="db-act-lesson-pct">{resume.module.completionPercent}% complete</span>
                                <span className="db-act-lesson-xp">+{resume.module.xpReward} XP</span>
                            </div>
                            <button
                                className="db-act-lesson-btn flex justify-center items-center gap-2"
                                onClick={() => handleResume(resume)}
                                disabled={resuming}
                            >
                                {resume.mode === 'review'
                                    ? 'Review Lesson'
                                    : resume.module.completedLessons === 0 ? 'Start Lesson' : 'Resume Lesson'}
                                <FontAwesomeIcon icon={['fas', 'arrow-right']} size='xs' />
                            </button>
                        </div>
                    </DefaultCard>
                    )}

                    {/* Earned Badges */}
                    <DefaultCard>
                        <div className="db-card-header">
                            <h3 className="db-card-title">Earned Badges</h3>
                            <span className="db-card-subtitle">{earnedBadgesCount}/{(data?.badges ?? []).length} earned</span>
                        </div>
                        <ul className="db-badges-list">
                            {badges.map((badge) => (
                                <li key={badge.id} className={`db-badge-item ${!badge.earned ? 'db-badge-item--locked' : ''}`}>
                                    <span className="db-badge-icon">
                                        <Image
                                            src={badge.icon}
                                            width={20}
                                            height={20}
                                            alt='no icon'
                                        />
                                    </span>
                                    <div className="db-badge-info">
                                        <span className="db-badge-label">{badge.label}</span>
                                        <span className="db-badge-date">{badge.date}</span>
                                    </div>
                                    <span >
                                        {badge.earned ? <CircleTickIcon size={20} /> : <LockIcon size={16} />}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </DefaultCard>

                    {/* Leaderboard */}
                    <DefaultCard>
                        <div className="db-card-header">
                            <h3 className="db-card-title">Leaderboard</h3>
                            <span className="db-card-subtitle">🏆 Top 5</span>
                        </div>
                        <ul className="db-lb-list">
                            {leaderboard.map((entry) => (
                                <li key={entry.rank} className={`db-lb-item ${entry.isYou ? 'db-lb-item--you' : ''}`}>
                                    <RankMedal rank={entry.rank} />
                                    <Image
                                        src={entry.picture || '/assets/img/default/defaultUserMaleTmp.png'}
                                        alt={entry.name}
                                        className="db-lb-avatar"
                                        width={40}
                                        height={40}
                                        unoptimized={!!entry.picture}
                                    />
                                    <div className="db-lb-info">
                                        <span className="db-lb-name">{entry.name}</span>
                                        <span className="db-lb-xp">{entry.xp.toLocaleString()} XP</span>
                                    </div>
                                    {entry.isYou && <span className="db-lb-you">YOU</span>}
                                </li>
                            ))}
                        </ul>
                    </DefaultCard>
                </div>
            </div>

            <div className='db-activity-section'>
                {/* ── Core Lessons ─────────────────────────────────────────────── */}
                <h2 className="db-section-title py-3 max-sm:!text-xl">Core lessons</h2>

                {/* Filter tabs */}
                <div className="db-filters">
                    {FILTER_TABS.map((f) => (
                        <button
                            key={f.id}
                            type="button"
                            onClick={() => setActiveFilter(f.id)}
                            className={`db-filter-btn ${activeFilter === f.id ? 'db-filter-btn--active' : ''}`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>
            {/* Lessons grid */}
            <div className="db-act-lessons-grid max-lg:!grid-cols-2 max-sm:!grid-cols-1">
                {filteredLessons.map((lesson) => (
                    <DefaultCard key={lesson.id} className={`drop-shadow-sm p-0`}>
                        <div className="db-act-lesson-thumb">
                            {/* <div className="db-act-lesson-img" /> */}
                            <div className='relative w-full h-full'>
                                <Image
                                    src={'/assets/img/dashboard/recent-activity.png'}
                                    alt='no recent photo'
                                    fill
                                    className='object-cover'
                                />
                            </div>
                        </div>
                        <div className="db-act-lesson-body">
                            {lesson.locked && <div className="db-act-lesson-card-lock">
                                <LockIcon size={20} className='text-black' />
                            </div>}
                            {/* db-act-lesson-badge--${lesson.level} */}
                            <span className={`db-act-lesson-tag`}>{lesson.levelTitle.toUpperCase()}</span>
                            <h3 className="db-act-lesson-title">{lesson.title}</h3>
                            <p className="db-act-lesson-desc">{lesson.description}</p>
                            <div className='pt-6'>
                                {lesson.progress > 0 && (
                                    <div className="db-act-lesson-bar">
                                        <div className="db-act-lesson-bar-fill" style={{ width: `${lesson.progress}%` }} />
                                    </div>
                                )}
                                <div className="db-act-lesson-footer pt-2">
                                    <span className="db-act-lesson-pct">{lesson.footerLabel}</span>
                                    {lesson.showXp && <span className="db-act-lesson-xp">+{lesson.xp} XP</span>}
                                </div>
                            </div>
                        </div>
                    </DefaultCard>
                ))}
            </div>

        </div>
    );
};
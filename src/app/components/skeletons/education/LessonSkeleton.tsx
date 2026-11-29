// src/app/components/skeletons/education/LessonSkeleton.tsx
// Loading state for the lesson reader card.
// Mirrors the lesson page card (title + meta, progress row, article, prev/next buttons)
// and reuses the same lesson-* classes. The "Back to Learn" link stays in the page.

import { DefaultCard } from '../../cards';
import { Bone } from './Bone';

// A paragraph: a few full lines and a shorter last line
function ParagraphSkeleton({ lines = 4 }: { lines?: number }) {
    return (
        <div className="flex flex-col gap-2.5">
            {Array.from({ length: lines }).map((_, i) => (
                <Bone key={i} className={`h-3.5 ${i === lines - 1 ? 'w-2/3' : 'w-full'}`} />
            ))}
        </div>
    );
}

export function LessonSkeleton() {
    return (
        <DefaultCard className="lesson-card p-0">
            <span className="sr-only" aria-live="polite">Loading lesson</span>

            <div className="!p-5" aria-busy="true">
                {/* Title + meta */}
                <div className="lesson-card-header !pb-5">
                    <div>
                        <Bone className="w-2/3 max-w-md h-7" />
                        <div className="flex flex-wrap items-center gap-2 pt-3">
                            <Bone className="w-28 h-4" />
                            <Bone className="w-1 h-1" rounded="full" />
                            <Bone className="w-24 h-4" />
                            <Bone className="w-1 h-1" rounded="full" />
                            <Bone className="w-20 h-4" />
                        </div>
                    </div>
                </div>

                {/* Progress row */}
                <div className="lesson-progress-row">
                    <div className="flex justify-between items-center">
                        <Bone className="w-24 h-4" />
                        <Bone className="w-16 h-4" />
                    </div>
                    <Bone className="w-full h-2" rounded="full" />
                </div>
            </div>

            <hr className="lesson-divider" />

            {/* Article */}
            <div className="lesson-content !p-5">
                <Bone className="w-1/2 h-5" />
                <ParagraphSkeleton lines={4} />
                <Bone className="w-2/5 h-4 mt-2" />
                <ParagraphSkeleton lines={3} />
                <Bone className="w-1/2 h-5 mt-2" />
                <ParagraphSkeleton lines={4} />
            </div>

            <hr className="lesson-divider" />

            {/* Prev / Next */}
            <div className="lesson-nav !p-5 max-sm:!gap-2">
                <Bone className="w-40 h-11 max-sm:w-32" rounded="lg" />
                <Bone className="w-36 h-11 max-sm:w-28" rounded="lg" />
            </div>
        </DefaultCard>
    );
}
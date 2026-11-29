// src/app/components/skeletons/education/QuizStartSkeleton.tsx
// Loading state for the quiz start card (module, level and daily quizzes).
// Mirrors the real card (icon, title, 3 stat boxes, Start button) and reuses
// the same quiz-start-* classes. The "Back" link stays in the page.

import { DefaultCard } from '../../cards';
import { Bone } from './Bone';

export function QuizStartSkeleton() {
    return (
        <DefaultCard className="quiz-start-card p-8 max-sm:!p-5">
            <span className="sr-only" aria-live="polite">Loading quiz</span>

            {/* Icon + title */}
            <Bone className="w-[54px] h-[54px]" rounded="full" />
            <Bone className="w-3/4 h-7" />

            {/* Questions / To Pass / Attempts */}
            <div className="quiz-start-stats pt-2 pb-12" aria-busy="true">
                {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="quiz-start-stat max-sm:!p-2">
                        <Bone className="w-8 h-6" />
                        <Bone className="w-full max-w-[64px] h-3.5" />
                    </div>
                ))}
            </div>

            {/* Start button */}
            <Bone className="w-full h-[52px]" rounded="lg" />
        </DefaultCard>
    );
}
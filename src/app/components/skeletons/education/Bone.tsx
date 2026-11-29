// src/app/components/skeletons/education/Bone.tsx
// Skeleton block for the education pages (Dashboard, Learn, Lesson, Quiz).
// Uses the shared base Skeleton, but takes its colour from the site theme
// (--tg-gray switches in dark mode) so it matches the page in both themes.

import { Skeleton } from '../base/Skeleton';

interface BoneProps {
    className?: string;
    rounded?: 'none' | 'sm' | 'md' | 'lg' | 'full';
}

export function Bone({ className = '', rounded = 'md' }: BoneProps) {
    return (
        <Skeleton
            rounded={rounded}
            className={`!bg-[var(--tg-gray)] shrink-0 ${className}`}
        />
    );
}
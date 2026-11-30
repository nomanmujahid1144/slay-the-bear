// src/app/components/skeletons/education/FinleyReplySkeleton.tsx
// Shown in the chat while Mr. Finley is thinking (before the first word arrives).
// Uses the same row + bubble classes as a real AI message so it takes the same place.

import { Bone } from './Bone';

export function FinleyReplySkeleton() {
    return (
        <div>
            <div className="finley-msg-row finley-msg-row--ai">
                <div
                    className="finley-msg-bubble finley-msg-bubble--ai max-sm:!max-w-[88%]"
                    aria-busy="true"
                >
                    <span className="sr-only" aria-live="polite">Mr. Finley is typing</span>
                    <div className="flex flex-col gap-2.5 w-[min(360px,55vw)]">
                        <Bone className="h-3.5 w-full" />
                        <Bone className="h-3.5 w-5/6" />
                        <Bone className="h-3.5 w-2/3" />
                    </div>
                </div>
            </div>
        </div>
    );
}
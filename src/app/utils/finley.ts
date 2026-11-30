// src/app/utils/finley.ts

// Mr. Finley's replies are plain chat bubbles — turn common markdown into clean text
export const formatFinleyText = (text: string): string =>
    text
        .replace(/\*\*(.+?)\*\*/g, '$1')        // **bold**
        .replace(/^#{1,6}\s+/gm, '')            // # headings
        .replace(/^\s*[*-]\s+/gm, '• ')         // - / * bullets
        .trim();

// "09:40"
export const formatChatTime = (date: Date = new Date()): string =>
    date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export const getGreetingPart = (date: Date = new Date()): 'Morning' | 'Afternoon' | 'Evening' => {
    const hour = date.getHours();
    if (hour < 12) return 'Morning';
    if (hour < 17) return 'Afternoon';
    return 'Evening';
};

// Reveals streamed text a few characters at a time so the reply "types" smoothly,
// whether the server sends tiny tokens or big chunks. It speeds up when the text piles up.
export const createTypewriter = (onUpdate: (text: string) => void) => {
    let pending = '';
    let shown = '';
    let ended = false;
    let timer: ReturnType<typeof setInterval> | null = null;
    let resolveDone: (() => void) | null = null;

    const stop = () => {
        if (timer) { clearInterval(timer); timer = null; }
        if (resolveDone) { resolveDone(); resolveDone = null; }
    };

    const tick = () => {
        if (!pending) {
            if (ended) stop();
            return;
        }
        const count = Math.max(1, Math.ceil(pending.length / 20));
        shown += pending.slice(0, count);
        pending = pending.slice(count);
        onUpdate(shown);
    };

    return {
        push(text: string) {
            pending += text;
            if (!timer) timer = setInterval(tick, 25);
        },
        // Resolves once everything received has been revealed
        finish(): Promise<void> {
            ended = true;
            if (!pending) { stop(); return Promise.resolve(); }
            return new Promise<void>((resolve) => { resolveDone = resolve; });
        },
        cancel() {
            pending = '';
            ended = true;
            stop();
        },
        get text() { return shown + pending; },
    };
};

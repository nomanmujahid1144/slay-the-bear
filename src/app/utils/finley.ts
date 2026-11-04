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
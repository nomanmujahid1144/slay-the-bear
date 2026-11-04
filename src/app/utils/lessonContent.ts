// src/app/utils/lessonContent.ts
// Turns the plain-text lesson content returned by the API into the three block
// types the lesson page already renders (heading / sub-heading / paragraph).
//
// Content format (see education seed):
//   - paragraphs are separated by a blank line
//   - the first paragraph is the lesson's opening statement
//   - "KEY CONCEPT: ..." and "DID YOU KNOW? ..." are callout paragraphs
//   - lines starting with "- " are bullet points

export type LessonBlockType = 'heading' | 'sub-heading' | 'paragraph';

export interface LessonBlock {
    type: LessonBlockType;
    text: string;
}

const CALLOUT_LABELS = ['KEY CONCEPT', 'DID YOU KNOW?'];

export function parseLessonContent(content: string): LessonBlock[] {
    const blocks: LessonBlock[] = [];

    const paragraphs = (content ?? '')
        .replace(/\r\n/g, '\n')
        .split(/\n\s*\n/)
        .map((p) => p.trim())
        .filter(Boolean);

    paragraphs.forEach((paragraph) => {
        // ── Callout: "KEY CONCEPT: text" → sub-heading + paragraph ──────────
        const label = CALLOUT_LABELS.find((l) => paragraph.toUpperCase().startsWith(l));
        if (label) {
            const rest = paragraph.slice(label.length).replace(/^\s*:?\s*/, '').trim();
            blocks.push({ type: 'sub-heading', text: label });
            if (rest) blocks.push({ type: 'paragraph', text: rest });
            return;
        }

        // ── Normal paragraph — may contain a bullet list ────────────────────
        let buffer: string[] = [];
        const flush = () => {
            if (buffer.length === 0) return;
            const text = buffer.join(' ');
            // The very first text of the lesson is its opening statement
            blocks.push({ type: blocks.length === 0 ? 'heading' : 'paragraph', text });
            buffer = [];
        };

        paragraph.split('\n').forEach((rawLine) => {
            const line = rawLine.trim();
            if (!line) return;
            if (line.startsWith('- ')) {
                flush();
                blocks.push({ type: 'paragraph', text: `• ${line.slice(2).trim()}` });
            } else {
                buffer.push(line);
            }
        });
        flush();
    });

    return blocks;
}
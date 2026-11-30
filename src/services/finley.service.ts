// src/services/finley.service.ts
// Mr. Finley is relayed from the AI server — responses are NOT wrapped in
// ApiResponse<T>, so the payload is read straight from `data`.

import axiosInstance from '@/utils/axiosInstance';
import { API_CONFIG } from '@/config/api.config';
import type {
    FinleyChatRequest,
    FinleyChatResponse,
    FinleyDisclosure,
    FinleyDisclosureStatus,
    AcceptDisclosureRequest,
    AcceptDisclosureResponse,
} from '@/types/finley';

export const finleyService = {

    // POST /api/finley/chat
    // LLM replies can take longer than the default 30s timeout
    sendMessage: (data: FinleyChatRequest) =>
        axiosInstance.post<FinleyChatResponse>(
            API_CONFIG.ENDPOINTS.FINLEY.CHAT,
            data,
            { timeout: 60000 }
        ),

    // GET /api/finley/disclosure (public)
    getDisclosure: () =>
        axiosInstance.get<FinleyDisclosure>(
            API_CONFIG.ENDPOINTS.FINLEY.DISCLOSURE
        ),

    // GET /api/finley/disclosure/status
    getDisclosureStatus: () =>
        axiosInstance.get<FinleyDisclosureStatus>(
            API_CONFIG.ENDPOINTS.FINLEY.DISCLOSURE_STATUS
        ),

    // POST /api/finley/disclosure/accept
    acceptDisclosure: (data: AcceptDisclosureRequest) =>
        axiosInstance.post<AcceptDisclosureResponse>(
            API_CONFIG.ENDPOINTS.FINLEY.DISCLOSURE_ACCEPT,
            data
        ),
    // POST /api/finley/chat/stream  (Server-Sent Events)
    // Reads the reply as it is generated: `onToken` is called with each new piece of text.
    // Resolves with the final reply once the stream ends. Rejects with a FinleyStreamError
    // when the stream fails (`started` tells whether any text was already received).
    streamMessage: async (
        data: FinleyChatRequest,
        handlers: { onToken: (text: string) => void; signal?: AbortSignal }
    ): Promise<FinleyStreamResult> => {
        let started = false;
        let full = '';
        let session_id: string | undefined;
        let metadata: FinleyChatResponse['metadata'] | undefined;
        let finalText: string | undefined;

        const emit = (piece: string) => {
            if (!piece) return;
            started = true;
            full += piece;
            handlers.onToken(piece);
        };

        const handleEvent = (event: string, raw: string) => {
            let payload: any = raw;
            try { payload = JSON.parse(raw); } catch { /* plain text payload */ }

            const name = event || (typeof payload === 'object' && payload?.type) || 'message';

            if (name === 'error') {
                const message = typeof payload === 'string' ? payload : payload?.error || payload?.message;
                throw new FinleyStreamError(message || 'Stream error', started);
            }

            if (name === 'token' || name === 'message') {
                const piece: string = typeof payload === 'string'
                    ? payload
                    : payload?.token ?? payload?.text ?? payload?.content ?? payload?.delta ?? '';
                // If the server sends the whole text so far instead of just the new piece
                emit(full && piece.length > full.length && piece.startsWith(full) ? piece.slice(full.length) : piece);
                return;
            }

            if (name === 'done') {
                if (typeof payload === 'object' && payload) {
                    session_id = payload.session_id ?? session_id;
                    metadata = payload.metadata ?? metadata;
                    const text = payload.response ?? payload.text ?? payload.content;
                    if (typeof text === 'string' && text) finalText = text;
                }
            }
            // status / ping → nothing to do
        };

        let response: Response;
        try {
            response = await fetch(`${API_CONFIG.BASE_URL}${API_CONFIG.ENDPOINTS.FINLEY.CHAT_STREAM}`, {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
                body: JSON.stringify(data),
                signal: handlers.signal,
            });
        } catch (error: any) {
            if (error?.name === 'AbortError') throw error;
            throw new FinleyStreamError(error?.message || 'Network error', false);
        }

        if (!response.ok || !response.body) {
            throw new FinleyStreamError(`Stream request failed (${response.status})`, false, response.status);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        const processBlock = (block: string) => {
            let event = '';
            const dataLines: string[] = [];
            for (const line of block.split('\n')) {
                if (line.startsWith(':')) continue;                       // comment / keep-alive
                if (line.startsWith('event:')) event = line.slice(6).trim();
                else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /, ''));
            }
            if (dataLines.length) handleEvent(event, dataLines.join('\n'));
        };

        try {
            while (true) {
                const { done, value } = await reader.read();
                if (done) break;
                buffer += decoder.decode(value, { stream: true }).replace(/\r\n/g, '\n');

                let boundary: number;
                while ((boundary = buffer.indexOf('\n\n')) !== -1) {
                    processBlock(buffer.slice(0, boundary));
                    buffer = buffer.slice(boundary + 2);
                }
            }
            if (buffer.trim()) processBlock(buffer);
        } catch (error: any) {
            if (error?.name === 'AbortError' || error instanceof FinleyStreamError) throw error;
            throw new FinleyStreamError(error?.message || 'Stream interrupted', started);
        }

        // The server sent the finished reply only in `done` (nothing streamed) → still show it
        if (!started && finalText) emit(finalText);
        if (!started) throw new FinleyStreamError('Empty stream', false);

        return { text: finalText ?? full, session_id, metadata };
    },
};

export interface FinleyStreamResult {
    text: string;
    session_id?: string;
    metadata?: FinleyChatResponse['metadata'];
}

// `started` = some text was already received before the failure; `status` = HTTP status if the request itself was rejected
export class FinleyStreamError extends Error {
    constructor(message: string, public started: boolean, public status?: number) {
        super(message);
        this.name = 'FinleyStreamError';
    }

};
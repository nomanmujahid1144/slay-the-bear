// src/types/finley/finley.types.ts
// Mr. Finley endpoints are relayed from the AI server as-is:
// responses are NOT wrapped in ApiResponse<T>, and errors are { error, code }

export type FinleyLanguage = 'en' | 'es';

// ── Chat ──────────────────────────────────────────────────

// POST /api/finley/chat
export interface FinleyChatRequest {
    message: string;
    session_id?: string;
    language?: FinleyLanguage;
}

export interface FinleyChatMetadata {
    pii_detected: boolean;
    model_used: string;
    latency_ms: number;
    is_fallback_active: boolean;
    is_circuit_open: boolean;
    intent: string;
}

export interface FinleyChatResponse {
    response: string;
    disclosure_version: string;
    session_id: string;
    blocked: boolean;
    metadata: FinleyChatMetadata;
}

// ── Disclosure ────────────────────────────────────────────

// GET /api/finley/disclosure (public)
export interface FinleyDisclosure {
    disclosure_version: string;
    text: string;
    active: boolean;
}

// GET /api/finley/disclosure/status
export interface FinleyDisclosureStatus {
    accepted: boolean;
    current_version: string;
    accepted_at: string | null;
    requires_acceptance: boolean;
}

// POST /api/finley/disclosure/accept
export interface AcceptDisclosureRequest {
    version: string;
}

export interface AcceptDisclosureResponse {
    accepted: boolean;
    version: string;
    accepted_at: string;
}

// Error body relayed from the AI server
export interface FinleyErrorBody {
    error: string;
    code?: number;
}